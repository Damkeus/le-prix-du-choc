/**
 * Résultats du notebook Colab « et sans la guerre ? » (scénarios contrefactuels réinflatés).
 *
 * PROVISOIRE : le notebook n'est pas encore dans le dépôt. Les valeurs ci-dessous sont relevées sur ses
 * captures (public/colab/*) : les écarts de la guerre (EFFECTS) et la matrice d'erreur (BACKTEST) sont exacts
 * (lus dans les figures) ; les courbes sont reconstruites par interpolation entre des points d'ancrage lus
 * sur les graphiques, donc fidèles à la forme mais pas au mois près. Quand le notebook exporte ses séries
 * (scenarios.json), seul ce fichier est à remplacer : les composants ne changent pas.
 */

export type Group = "food" | "energy";

export interface ScenarioSeries {
  id: string;
  group: Group;
  label: string;
  unit: string;
  /** Série témoin : prix dont la hausse n'est pas (ou peu) liée à la guerre. */
  witness?: boolean;
  /** Fin de la période d'apprentissage (incluse). */
  learnEnd: string;
  /** Points d'ancrage [période, valeur] de la série réelle. */
  anchors: [string, number][];
  /** Scénario « plateau » : valeur au premier et au dernier mois affichés. */
  plateau: [number, number];
  /** Scénario « tendance » : valeur au premier et au dernier mois affichés. */
  trend: [number, number];
  /** Écart moyen février-décembre 2022 entre le réel et chaque scénario, en %. */
  effect: { plateau: number; trend: number };
}

export interface ScenarioPoint {
  periode: string;
  reel: number;
  plateau: number;
  tendance: number;
}

const FOOD_START = "2020-01";
const ENERGY_START = "2018-01";
export const END = "2024-12";
export const WAR_START = "2022-02";

const monthIndex = (p: string): number => {
  const [y, m] = p.split("-").map(Number);
  return (y as number) * 12 + (m as number) - 1;
};
const monthLabel = (i: number): string => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;

/** Série mensuelle complète à partir des points d'ancrage (interpolation linéaire). */
export function buildPoints(s: ScenarioSeries): ScenarioPoint[] {
  const start = monthIndex(s.group === "food" ? FOOD_START : ENERGY_START);
  const end = monthIndex(END);
  const n = end - start;
  const anchors = s.anchors.map(([p, v]) => [monthIndex(p), v] as const);
  const real = (i: number): number => {
    const next = anchors.findIndex(([ai]) => ai >= i);
    if (next <= 0) return (anchors[Math.max(next, 0)] as readonly [number, number])[1];
    const [i1, v1] = anchors[next - 1] as readonly [number, number];
    const [i2, v2] = anchors[next] as readonly [number, number];
    return i2 === i1 ? v2 : v1 + ((v2 - v1) * (i - i1)) / (i2 - i1);
  };
  return Array.from({ length: n + 1 }, (_, k) => {
    const i = start + k;
    const t = k / n;
    return {
      periode: monthLabel(i),
      reel: Math.round(real(i) * 100) / 100,
      plateau: Math.round((s.plateau[0] + (s.plateau[1] - s.plateau[0]) * t) * 100) / 100,
      tendance: Math.round((s.trend[0] + (s.trend[1] - s.trend[0]) * t) * 100) / 100,
    };
  });
}

export const SERIES: ScenarioSeries[] = [
  {
    id: "fao_global", group: "food", label: "FAO global", unit: "indice", learnEnd: "2021-12",
    anchors: [["2020-01", 103], ["2020-05", 92], ["2020-09", 97], ["2021-01", 113], ["2021-06", 128], ["2021-10", 135], ["2022-01", 139],
      ["2022-03", 160], ["2022-06", 141], ["2022-09", 136], ["2023-01", 130], ["2023-06", 123], ["2023-12", 118], ["2024-06", 121], ["2024-12", 127]],
    plateau: [128, 143], trend: [90, 219], effect: { plateau: 8, trend: -4 },
  },
  {
    id: "cereales", group: "food", label: "Céréales", unit: "indice", learnEnd: "2021-12",
    anchors: [["2020-01", 101], ["2020-06", 98], ["2021-01", 112], ["2021-06", 126], ["2021-12", 142], ["2022-02", 147], ["2022-03", 170],
      ["2022-05", 173], ["2022-07", 148], ["2022-12", 147], ["2023-06", 128], ["2023-12", 113], ["2024-06", 118], ["2024-12", 111]],
    plateau: [133, 148], trend: [93, 228], effect: { plateau: 12, trend: -1 },
  },
  {
    id: "huiles", group: "food", label: "Huiles", unit: "indice", learnEnd: "2021-12",
    anchors: [["2020-01", 110], ["2020-05", 79], ["2021-01", 120], ["2021-06", 160], ["2021-10", 186], ["2022-01", 185], ["2022-03", 250],
      ["2022-06", 230], ["2022-09", 168], ["2023-01", 150], ["2023-06", 125], ["2024-01", 125], ["2024-12", 162]],
    plateau: [172, 192], trend: [80, 382], effect: { plateau: 4, trend: -16 },
  },
  {
    id: "viande", group: "food", label: "Viande", unit: "indice", learnEnd: "2021-12",
    anchors: [["2020-01", 103], ["2020-08", 91], ["2021-01", 98], ["2021-08", 113], ["2022-01", 111], ["2022-03", 119], ["2022-06", 125],
      ["2022-10", 111], ["2023-06", 116], ["2023-12", 111], ["2024-06", 118], ["2024-10", 122], ["2024-12", 119]],
    plateau: [108, 120], trend: [92, 146], effect: { plateau: 4, trend: 1 },
  },
  {
    id: "laitiers", group: "food", label: "Produits laitiers", unit: "indice", learnEnd: "2021-12",
    anchors: [["2020-01", 104], ["2020-05", 95], ["2021-01", 112], ["2021-12", 135], ["2022-03", 150], ["2022-06", 158], ["2022-09", 148],
      ["2023-01", 140], ["2023-09", 113], ["2024-01", 118], ["2024-06", 128], ["2024-12", 141]],
    plateau: [121, 135], trend: [95, 185], effect: { plateau: 19, trend: 9 },
  },
  {
    id: "sucre", group: "food", label: "Sucre", unit: "indice", learnEnd: "2021-12",
    anchors: [["2020-01", 87], ["2020-04", 63], ["2020-09", 85], ["2021-06", 105], ["2021-09", 120], ["2022-01", 112], ["2022-03", 120],
      ["2022-07", 111], ["2022-10", 120], ["2023-04", 150], ["2023-07", 162], ["2023-09", 162], ["2023-11", 135], ["2024-05", 120], ["2024-10", 130], ["2024-12", 120]],
    plateau: [115, 127], trend: [70, 207], effect: { plateau: -5, trend: -15 },
  },
  {
    id: "cacao", group: "food", label: "Cacao (témoin)", unit: "€/t", witness: true, learnEnd: "2021-12",
    anchors: [["2020-01", 2400], ["2020-03", 2600], ["2020-06", 2200], ["2021-12", 2200], ["2022-12", 2400], ["2023-06", 2900], ["2023-12", 3800],
      ["2024-02", 4100], ["2024-04", 9700], ["2024-05", 8000], ["2024-06", 8600], ["2024-07", 7400], ["2024-08", 8100], ["2024-10", 6700], ["2024-11", 7600], ["2024-12", 10300]],
    plateau: [2200, 2350], trend: [2250, 1900], effect: { plateau: 4, trend: 14 },
  },
  {
    id: "ttf", group: "energy", label: "Gaz TTF", unit: "€/MWh", learnEnd: "2021-05",
    anchors: [["2018-01", 18], ["2018-09", 28], ["2019-01", 22], ["2019-06", 14], ["2020-01", 12], ["2020-06", 6], ["2021-01", 18], ["2021-06", 22],
      ["2021-08", 38], ["2021-09", 48], ["2021-10", 75], ["2021-12", 92], ["2022-01", 85], ["2022-03", 130], ["2022-06", 105], ["2022-08", 236],
      ["2022-10", 135], ["2022-12", 118], ["2023-02", 63], ["2023-06", 32], ["2023-09", 40], ["2023-12", 35], ["2024-06", 33], ["2024-12", 46]],
    plateau: [21, 24], trend: [20, 6], effect: { plateau: 510, trend: 1136 },
  },
  {
    id: "brent", group: "energy", label: "Pétrole Brent", unit: "$/baril", learnEnd: "2021-05",
    anchors: [["2018-01", 70], ["2018-10", 80], ["2019-01", 57], ["2019-05", 70], ["2020-01", 65], ["2020-04", 24], ["2020-10", 41], ["2021-06", 73],
      ["2021-10", 83], ["2022-01", 87], ["2022-03", 116], ["2022-06", 120], ["2022-09", 92], ["2023-01", 82], ["2023-04", 85], ["2023-09", 94],
      ["2024-01", 78], ["2024-12", 74]],
    plateau: [61, 71], trend: [72, 20], effect: { plateau: 52, trend: 155 },
  },
  {
    id: "henry_hub", group: "energy", label: "Gaz Henry Hub (témoin)", unit: "$/MMBtu", witness: true, learnEnd: "2021-05",
    anchors: [["2018-01", 3.9], ["2018-03", 2.7], ["2018-10", 3.4], ["2019-01", 3], ["2019-12", 2.3], ["2020-06", 1.7], ["2021-02", 5], ["2021-06", 3.2],
      ["2021-10", 5.5], ["2022-01", 4.4], ["2022-03", 4.9], ["2022-06", 8.1], ["2022-08", 8.8], ["2022-12", 5.5], ["2023-03", 2.5], ["2023-06", 2.2],
      ["2024-03", 1.6], ["2024-08", 2], ["2024-12", 3.1]],
    plateau: [3, 3.5], trend: [3, 1.7], effect: { plateau: 100, trend: 205 },
  },
];

/** Backtest « temps calme » : erreur moyenne (MAPE, %) de chaque méthode avant la guerre, par série. */
export const BACKTEST_COLUMNS = [
  "FAO global", "Céréales", "Huiles", "Viande", "Produits laitiers", "Sucre", "Cacao (témoin)", "Gaz TTF", "Pétrole Brent", "Gaz Henry Hub (témoin)",
] as const;

export const BACKTEST_ROWS: { code: string; label: string; mape: number[] }[] = [
  { code: "A2b", label: "Dernier prix réinflaté", mape: [4.0, 4.0, 9.2, 1.0, 4.1, 7.2, 9.0, 20.9, 21.7, 14.7] },
  { code: "A1", label: "Plateau nominal", mape: [4.7, 4.6, 9.8, 1.2, 4.5, 7.9, 9.8, 21.5, 22.2, 15.3] },
  { code: "A2", label: "Plateau 6 mois réinflaté", mape: [6.8, 5.1, 9.3, 7.0, 4.6, 12.7, 5.4, 44.1, 31.3, 25.1] },
  { code: "A4", label: "Tendance linéaire réinflatée", mape: [1.0, 4.1, 6.4, 7.8, 2.6, 6.6, 11.4, 69.5, 43.9, 42.5] },
  { code: "A5", label: "Tendance log réinflatée", mape: [1.3, 5.9, 14.0, 8.1, 2.4, 6.0, 10.7, 64.6, 41.8, 39.6] },
  { code: "A3", label: "Moyenne 12 mois réinflatée", mape: [14.2, 11.7, 22.3, 11.4, 9.1, 20.2, 3.8, 53.7, 33.1, 31.9] },
];

export const seriesByGroup = (g: Group): ScenarioSeries[] => SERIES.filter((s) => s.group === g);
