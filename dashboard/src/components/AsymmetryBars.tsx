import { Flame } from "lucide-react";
import { formatMonth, formatNumber } from "../lib/format";
import { SeriesLabel } from "../lib/series";
import type { AsymetrieSerie } from "../lib/types";

const ORDER = ["TTF", "CP0452", "CP0722", "CP0451", "NRG", "FOOD", "IGD_NNRG", "SERV", "CP00"];

/** « Fusée et plume » : part de la hausse effacée après le pic, du marché du gaz aux prix en rayon (zone euro). */
export function AsymmetryBars({ series }: { series: AsymetrieSerie[] }) {
  const rows = ORDER.map((code) => series.find((s) => s.code_coicop === code && (code === "TTF" ? s.zone === "marche" : s.zone === "EA20")))
    .filter((r): r is AsymetrieSerie => r !== undefined);
  return (
    <figure className="card mt-8 p-4">
      <p className="mb-3 text-[13px] text-soft">Part de la hausse effacée après le pic (zone euro)</p>
      <table className="w-full text-[12px]">
        <caption className="sr-only">Pour chaque série : hausse jusqu'au pic, date du pic et part de la hausse effacée ensuite</caption>
        <thead className="sr-only"><tr><th>Série</th><th>Part effacée</th><th>Pic</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const erased = r.part_hausse_effacee_pct ?? 0;
            return (
              <tr key={r.code_coicop}>
                <th scope="row" className="w-36 py-1 pr-2 text-left font-normal text-soft">
                  {r.code_coicop === "TTF" ? (
                    <span className="inline-flex items-center gap-1.5"><Flame size={13} className="text-ember" aria-hidden />Gaz, marché (TTF)</span>
                  ) : (
                    <SeriesLabel code={r.code_coicop} />
                  )}
                </th>
                <td className="py-1 pr-2">
                  <div className="h-2.5 w-full rounded-full bg-line">
                    <div className="h-2.5 rounded-full" style={{ width: `${erased}%`, background: r.code_coicop === "TTF" ? "#f4a259" : "#c9c5d8" }} />
                  </div>
                </td>
                <td className="w-40 py-1 text-right font-mono tabular text-dim">
                  {r.cliquet ? "0 % · cliquet" : `${formatNumber(erased, 0)} %`}
                  <span className="block text-[10px] text-muted">+{formatNumber(r.hausse_pct, 0)} % jusqu'à {formatMonth(r.date_pic, false)}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption className="mt-3 text-[12px] text-muted">
        Moyennes mobiles sur 12 mois (les indices ne sont pas désaisonnalisés). « Cliquet » : le niveau n'a pas baissé après la hausse.
      </figcaption>
    </figure>
  );
}
