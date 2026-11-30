import { formatMonth, formatNumber } from "../../lib/format";
import type { EnergyPrices } from "../../lib/types";

/** Bandeau défilant des chiffres clés, tous lus dans l'export (animation CSS, figée en mouvement réduit). */
export function Ticker({ data }: { data: EnergyPrices }) {
  const k = data.a_retenir.chiffres_cles;
  const flux = data.flux_gaz_russe;
  const i21 = flux.annees.indexOf(2021);
  const i23 = flux.annees.indexOf(2023);
  const aides = data.aides;
  const ttf = data.asymetrie.series.find((s) => s.code_coicop === "TTF");
  const items = [
    `TTF ${formatNumber(k.pic_ttf_eur_mwh, 0)} €/MWh · ${formatMonth(k.pic_ttf_periode)}`,
    `×${formatNumber(k.multiplicateur_ttf, 1)} vs 2019-2020`,
    `Inflation zone euro ${formatNumber(k.pic_inflation_zone_euro_pct, 1)} %`,
    `Gaz russe dans l'UE ${formatNumber(flux.ue27.part_russie_pct[i21] ?? 0, 1)} % → ${formatNumber(flux.ue27.part_russie_pct[i23] ?? 0, 1)} %`,
    `Salaire réel en baisse : ${aides.pays_avec_baisse_salaire_reel} pays sur ${aides.pays_couverts_salaire}`,
    ttf ? `TTF : ${formatNumber(ttf.part_hausse_effacee_pct ?? 0, 0)} % de la hausse effacée` : "",
    `${data.profils.k} profils de pays · k-means`,
  ].filter(Boolean);
  const row = (
    <ul className="flex shrink-0 items-center gap-10 pr-10">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-10 whitespace-nowrap">
          <span>{t}</span>
          <span className="size-1.5 rounded-full bg-ember" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker relative -mx-4 overflow-hidden border-y border-line/80 bg-night-deep/40 py-3 font-mono text-[12px] uppercase tracking-[0.18em] text-soft sm:-mx-8"
      aria-label="Chiffres clés">
      <div className="ticker-track flex w-max">
        {row}
        <div aria-hidden className="flex">{row}</div>
      </div>
    </div>
  );
}
