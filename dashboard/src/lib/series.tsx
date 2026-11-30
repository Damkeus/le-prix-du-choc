/**
 * Identité visuelle des postes : une couleur ET une icône, pour ne jamais coder l'information par la couleur seule.
 * Couleurs validées (daltonisme protan/deutan, vision normale, contraste) dans l'ordre CARBURANT → BIENS.
 */
import { ConciergeBell, Flame, Fuel, Package, Plug, TrendingDown, TrendingUp, Wheat, Zap, type LucideIcon } from "lucide-react";
import type { BasketKey } from "./types";

export interface SeriesStyle {
  label: string;
  short: string;
  color: string;
  Icon: LucideIcon;
}

/** Clés du panier, dans l'ordre validé pour les barres empilées (aucune paire vert/jaune adjacente). */
export const BASKET_ORDER: BasketKey[] = ["carburant", "electricite", "gaz", "alimentation", "services", "biens"];

export const BASKET_STYLE: Record<BasketKey, SeriesStyle> = {
  carburant: { label: "Carburant", short: "Carb.", color: "#05a5ae", Icon: Fuel },
  electricite: { label: "Électricité", short: "Élec.", color: "#a88724", Icon: Zap },
  gaz: { label: "Gaz", short: "Gaz", color: "#1976c5", Icon: Flame },
  alimentation: { label: "Alimentation", short: "Alim.", color: "#26a443", Icon: Wheat },
  services: { label: "Services", short: "Serv.", color: "#8645b6", Icon: ConciergeBell },
  biens: { label: "Biens", short: "Biens", color: "#ce7396", Icon: Package },
};

/** Codes COICOP / agrégats HICP → style (l'énergie agrégée a sa propre teinte braise). */
export const COICOP_STYLE: Record<string, SeriesStyle> = {
  CP0722: BASKET_STYLE.carburant,
  CP0451: BASKET_STYLE.electricite,
  CP0452: BASKET_STYLE.gaz,
  FOOD: BASKET_STYLE.alimentation,
  SERV: BASKET_STYLE.services,
  IGD_NNRG: BASKET_STYLE.biens,
  NRG: { label: "Énergie", short: "Énergie", color: "#e96a04", Icon: Plug },
  CP00: { label: "Ensemble", short: "Total", color: "#ece8f4", Icon: Plug },
};

/** Ordre validé pour les contributions empilées : énergie, alimentation, biens, services. */
export const CONTRIBUTION_ORDER = ["NRG", "FOOD", "IGD_NNRG", "SERV"] as const;

export const DIVERGING = { up: "#ef5f5f", down: "#3fcf8e", neutral: "#6f717d" } as const;

interface LabelProps {
  code: string;
  className?: string;
}

/** Pastille couleur + icône + libellé : l'identité d'une série lisible sans la couleur. */
export function SeriesLabel({ code, className = "" }: LabelProps) {
  const style = COICOP_STYLE[code];
  if (!style) return <span className={className}>{code}</span>;
  const { Icon, color, label } = style;
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="grid size-5 place-items-center rounded-md" style={{ background: `${color}26`, color }} aria-hidden>
        <Icon size={13} strokeWidth={2.2} />
      </span>
      <span>{label}</span>
    </span>
  );
}

/** Écart signé : flèche + signe + couleur (rouge = au-dessus, vert = en dessous). */
export function Gap({ value, unit = "pt", digits = 1 }: { value: number; unit?: string; digits?: number }) {
  const up = value > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const color = value === 0 ? DIVERGING.neutral : up ? DIVERGING.up : DIVERGING.down;
  const text = `${up ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("fr-FR", { maximumFractionDigits: digits, minimumFractionDigits: digits })}`;
  return (
    <span className="inline-flex items-center gap-1 tabular" style={{ color }}>
      <Icon size={14} aria-hidden />
      {text} {unit}
    </span>
  );
}
