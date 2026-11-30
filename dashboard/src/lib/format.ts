const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MONTHS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « 2022-08 » → « août 2022 » */
export function formatMonth(period: string, long = true): string {
  const [y, m] = period.split("-");
  const idx = Number(m) - 1;
  return `${(long ? MONTHS_LONG : MONTHS)[idx] ?? m} ${y}`;
}

/** « 2022-08 » → « 08/22 » (axes) */
export const formatMonthAxis = (period: string): string => `${period.slice(5, 7)}/${period.slice(2, 4)}`;

/** Nombre en français : virgule décimale, espace fine insécable pour les milliers. */
export function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export const formatPct = (value: number, digits = 1): string => `${formatNumber(value, digits)} %`;

export function formatSigned(value: number, digits = 1, unit = ""): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatNumber(Math.abs(value), digits)}${unit ? ` ${unit}` : ""}`;
}

export const formatEur = (value: number, digits = 0): string =>
  value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: digits, minimumFractionDigits: digits });

/** « 12 345 Mio m³ » → « 12,3 Md m³ » */
export function formatVolumeMm3(value: number): string {
  return value >= 1000 ? `${formatNumber(value / 1000, 1)} Md m³` : `${formatNumber(value, 0)} Mio m³`;
}

/** Statut d'hypothèse → libellé et ton. */
export function statusTone(status: string): { label: string; tone: "ok" | "partial" | "no" } {
  if (status === "soutenue") return { label: "Soutenue", tone: "ok" };
  if (status === "partielle") return { label: "Partielle", tone: "partial" };
  if (status === "contredite") return { label: "Contredite", tone: "no" };
  return { label: status === "non concluante" ? "Non concluante" : "Non soutenue", tone: "no" };
}
