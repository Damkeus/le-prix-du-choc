/**
 * Tous les chiffres de la vidéo viennent du contrat data/exports/energy_prices.json (aucun nombre saisi à la main).
 */
import raw from "../../../data/exports/energy_prices.json";

interface Series {
  taux_annuel: (number | null)[];
  indice_base_ref: (number | null)[];
}

interface Export {
  pays: { code_pays: string; nom: string }[];
  marche_energie: { periode: string; prix_ttf_eur_mwh: number }[];
  flux_gaz_russe: { annees: number[]; ue27: { part_russie_pct: (number | null)[]; russie_mm3: number[] } };
  panel_prix: { periodes: string[]; series: Record<string, Record<string, Series>> };
  transmission: { series: { zone: string; code_coicop: string; k_star: number | null; corr_k_star: number | null; correlations: (number | null)[] }[] };
  dependance: { points: { code_pays: string; pic_inflation_totale_pct: number; date_pic_totale: string }[] };
  a_retenir: { chiffres_cles: { pic_ttf_eur_mwh: number; pic_ttf_periode: string; multiplicateur_ttf: number; ttf_reference_eur_mwh: number; pic_inflation_zone_euro_pct: number; pic_inflation_zone_euro_periode: string } };
  meta: { sources: Record<string, string> };
}

export const DATA = raw as unknown as Export;
export const KEY = DATA.a_retenir.chiffres_cles;

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const fmtMonth = (p: string): string => `${MONTHS[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;
/** Nombre à la française : virgule décimale et vrai signe moins (−), pas le trait d'union. */
export const fmtNum = (v: number, digits = 1): string =>
  v.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(/^[-\u2212]/, "−");

export const countryName = (code: string): string => DATA.pays.find((p) => p.code_pays === code)?.nom ?? code;

/** Série mensuelle d'un pays et d'un poste sur la fenêtre [from, to]. */
export function monthly(zone: string, poste: string, key: keyof Series, from = "2021-01", to = "2024-12"): { p: string; v: number }[] {
  const s = DATA.panel_prix.series[zone]?.[poste]?.[key] ?? [];
  return DATA.panel_prix.periodes
    .map((p, i) => ({ p, v: s[i] }))
    .filter((r): r is { p: string; v: number } => r.p >= from && r.p <= to && typeof r.v === "number");
}

export function russianShare(year: number): number {
  const i = DATA.flux_gaz_russe.annees.indexOf(year);
  return DATA.flux_gaz_russe.ue27.part_russie_pct[i] ?? 0;
}

export function transmissionRow(zone: string, poste: string) {
  return DATA.transmission.series.find((s) => s.zone === zone && s.code_coicop === poste);
}

export const peakOf = (code: string) => DATA.dependance.points.find((p) => p.code_pays === code);
