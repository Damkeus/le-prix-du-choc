import { useEffect, useRef } from "react";
import * as THREE from "three";
import { project } from "../../lib/geo";
import { prefersReducedMotion } from "../../lib/gsap";
import { chapterById, story, type SceneState } from "../../lib/story";

/**
 * Fond du site : un seul champ de particules (le « gaz ») qui change de forme à chaque chapitre.
 * Six formes sont précalculées en attributs ; le shader les mélange selon des poids lissés à chaque image :
 *   0 sphère (le gaz) · 1 flux est → ouest · 2 bandes (les postes) · 3 carte des 27 pays · 4 cinq profils · 5 grille.
 * La « chaleur » (TTF du mois affiché dans le chapitre du choc) teinte le gaz du bleu vers la braise.
 */

interface Props {
  countries: { lat: number; lon: number }[];
  profileSizes: number[];
}

const SHAPES = 6;
const STATE_WEIGHTS: Record<SceneState, number[]> = {
  sphere: [1, 0, 0, 0, 0, 0],
  stream: [0, 1, 0, 0, 0, 0],
  heat: [0.35, 0.65, 0, 0, 0, 0],
  bands: [0, 0, 1, 0, 0, 0],
  scatter: [0, 0, 0, 1, 0, 0],
  cool: [0, 0, 0, 1, 0, 0],
  clusters: [0, 0, 0, 0, 1, 0],
  grid: [0, 0, 0, 0, 0, 1],
};
const BAND_COLORS = ["#e96a04", "#26a443", "#ce7396", "#8645b6"]; // énergie, alimentation, biens, services
const CLUSTER_COLORS = ["#f4a259", "#ffbf80", "#c9c5d8", "#9d99b6", "#a8501a"];

/** Pseudo-aléatoire déterministe : le fond est identique à chaque visite. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShapes(n: number, countries: Props["countries"], profileSizes: number[]) {
  const rand = mulberry32(2022);
  const sphere = new Float32Array(n * 3);
  const stream = new Float32Array(n * 3);
  const bands = new Float32Array(n * 3);
  const scatter = new Float32Array(n * 3);
  const clusters = new Float32Array(n * 3);
  const grid = new Float32Array(n * 3);
  const bandColor = new Float32Array(n * 3);
  const clusterColor = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  const color = new THREE.Color();
  const totalProfiles = profileSizes.reduce((a, b) => a + b, 0) || 1;
  const cum = profileSizes.map((_, i) => profileSizes.slice(0, i + 1).reduce((a, b) => a + b, 0) / totalProfiles);
  const side = Math.ceil(Math.sqrt(n));

  for (let i = 0; i < n; i++) {
    seed[i] = rand();
    // 0. sphère pleine, densité au centre
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const r = 1.1 * Math.cbrt(rand());
    const s = Math.sqrt(1 - u * u);
    sphere.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
    // 1. flux : un ruban étiré horizontalement (la position x défile dans le shader)
    stream.set([rand() * 4.4 - 2.2, (rand() - 0.5) * 0.55 + Math.sin(i * 0.013) * 0.18, (rand() - 0.5) * 0.6], i * 3);
    // 2. quatre bandes, une par grand poste
    const b = i % 4;
    bands.set([rand() * 4.4 - 2.2, 0.75 - b * 0.5 + (rand() - 0.5) * 0.16, (rand() - 0.5) * 0.3], i * 3);
    color.set(BAND_COLORS[b] as string);
    bandColor.set([color.r, color.g, color.b], i * 3);
    // 3. carte : un nuage autour du centre géographique de chacun des 27 pays
    const c = countries[i % Math.max(1, countries.length)];
    if (c) {
      const [px, py] = project(c);
      const g = Math.sqrt(-2 * Math.log(rand() + 1e-6)) * 0.07; // halo gaussien : pas de tache saturée
      const ga = rand() * Math.PI * 2;
      scatter.set([px * 3.2 + Math.cos(ga) * g, py * 3.2 + Math.sin(ga) * g, (rand() - 0.5) * 0.15], i * 3);
    }
    // 4. cinq profils : taille de chaque amas proportionnelle au nombre de pays du profil
    const q = rand();
    const k = Math.max(0, cum.findIndex((v) => q <= v));
    const ang = (k / Math.max(1, profileSizes.length)) * Math.PI * 2 - Math.PI / 2;
    const rad = 0.12 + 0.025 * (profileSizes[k] ?? 1);
    const a2 = rand() * Math.PI * 2;
    const rr = rad * Math.sqrt(rand());
    clusters.set([Math.cos(ang) * 0.95 + Math.cos(a2) * rr, Math.sin(ang) * 0.75 + Math.sin(a2) * rr, (rand() - 0.5) * 0.2], i * 3);
    color.set(CLUSTER_COLORS[k % CLUSTER_COLORS.length] as string);
    clusterColor.set([color.r, color.g, color.b], i * 3);
    // 5. grille inclinée : le « réseau » des méthodes
    const gx = (i % side) / side;
    const gy = Math.floor(i / side) / side;
    grid.set([(gx - 0.5) * 4.6, (gy - 0.5) * 2.6, Math.sin(gx * 9) * Math.cos(gy * 7) * 0.18], i * 3);
  }
  return { sphere, stream, bands, scatter, clusters, grid, bandColor, clusterColor, seed };
}

const VERTEX = /* glsl */ `
  attribute vec3 pSphere; attribute vec3 pStream; attribute vec3 pBands;
  attribute vec3 pScatter; attribute vec3 pClusters; attribute vec3 pGrid;
  attribute vec3 cBand; attribute vec3 cCluster; attribute float aSeed;
  uniform float uW[6]; uniform float uTime; uniform float uHeat; uniform float uCool; uniform float uSize; uniform vec2 uPointer;
  uniform float uIntensity; uniform float uOffsetX;
  uniform vec3 uGas; uniform vec3 uEmber;
  varying vec3 vColor; varying float vAlpha;
  float wrap(float x) { return mod(x + 2.2, 4.4) - 2.2; }
  void main() {
    float t = uTime;
    vec3 stream = pStream; stream.x = wrap(pStream.x - t * (0.12 + 0.35 * uHeat) * (0.6 + aSeed));
    vec3 bands = pBands; float lane = floor((0.75 - pBands.y) / 0.5 + 0.5);
    bands.x = wrap(pBands.x - t * (0.06 + 0.05 * (3.0 - lane)) * (0.7 + aSeed * 0.6));
    vec3 grid = pGrid; grid.z += sin(t * 0.6 + pGrid.x * 2.0) * 0.06;
    vec3 sphere = pSphere * (1.0 + 0.06 * sin(t * 0.8 + aSeed * 6.2831));
    vec3 p = sphere * uW[0] + stream * uW[1] + bands * uW[2] + pScatter * uW[3] + pClusters * uW[4] + grid * uW[5];
    // turbulence : plus forte quand le gaz « chauffe »
    float turb = 0.015 + 0.09 * uHeat;
    p += vec3(sin(t * 1.3 + aSeed * 40.0), cos(t * 1.1 + aSeed * 31.0), sin(t * 0.9 + aSeed * 17.0)) * turb;
    p.xy += uPointer * 0.06 * (0.5 + aSeed);
    p.x += uOffsetX;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aSeed) * (1.0 / -mv.z);
    vec3 gas = mix(uGas, uEmber, uHeat);
    vColor = gas * (1.0 - uW[2] - uW[4]) + cBand * uW[2] + cCluster * uW[4];
    vColor = mix(vColor, vec3(0.42, 0.45, 0.55), uCool * 0.55);
    vAlpha = (0.22 + 0.38 * aSeed) * uIntensity;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;
    float glow = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(vColor, vAlpha * glow);
  }
`;

export default function StoryBackground({ countries, profileSizes }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // pas de WebGL : le fond dégradé CSS suffit
    }
    const mobile = window.matchMedia("(max-width: 768px)").matches;
    const reduced = prefersReducedMotion();
    const n = mobile ? 2600 : 7000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 20);
    camera.position.set(0, 0, 3.4);

    const shapes = buildShapes(n, countries, profileSizes);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(shapes.sphere, 3)); // bornes pour le frustum
    geom.setAttribute("pSphere", new THREE.BufferAttribute(shapes.sphere, 3));
    geom.setAttribute("pStream", new THREE.BufferAttribute(shapes.stream, 3));
    geom.setAttribute("pBands", new THREE.BufferAttribute(shapes.bands, 3));
    geom.setAttribute("pScatter", new THREE.BufferAttribute(shapes.scatter, 3));
    geom.setAttribute("pClusters", new THREE.BufferAttribute(shapes.clusters, 3));
    geom.setAttribute("pGrid", new THREE.BufferAttribute(shapes.grid, 3));
    geom.setAttribute("cBand", new THREE.BufferAttribute(shapes.bandColor, 3));
    geom.setAttribute("cCluster", new THREE.BufferAttribute(shapes.clusterColor, 3));
    geom.setAttribute("aSeed", new THREE.BufferAttribute(shapes.seed, 1));
    geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);

    const weights = [...STATE_WEIGHTS.sphere];
    const uniforms = {
      uW: { value: weights },
      uTime: { value: 0 },
      uHeat: { value: 0 },
      uCool: { value: 0 },
      uSize: { value: (mobile ? 22 : 30) * renderer.getPixelRatio() },
      uPointer: { value: new THREE.Vector2() },
      uIntensity: { value: 1 },
      uOffsetX: { value: 0 },
      uGas: { value: new THREE.Color("#4f9be6") },
      uEmber: { value: new THREE.Color("#f4a259") },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geom, material);
    scene.add(points);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w < 768 ? 4.6 : 3.4;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    const pointer = new THREE.Vector2();
    const onPointer = (e: PointerEvent) => pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    if (!reduced) window.addEventListener("pointermove", onPointer, { passive: true });

    let visible = !document.hidden;
    const onVisibility = () => { visible = !document.hidden; };
    document.addEventListener("visibilitychange", onVisibility);

    const t0 = performance.now();
    let raf = 0;
    const frame = () => {
      const s = story.get();
      const chapter = chapterById(s.chapter);
      const state = chapter.state;
      const target = STATE_WEIGHTS[state];
      const k = reduced ? 1 : 0.045; // lissage exponentiel entre deux formes
      for (let i = 0; i < SHAPES; i++) weights[i] = (weights[i] ?? 0) + ((target[i] ?? 0) - (weights[i] ?? 0)) * k;
      const heatTarget = state === "heat" ? s.heat : 0;
      uniforms.uHeat.value += (heatTarget - uniforms.uHeat.value) * (reduced ? 1 : 0.06);
      uniforms.uCool.value += ((state === "cool" ? 1 : 0) - uniforms.uCool.value) * (reduced ? 1 : 0.04);
      uniforms.uPointer.value.lerp(pointer, 0.05);
      const ease = reduced ? 1 : 0.04;
      uniforms.uIntensity.value += (chapter.intensity * (mobile ? 0.7 : 1) - uniforms.uIntensity.value) * ease;
      uniforms.uOffsetX.value += ((mobile ? 0 : chapter.offsetX) - uniforms.uOffsetX.value) * ease;
      if (!reduced) {
        uniforms.uTime.value = (performance.now() - t0) / 1000;
        points.rotation.y = Math.sin(uniforms.uTime.value * 0.05) * 0.25 + s.progress * 0.6;
      }
      renderer.render(scene, camera);
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (visible) frame();
    };
    // Mouvement réduit : une image par changement de chapitre, pas de boucle continue
    const unsubscribe = reduced ? story.subscribe(frame) : () => undefined;
    if (reduced) frame();
    else loop();

    return () => {
      cancelAnimationFrame(raf);
      unsubscribe();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      geom.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [countries, profileSizes]);

  return <div ref={hostRef} className="pointer-events-none fixed inset-0 -z-10" aria-hidden />;
}
