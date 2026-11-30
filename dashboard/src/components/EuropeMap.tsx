import { EUROPE, EUROPE_VIEWBOX } from "../lib/europeMap";
import { formatNumber } from "../lib/format";

export interface MapValue {
  /** Part du gaz importé venant de Russie (par origine), en % ; null si pas d'importations. */
  share: number | null;
  masked: boolean;
}

interface Props {
  values: Record<string, MapValue>;
  year: number;
}

const GAS = "25 118 197"; // #1976c5, la teinte « gaz » de la palette

/** Échelle séquentielle à une teinte : plus la part russe est forte, plus le pays est bleu et opaque. */
const fillFor = (v: MapValue | undefined): string => {
  if (!v) return "rgb(255 255 255 / 0.03)";
  if (v.masked) return "url(#hatch-masked)";
  if (v.share === null) return "rgb(255 255 255 / 0.05)";
  return `rgb(${GAS} / ${(0.1 + 0.8 * Math.min(1, v.share / 100)).toFixed(3)})`;
};

/**
 * Fond de carte du flux du gaz : contours Natural Earth projetés comme la scène 3D, pays de l'UE colorés
 * selon la part de gaz russe de l'année affichée, pays à origine masquée hachurés, voisins en fond discret.
 */
export default function EuropeMap({ values, year }: Props) {
  return (
    <>
      <svg viewBox={EUROPE_VIEWBOX} className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid meet" role="img"
        aria-label={`Carte de l'Europe : part du gaz importé venant de Russie par pays, ${year}`}>
        <defs>
          <pattern id="hatch-masked" width="0.012" height="0.012" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="0.012" height="0.012" fill="rgb(111 113 125 / 0.18)" />
            <line x1="0" y1="0" x2="0" y2="0.012" stroke="rgb(157 153 182 / 0.55)" strokeWidth="0.003" />
          </pattern>
        </defs>
        {EUROPE.map((c) => {
          const v = c.code ? values[c.code] : undefined;
          const eu = c.code !== null;
          return (
            <path key={c.name} d={c.d} fill={eu ? fillFor(v) : "rgb(255 255 255 / 0.025)"}
              stroke={eu ? "rgb(201 197 216 / 0.35)" : "rgb(201 197 216 / 0.1)"} strokeWidth={eu ? 0.0016 : 0.001}
              strokeLinejoin="round" className={eu ? "map-country" : undefined}>
              {eu && (
                <title>
                  {`${c.name} · ${year} : ${v?.masked ? "origine non déclarée" : v?.share === null || v === undefined ? "aucune importation" : `${formatNumber(v.share, 0)} % de gaz russe`}`}
                </title>
              )}
            </path>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-night-deep/80 px-3 py-2 text-[10px] text-dim" aria-hidden>
        <p className="font-mono uppercase tracking-wider">Gaz russe · {year}</p>
        <div className="mt-1.5 h-1.5 w-28 rounded-full" style={{ background: `linear-gradient(90deg, rgb(${GAS} / 0.1), rgb(${GAS} / 0.9))` }} />
        <div className="mt-0.5 flex w-28 justify-between font-mono"><span>0 %</span><span>100 %</span></div>
        <p className="mt-1.5 flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm border border-dim/50" style={{ background: "repeating-linear-gradient(45deg, rgb(157 153 182 / 0.55) 0 1px, transparent 1px 3px)" }} />
          origine non déclarée
        </p>
      </div>
    </>
  );
}
