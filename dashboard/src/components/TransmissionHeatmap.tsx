import { useState } from "react";
import { formatNumber } from "../lib/format";
import { COICOP_STYLE, SeriesLabel } from "../lib/series";
import type { Pays, Transmission } from "../lib/types";
import { Segmented } from "./ChartKit";

const ROWS = ["CP0452", "CP0451", "NRG", "CP0722", "FOOD", "IGD_NNRG", "SERV", "CP00"];

/** Échelle divergente : corrélation négative en bleu-gris, positive en braise, 0 neutre (jamais une teinte au milieu). */
function cellColor(c: number | null): string {
  if (c === null) return "transparent";
  const a = Math.min(1, Math.abs(c));
  return c >= 0 ? `rgb(233 106 4 / ${0.08 + 0.82 * a ** 1.6})` : `rgb(111 140 200 / ${0.08 + 0.7 * a ** 1.6})`;
}

interface Props {
  transmission: Transmission;
  pays: Pays[];
}

/** Corrélations décalées TTF(t) → poste(t + k) : une ligne par poste, une colonne par décalage, k* entouré. */
export default function TransmissionHeatmap({ transmission, pays }: Props) {
  const zones = [...new Set(transmission.series.map((s) => s.zone))];
  const [zone, setZone] = useState(zones[0] ?? "EA20");
  const name = (code: string) => (code === "EA20" ? "Zone euro" : pays.find((p) => p.code_pays === code)?.nom ?? code);
  const lags = Array.from({ length: transmission.max_lag + 1 }, (_, k) => k);
  const rows = ROWS.map((code) => transmission.series.find((s) => s.zone === zone && s.code_coicop === code)).filter(
    (r): r is NonNullable<typeof r> => r !== undefined,
  );

  return (
    <figure>
      <Segmented label="Zone" value={zone} onChange={setZone} options={zones.map((z) => ({ value: z, label: name(z) }))} />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-[2px] text-[11px]">
          <caption className="sr-only">
            Corrélation entre le glissement annuel du TTF au mois t et celui de chaque poste au mois t + k, {name(zone)}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="text-left font-normal text-muted">Poste</th>
              {lags.map((k) => <th key={k} scope="col" className="font-mono font-normal text-muted">{k}</th>)}
              <th scope="col" className="pl-2 text-left font-normal text-muted">k*</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code_coicop}>
                <th scope="row" className="whitespace-nowrap pr-2 text-left font-normal text-soft">
                  <SeriesLabel code={r.code_coicop} />
                </th>
                {r.correlations.map((c, k) => {
                  const star = k === r.k_star;
                  return (
                    <td key={k} title={`k = ${k} mois : ${c === null ? "n.d." : formatNumber(c, 2)}`}
                      className={`h-8 min-w-8 rounded-md text-center font-mono tabular ${star ? "ring-2 ring-ink" : ""} ${Math.abs(c ?? 0) > 0.55 ? "text-ink" : "text-dim"}`}
                      style={{ background: cellColor(c) }}>
                      {c === null ? "" : formatNumber(c, 1)}
                    </td>
                  );
                })}
                <td className="whitespace-nowrap pl-2 font-mono text-ember-bright">
                  {r.k_star === null ? "—" : `${r.k_star}${r.k_star_au_bord ? "+" : ""} mois`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-3 text-[12px] leading-relaxed text-muted">
        Glissements annuels en log, réponse du poste observée de 2021 à 2024. Case entourée : décalage k* qui maximise la corrélation ;
        « 12+ » : le maximum est peut-être au-delà de 12 mois. Couleur : <span style={{ color: COICOP_STYLE.NRG?.color }}>braise</span> = lien
        positif, bleu-gris = négatif. Des séries très persistantes sur 4 ans : lecture descriptive, pas un effet causal
        (test ADF, p = {formatNumber(transmission.adf_p_ttf, 2)} pour le TTF).
      </figcaption>
    </figure>
  );
}
