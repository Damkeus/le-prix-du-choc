import { formatNumber } from "../lib/format";
import type { SoutienUkraine } from "../lib/types";
import { StatusBadge } from "./Takeaway";

const TYPE_LABEL: Record<string, string> = { financier: "financier", humanitaire: "humanitaire", militaire: "militaire" };

/** Contexte (H5), présentation neutre : soutien bilatéral en % du PIB 2021, classé, sans commentaire de valeur. */
export function UkraineContext({ soutien }: { soutien: SoutienUkraine }) {
  const rows = [...soutien.pays].sort((a, b) => b.total_pct_pib_2021 - a.total_pct_pib_2021);
  const max = Math.max(...rows.map((r) => r.total_pct_pib_2021));
  const byType = (code: string) =>
    soutien.par_type.filter((t) => t.code_pays === code).map((t) => `${TYPE_LABEL[t.type_aide] ?? t.type_aide} ${formatNumber(t.montant_pct_pib_2021, 2)} %`).join(" · ");
  return (
    <figure className="card p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3 text-[13px]">
        <StatusBadge hypothesis="H5" status={soutien.statut} />
        <span className="font-mono text-soft tabular">
          soutien ↔ gaz russe : ρ = {formatNumber(soutien.association.spearman_rho, 2)} · p = {formatNumber(soutien.association.spearman_p, 2)} · n = {soutien.association.n}
        </span>
      </div>
      <table className="w-full text-[12px]">
        <caption className="sr-only">Soutien bilatéral alloué à l'Ukraine, en % du PIB 2021, par pays</caption>
        <thead className="sr-only"><tr><th>Pays</th><th>Soutien (% du PIB 2021)</th><th>Détail par type</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.code_pays} className="text-dim" title={byType(r.code_pays)}>
              <th scope="row" className="w-28 py-[3px] pr-2 text-left font-normal">{r.nom}</th>
              <td className="py-[3px]">
                <div className="flex items-center gap-2">
                  <div className="h-2 rounded-r-full bg-neutral" style={{ width: `${(r.total_pct_pib_2021 / max) * 62}%` }} />
                  <span className="whitespace-nowrap tabular text-[11px] text-soft">{formatNumber(r.total_pct_pib_2021, 2)} %</span>
                </div>
              </td>
              <td className="sr-only">{byType(r.code_pays)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-3 text-[12px] leading-relaxed text-muted">
        {soutien.cadre} Montants cumulés depuis janvier 2022, aide bilatérale seulement (les contributions via les institutions de
        l'UE sont comptées à part par Kiel). Survolez une ligne pour le détail par type. Volet descriptif : aucune lecture politique.
      </figcaption>
    </figure>
  );
}
