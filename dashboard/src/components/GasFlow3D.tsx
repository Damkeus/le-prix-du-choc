import { useEffect, useRef } from "react";
import * as THREE from "three";
import { prefersReducedMotion } from "../lib/gsap";
import { HALF_HEIGHT, project, RUSSIA, type MapPoint } from "../lib/geo";

export interface FlowNode extends MapPoint {
  code: string;
  /** Volume importé de Russie (par origine) l'année affichée, Mio m³ */
  russia: number;
  /** Importations totales l'année affichée, Mio m³ */
  total: number;
  masked: boolean;
}

interface Props {
  nodes: FlowNode[];
  /** Plus gros volume russe de toute la période : fixe l'échelle d'une année à l'autre */
  maxRussia: number;
}

const POOL = 1400; // particules disponibles, réparties selon les volumes
const SPEED = 0.16; // fraction d'arc parcourue par seconde
const GAS_BLUE = new THREE.Color("#4f9be6");
const NODE_COLOR = new THREE.Color("#9d99b6");
const MASKED_COLOR = new THREE.Color("#6f717d");
const SOURCE_COLOR = new THREE.Color("#e96a04");

interface Arc {
  start: THREE.Vector2;
  control: THREE.Vector2;
  end: THREE.Vector2;
}

function arcTo(end: THREE.Vector2, start: THREE.Vector2): Arc {
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const lift = start.distanceTo(end) * 0.28;
  return { start, end, control: new THREE.Vector2(mid.x, mid.y + lift) };
}

function pointOnArc(arc: Arc, t: number, out: THREE.Vector2): THREE.Vector2 {
  const u = 1 - t;
  return out.set(
    u * u * arc.start.x + 2 * u * t * arc.control.x + t * t * arc.end.x,
    u * u * arc.start.y + 2 * u * t * arc.control.y + t * t * arc.end.y,
  );
}

/** Nombre de particules par pays : racine du volume (sinon l'Allemagne écrase tout), somme ≤ POOL. */
export function allocateParticles(volumes: number[], maxVolume: number, pool = POOL): number[] {
  if (maxVolume <= 0) return volumes.map(() => 0);
  const weights = volumes.map((v) => Math.sqrt(Math.max(0, v) / maxVolume));
  const perUnit = pool / Math.max(1, volumes.length * 0.35); // échelle fixe : moins de gaz = moins de particules
  return weights.map((w) => Math.min(pool, Math.round(w * perUnit)));
}

function glowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(180,210,255,0.55)");
    g.addColorStop(1, "rgba(80,150,230,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

/** Flux du gaz russe vers les pays de l'UE : une particule = un peu de gaz importé de Russie (par origine). */
export function GasFlow3D({ nodes, maxRussia }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const reassignRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      host.dataset.webgl = "off";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // Taille CSS fixée ici : setSize(…, false) ne touche que la taille en pixels (sinon débordement en haute densité)
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 5;

    const source = new THREE.Vector2(...project(RUSSIA));
    const sprite = glowTexture();

    // Pays : un point par pays, taille = importations totales
    const nodeGeom = new THREE.BufferGeometry();
    const nodePos = new Float32Array(nodesRef.current.length * 3);
    const nodeCol = new Float32Array(nodesRef.current.length * 3);
    nodesRef.current.forEach((n, i) => {
      const [x, y] = project(n);
      nodePos.set([x, y, 0], i * 3);
      const c = n.masked ? MASKED_COLOR : NODE_COLOR;
      nodeCol.set([c.r, c.g, c.b], i * 3);
    });
    nodeGeom.setAttribute("position", new THREE.BufferAttribute(nodePos, 3));
    nodeGeom.setAttribute("color", new THREE.BufferAttribute(nodeCol, 3));
    const nodePoints = new THREE.Points(
      nodeGeom,
      new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9 }),
    );
    scene.add(nodePoints);

    const sourcePoint = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([source.x, source.y, 0]), 3)),
      new THREE.PointsMaterial({ size: 14, sizeAttenuation: false, color: SOURCE_COLOR }),
    );
    scene.add(sourcePoint);

    // Particules
    const arcs = nodesRef.current.map((n) => arcTo(new THREE.Vector2(...project(n)), source));
    const owner = new Int16Array(POOL).fill(-1);
    const phase = new Float32Array(POOL).map((_, i) => (i * 0.618034) % 1);
    const partPos = new Float32Array(POOL * 3);
    const partGeom = new THREE.BufferGeometry();
    partGeom.setAttribute("position", new THREE.BufferAttribute(partPos, 3));
    const particles = new THREE.Points(
      partGeom,
      new THREE.PointsMaterial({
        size: 5,
        sizeAttenuation: false,
        map: sprite,
        color: GAS_BLUE,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(particles);

    const tmp = new THREE.Vector2();
    const place = (time: number) => {
      for (let i = 0; i < POOL; i++) {
        const k = owner[i] ?? -1;
        if (k < 0) {
          partPos.set([0, 0, -50], i * 3); // hors champ
          continue;
        }
        const t = ((phase[i] ?? 0) + time * SPEED) % 1;
        pointOnArc(arcs[k] as Arc, t, tmp);
        partPos.set([tmp.x, tmp.y, 0], i * 3);
      }
      partGeom.attributes.position!.needsUpdate = true;
    };

    reassignRef.current = () => {
      const counts = allocateParticles(nodesRef.current.map((n) => n.russia), maxRussia);
      let cursor = 0;
      counts.forEach((count, k) => {
        for (let j = 0; j < count && cursor < POOL; j++) owner[cursor++] = k;
      });
      owner.fill(-1, cursor);
    };
    reassignRef.current();

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      renderer.setSize(width, height, false);
      const aspect = width / Math.max(1, height);
      const halfH = HALF_HEIGHT;
      camera.left = -halfH * aspect;
      camera.right = halfH * aspect;
      camera.top = halfH;
      camera.bottom = -halfH;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const reduced = prefersReducedMotion();
    let visible = true;
    const io = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? true; });
    io.observe(host);

    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      place(reduced ? 0 : (performance.now() - t0) / 1000);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Points) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      sprite.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [maxRussia]);

  // Changement d'année : on redistribue les particules sans reconstruire la scène
  useEffect(() => {
    reassignRef.current();
  }, [nodes]);

  return <div ref={hostRef} className="pointer-events-none absolute inset-0" />;
}
