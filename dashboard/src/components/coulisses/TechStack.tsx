import { Boxes, Database, Film, LineChart, Shapes, Sigma, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  siDuckdb, siElevenlabs, siGit, siGooglechrome, siGreensock, siNumpy, siPandas, siPnpm, siPytest, siPython, siReact,
  siRuff, siScikitlearn, siScipy, siTailwindcss, siThreedotjs, siTypescript, siUv, siCloudflarepages, siVite, siVitest,
} from "simple-icons";
import { tiltHandlers, useInView } from "../../lib/useInView";

interface BrandIcon { path: string; hex: string; title: string }
interface Tech { name: string; role: string; icon: BrandIcon | LucideIcon }
interface Layer { title: string; techs: Tech[] }

const isBrand = (i: Tech["icon"]): i is BrandIcon => typeof i === "object" && "path" in i;

/** Pile technique réelle du projet, par couche. Logos : simple-icons (CC0) ; sans logo officiel : icône Lucide. */
const LAYERS: Layer[] = [
  { title: "Données et pipeline", techs: [
    { name: "Python 3.12", role: "téléchargement, extraction, analyses", icon: siPython },
    { name: "uv", role: "environnement reproductible", icon: siUv },
    { name: "pandas", role: "tables longues", icon: siPandas },
    { name: "DuckDB", role: "entrepôt analytique en un fichier", icon: siDuckdb },
    { name: "dbt", role: "staging → modèle UML → marts, 98 tests", icon: Database },
    { name: "pytest", role: "46 tests Python", icon: siPytest },
    { name: "Ruff", role: "qualité du code", icon: siRuff },
  ] },
  { title: "Statistiques et machine learning", techs: [
    { name: "scikit-learn", role: "k-means, silhouette", icon: siScikitlearn },
    { name: "SciPy", role: "Spearman, régression, algorithme hongrois", icon: siScipy },
    { name: "statsmodels", role: "test de Dickey-Fuller (ADF)", icon: Sigma },
    { name: "NumPy", role: "calcul vectoriel", icon: siNumpy },
  ] },
  { title: "Site", techs: [
    { name: "React 19", role: "interface", icon: siReact },
    { name: "TypeScript", role: "simulateur identique à Python", icon: siTypescript },
    { name: "Vite", role: "build, découpage du code", icon: siVite },
    { name: "Tailwind CSS 4", role: "design system en tokens", icon: siTailwindcss },
    { name: "Three.js", role: "fil directeur 3D, flux du gaz", icon: siThreedotjs },
    { name: "GSAP", role: "révélations au scroll, compteurs", icon: siGreensock },
    { name: "Recharts", role: "graphiques interactifs", icon: LineChart },
    { name: "Lucide · simple-icons", role: "icônes de chaque série", icon: Shapes },
    { name: "Vitest", role: "25 tests de parité", icon: siVitest },
    { name: "pnpm", role: "dépendances", icon: siPnpm },
  ] },
  { title: "Vidéo, voix et diffusion", techs: [
    { name: "Remotion", role: "vidéo en React, image par image", icon: Film },
    { name: "ElevenLabs", role: "voix off et transcription", icon: siElevenlabs },
    { name: "Chrome DevTools Protocol", role: "captures et figures", icon: siGooglechrome },
    { name: "Cloudflare Pages", role: "site statique, déployé à chaque push", icon: siCloudflarepages },
    { name: "Git", role: "un commit par étape", icon: siGit },
    { name: "docx", role: "dossier jury en Word", icon: Boxes },
    { name: "Claude Code", role: "binôme de développement", icon: Sparkles },
  ] },
];

function Logo({ icon }: { icon: Tech["icon"] }) {
  if (isBrand(icon)) {
    // Logos sombres (Ruff, Git…) éclaircis pour rester visibles sur la nuit
    const light = parseInt(icon.hex.slice(0, 2), 16) + parseInt(icon.hex.slice(2, 4), 16) + parseInt(icon.hex.slice(4, 6), 16) < 200;
    return (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <path d={icon.path} fill={light ? "#ece8f4" : `#${icon.hex}`} />
      </svg>
    );
  }
  const Icon = icon;
  return <Icon className="size-6 text-ember-bright" aria-hidden />;
}

export function TechStack() {
  const [ref, inView] = useInView<HTMLDivElement>();
  let n = 0;
  return (
    <div ref={ref} className="grid gap-8">
      {LAYERS.map((layer) => (
        <div key={layer.title}>
          <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.25em] text-ember">{layer.title}</h3>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {layer.techs.map((t) => {
              const delay = (n++) * 35;
              return (
                <li key={t.name} {...tiltHandlers(10)}
                  className={`tilt flex items-center gap-3 rounded-xl border border-line bg-surface/60 px-3.5 py-3 hover:border-ember/50 ${inView ? "opacity-100" : "opacity-0"}`}
                  style={{ transitionProperty: "opacity, transform, border-color", transitionDuration: "600ms", transitionDelay: inView ? `${delay}ms` : "0ms" }}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-night-deep/70"><Logo icon={t.icon} /></span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium text-ink">{t.name}</span>
                    <span className="block truncate text-[12px] text-dim">{t.role}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
