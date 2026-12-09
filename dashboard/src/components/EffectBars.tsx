import { ArrowDown, ArrowUp } from "lucide-react";
import { SERIES, type Group } from "../data/scenarios";
import { formatSigned } from "../lib/format";
import { ColabCorner } from "./ColabBubble";

const PLATEAU = "#f4a259";
const TREND = "#1976c5";

function Value({ v, color }: { v: number; color: string }) {
  const Icon = v >= 0 ? ArrowUp : ArrowDown;
  return (
    <span className="inline-flex items-center gap-0.5 font-mono text-[11px] tabular text-soft" style={{ color }}>
      <Icon size={10} aria-hidden />{formatSigned(v, 0, "%")}
    </span>
  );
}

function Bars({ group, max, diverging }: { group: Group; max: number; diverging: boolean }) {
  const rows = SERIES.filter((s) => s.group === group).sort((a, b) => b.effect.plateau - a.effect.plateau);
  const pct = (v: number) => `${(Math.abs(v) / max) * (diverging ? 50 : 100)}%`;
  return (
    <ul className="space-y-3">
      {rows.map((s) => (
        <li key={s.id} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <span className="text-[12.5px] text-soft">{s.label}</span>
          <div className="space-y-1">
            {([["Plateau", s.effect.plateau, PLATEAU], ["Tendance", s.effect.trend, TREND]] as const).map(([name, v, color]) => (
              <div key={name} className="relative flex h-4 items-center" role="img" aria-label={`${s.label}, écart contre ${name.toLowerCase()} : ${formatSigned(v, 0, "%")}`}>
                {diverging && <span className="absolute left-1/2 top-0 h-full w-px bg-line" aria-hidden />}
                <span className="absolute h-3 rounded-sm"
                  style={{ background: color, width: pct(v), left: diverging ? (v >= 0 ? "50%" : `calc(50% - ${pct(v)})`) : 0, opacity: 0.9 }} />
                <span className="absolute"
                  style={{ left: diverging ? (v >= 0 ? `calc(50% + ${pct(v)} + 6px)` : `calc(50% - ${pct(v)} - 58px)`) : `calc(${pct(v)} + 6px)` }}>
                  <Value v={v} color={color} />
                </span>
              </div>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Écart moyen réel / sans guerre, février-décembre 2022, contre chacun des deux scénarios. */
export function EffectBars() {
  return (
    <ColabCorner figure="effet" title="Effet estimé de la guerre, moyenne février-décembre 2022"
          image="/colab/effet-guerre.webp" alt="Capture Colab : barres d'écart réel contre scénarios, alimentation à gauche, énergie à droite">
    <figure className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-serif text-xl">Effet estimé de la guerre</p>
          <p className="text-[12.5px] text-dim">Écart moyen entre le prix réel et le prix « sans guerre », février-décembre 2022.</p>
        </div>

      </div>
      <div className="mt-3 flex gap-5 text-[12px] text-dim" aria-hidden>
        <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: PLATEAU }} />contre plateau</span>
        <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: TREND }} />contre tendance</span>
      </div>
      <div className="mt-5 grid gap-8 lg:grid-cols-2">
        <div>
          <h4 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-muted">Produits alimentaires · échelle ±20 %</h4>
          <Bars group="food" max={20} diverging />
        </div>
        <div>
          <h4 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-muted">Énergie · échelle jusqu'à +1 200 %</h4>
          <Bars group="energy" max={1250} diverging={false} />
        </div>
      </div>
      <figcaption className="mt-5 text-[12px] leading-relaxed text-muted">
        Deux scénarios donnent une fourchette, pas une vérité : quand les deux barres vont dans le même sens, l'effet est robuste
        (gaz, produits laitiers) ; quand elles divergent (huiles, céréales), il dépend de ce qu'on suppose du « monde sans guerre ».
        Henry Hub et cacao sont des témoins : leur hausse n'est pas (ou pas surtout) liée à l'Ukraine.
      </figcaption>
    </figure>
    </ColabCorner>
  );
}
