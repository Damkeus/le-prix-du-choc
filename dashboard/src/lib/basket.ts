/**
 * « Mon inflation ressentie et mon pouvoir d'achat » : réimplémentation TypeScript de simulator/basket.py.
 * Même méthode (panier fixe de base décembre 2020), même ordre d'opérations, même arrondi : la parité est
 * vérifiée à l'identique sur les reference_cases de l'export (basket.test.ts).
 */
import { pyRound } from "./pyround";
import type { Basket, BasketKey, PurchasingPower, SimCountry, SimPayload, SimResult, SimRow, SimulatorSection } from "./types";

export const COMPONENTS: Record<BasketKey, string> = {
  alimentation: "FOOD",
  electricite: "CP0451",
  gaz: "CP0452",
  carburant: "CP0722",
  services: "SERV",
  biens: "IGD_NNRG",
};
const KEYS = Object.keys(COMPONENTS) as BasketKey[];
const GAS_FALLBACK = "CP045";
const BASE_PERIOD = "2020-12";
const START_PERIOD = "2021-01";
const SUM_TOLERANCE_PCT = 0.5;
const DECIMALS = 2;

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function validateCountry(code: unknown, data: SimulatorSection, field: string): string {
  if (typeof code !== "string" || !(code in data.pays)) {
    const accepted = Object.keys(data.pays).sort().join(", ");
    throw new Error(`Pays inconnu pour « ${field} » : ${String(code)}. Codes acceptés : ${accepted}`);
  }
  return code;
}

function validateBasket(payload: SimPayload, data: SimulatorSection): Record<BasketKey, number> {
  let basket: unknown = payload.panier;
  if (basket === undefined && payload.profil === undefined) {
    throw new Error("Fournir un panier (« panier ») ou un profil type (« profil »)");
  }
  if (basket === undefined) {
    const profile = data.profils_types.find((p) => p.key === payload.profil);
    if (!profile) {
      throw new Error(`Profil type inconnu : ${String(payload.profil)}. Profils : ${data.profils_types.map((p) => p.key).join(", ")}`);
    }
    basket = profile.panier;
  }
  if (typeof basket !== "object" || basket === null || Array.isArray(basket)) {
    throw new Error("Le panier doit associer chaque poste à une part en %");
  }
  const unknown = Object.keys(basket).filter((k) => !(k in COMPONENTS)).sort();
  if (unknown.length > 0) {
    throw new Error(`Poste de panier inconnu : ${unknown[0]}. Postes : ${KEYS.join(", ")}`);
  }
  const raw = basket as Basket;
  const shares = {} as Record<BasketKey, number>;
  for (const key of KEYS) {
    const value: unknown = raw[key] ?? 0;
    if (!isNumber(value)) throw new Error(`La part de « ${key} » doit être un nombre`);
    if (value < 0) throw new Error(`La part de « ${key} » ne peut pas être négative`);
    shares[key] = value;
  }
  let total = 0;
  for (const key of KEYS) total += shares[key];
  if (Math.abs(total - 100) > SUM_TOLERANCE_PCT) {
    throw new Error(`Les parts du panier doivent totaliser 100 % (total reçu : ${pyRound(total, 2)} %)`);
  }
  const normalized = {} as Record<BasketKey, number>;
  for (const key of KEYS) normalized[key] = shares[key] / total;
  return normalized;
}

function codeFor(key: BasketKey, country: SimCountry): string {
  const code = COMPONENTS[key];
  return code in country.indices ? code : GAS_FALLBACK;
}

/** L(t) pour chaque période, base 2020-12 = 1. */
export function basketIndex(shares: Record<BasketKey, number>, country: SimCountry, periods: string[]): number[] {
  const base = periods.indexOf(BASE_PERIOD);
  const out = periods.map(() => 0);
  for (const key of KEYS) {
    const share = shares[key];
    if (share === 0) continue;
    const series = country.indices[codeFor(key, country)];
    if (!series) throw new Error(`Indice absent pour « ${key} »`);
    for (let t = 0; t < periods.length; t++) out[t] = (out[t] ?? 0) + (share * (series[t] ?? NaN)) / (series[base] ?? NaN);
  }
  return out;
}

interface Felt {
  level: number[];
  rows: SimRow[];
  peak: SimRow;
}

function felt(shares: Record<BasketKey, number>, code: string, data: SimulatorSection): Felt {
  const country = data.pays[code] as SimCountry;
  const level = basketIndex(shares, country, data.periodes);
  const start = data.periodes.indexOf(START_PERIOD);
  const rows: SimRow[] = [];
  for (let t = start; t < data.periodes.length; t++) {
    const value = 100 * ((level[t] as number) / (level[t - 12] as number) - 1);
    const official = country.inflation_officielle[t] as number;
    rows.push({
      periode: data.periodes[t] as string,
      inflation_ressentie_pct: pyRound(value, DECIMALS),
      inflation_officielle_pct: official,
      ecart_pp: pyRound(value - official, DECIMALS),
      hausse_cumulee_pct: pyRound(100 * ((level[t] as number) - 1), DECIMALS),
    });
  }
  let peak = rows[0] as SimRow;
  for (const r of rows) if (r.inflation_ressentie_pct > peak.inflation_ressentie_pct) peak = r;
  return { level, rows, peak };
}

function purchasingPower(salary: number, level: number[], country: SimCountry, periods: string[]): PurchasingPower | null {
  const wageIndex = country.salaire_indice_annuel;
  if (!wageIndex) return null;
  const start = periods.indexOf(START_PERIOD);
  let sum2021 = 0;
  for (let t = start; t < start + 12; t++) sum2021 += level[t] as number;
  const level2021 = sum2021 / 12;
  const serie: PurchasingPower["serie"] = [];
  for (let t = start; t < periods.length; t++) {
    const period = periods[t] as string;
    const nominal = salary * (wageIndex[period.slice(0, 4)] as number);
    const real = nominal / ((level[t] as number) / level2021);
    serie.push({ periode: period, salaire_nominal_eur: pyRound(nominal, DECIMALS), salaire_reel_eur_2021: pyRound(real, DECIMALS) });
  }
  let worst = serie[0] as PurchasingPower["serie"][number];
  for (const r of serie) if (r.salaire_reel_eur_2021 < worst.salaire_reel_eur_2021) worst = r;
  const last = serie[serie.length - 1] as PurchasingPower["serie"][number];
  return {
    salaire_2021_eur: salary,
    salaire_nominal_fin_eur: last.salaire_nominal_eur,
    salaire_reel_fin_eur_2021: last.salaire_reel_eur_2021,
    ecart_reel_fin_pct: pyRound(100 * (last.salaire_reel_eur_2021 / salary - 1), DECIMALS),
    pire_mois: worst.periode,
    ecart_reel_pire_pct: pyRound(100 * (worst.salaire_reel_eur_2021 / salary - 1), DECIMALS),
    serie,
  };
}

/** Même contrat que simulator.basket.simulate : lève une Error au message en français si l'entrée est invalide. */
export function simulateBasket(data: SimulatorSection, payload: SimPayload): SimResult {
  const code = validateCountry(payload.pays, data, "pays");
  const shares = validateBasket(payload, data);
  const salary: unknown = payload.salaire_mensuel_eur;
  if (salary !== undefined && (!isNumber(salary) || salary <= 0)) {
    throw new Error("Le salaire mensuel doit être un nombre strictement positif");
  }
  const compare = payload.pays_comparaison === undefined ? undefined : validateCountry(payload.pays_comparaison, data, "pays_comparaison");

  const own = felt(shares, code, data);
  let gapSum = 0;
  for (const r of own.rows) gapSum += r.ecart_pp;
  const last = own.rows[own.rows.length - 1] as SimRow;
  const panier = {} as Record<BasketKey, number>;
  for (const key of KEYS) panier[key] = pyRound(100 * shares[key], DECIMALS);

  const result: SimResult = {
    pays: code,
    panier,
    serie: own.rows,
    pic: { periode: own.peak.periode, inflation_ressentie_pct: own.peak.inflation_ressentie_pct },
    ecart_moyen_pp: pyRound(gapSum / own.rows.length, DECIMALS),
    hausse_cumulee_pct: last.hausse_cumulee_pct,
  };
  if (isNumber(salary)) {
    const power = purchasingPower(salary, own.level, data.pays[code] as SimCountry, data.periodes);
    result.pouvoir_achat = power;
    if (power === null) result.pouvoir_achat_indisponible = "Pas d'indice des salaires publié pour ce pays (Eurostat).";
  }
  if (compare !== undefined) {
    const other = felt(shares, compare, data);
    const otherLast = other.rows[other.rows.length - 1] as SimRow;
    result.comparaison = {
      pays: compare,
      pic: { periode: other.peak.periode, inflation_ressentie_pct: other.peak.inflation_ressentie_pct },
      hausse_cumulee_pct: otherLast.hausse_cumulee_pct,
      ecart_hausse_cumulee_pp: pyRound(last.hausse_cumulee_pct - otherLast.hausse_cumulee_pct, DECIMALS),
    };
  }
  return result;
}
