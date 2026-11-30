import { Flame, HandCoins, TrendingDown, TrendingUp, Zap } from "lucide-react";
import { formatNumber } from "../lib/format";
import type { Pays, Profils } from "../lib/types";

const METRICS = [
  { key: "part_gaz_russe_2021_pct", label: "Gaz russe 2021", unit: "%", Icon: Flame, color: "#1976c5" },
  { key: "part_fossile_2021_pct", label: "Électricité fossile", unit: "%", Icon: Zap, color: "#a88724" },
  { key: "aides_menages_pct_pib", label: "Aides ménages", unit: "% PIB", Icon: HandCoins, color: "#f4a259" },
  { key: "pic_inflation_totale_pct", label: "Pic d'inflation", unit: "%", Icon: TrendingUp, color: "#ef5f5f" },
  { key: "creux_salaire_reel_pct", label: "Pire salaire réel", unit: "%", Icon: TrendingDown, color: "#c9c5d8" },
] as const;

/** Galerie des profils de pays (k-means) : centroïde lisible, pays membres, rattachements signalés. */
export function ProfileGallery({ profils, pays }: { profils: Profils; pays: Pays[] }) {
  const name = (c: string) => pays.find((p) => p.code_pays === c)?.nom ?? c;
  const attached = new Set(profils.pays.filter((p) => p.rattache).map((p) => p.code_pays));
  const scan = profils.balayage_k;
  const sMin = Math.min(...scan.map((r) => r.silhouette));
  const sMax = Math.max(...scan.map((r) => r.silhouette));
  return (
    <div>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {profils.profils.map((p, i) => (
          <li key={p.key} className="flex flex-col rounded-2xl border border-line bg-surface/50 p-5 transition-transform duration-300 hover:-translate-y-0.5 hover:border-dim/50">
            <div className="flex items-center justify-between font-mono text-[11px] text-muted">
              <span>0{i + 1}</span><span>{p.taille} pays</span>
            </div>
            <h3 className="mt-3 font-serif text-xl leading-snug text-ink">{p.nom}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-dim">{p.description}</p>
            <dl className="mt-4 space-y-1.5 text-[12px]">
              {METRICS.map(({ key, label, unit, Icon, color }) => (
                <div key={key} className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-muted"><Icon size={12} style={{ color }} aria-hidden />{label}</dt>
                  <dd className="font-mono tabular text-soft">{formatNumber(p.centroide[key] ?? 0, 1)} {unit}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`Pays du profil ${p.nom}`}>
              {p.pays.map((c) => (
                <li key={c} title={name(c)}
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${attached.has(c) ? "border-dashed border-muted/60 text-muted" : "border-line text-soft"}`}>
                  {c}{attached.has(c) ? "*" : ""}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <figure className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-bg/40 p-5 sm:flex-row sm:items-center">
        <svg viewBox="0 0 240 80" className="h-20 w-full max-w-[260px] shrink-0" role="img" aria-label="Silhouette selon le nombre de profils">
          {scan.map((r, i) => {
            const x = 20 + i * (200 / (scan.length - 1));
            const h = 10 + ((r.silhouette - sMin) / Math.max(1e-9, sMax - sMin)) * 50;
            const chosen = r.k === profils.k;
            return (
              <g key={r.k}>
                <rect x={x - 9} y={66 - h} width={18} height={h} rx={3} fill={chosen ? "#f4a259" : "#2a2d4a"} />
                <text x={x} y={78} textAnchor="middle" fontSize={9} fill={chosen ? "#ffbf80" : "#8583a3"} fontFamily="JetBrains Mono">{r.k}</text>
              </g>
            );
          })}
        </svg>
        <figcaption className="text-[13px] leading-relaxed text-dim">
          <strong className="text-ink">Pourquoi {profils.k} profils ?</strong> k-means sur {profils.n_ajustement} pays aux données
          complètes, variables standardisées, k testé de {scan[0]?.k} à {scan[scan.length - 1]?.k}. Règle : {profils.regle_k}.
          * : pays rattaché au profil le plus proche faute de données complètes. {profils.avertissement}
        </figcaption>
      </figure>
    </div>
  );
}
