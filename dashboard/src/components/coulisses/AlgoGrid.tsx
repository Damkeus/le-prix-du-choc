import { Activity, Ban, Brain, Calculator, Combine, GitCompareArrows, Layers, ListOrdered, Ruler, ShoppingBasket, Shapes, TreePine, TrendingUp, Waves } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { formatNumber } from "../../lib/format";
import { BASKET_ORDER, BASKET_STYLE, COICOP_STYLE, CONTRIBUTION_ORDER } from "../../lib/series";
import type { EnergyPrices } from "../../lib/types";
import { tiltHandlers, useInView } from "../../lib/useInView";
import {
  BasketViz, ContribViz, HungarianViz, KMeansViz, LagViz, RegressionViz, SeriesViz, SilhouetteViz, SpearmanViz,
} from "./AlgoVisuals";

interface Algo {
  Icon: LucideIcon;
  name: string;
  family: string;
  what: string;
  where: string;
  result: string;
  visual: (on: boolean) => ReactNode;
}

function Card({ algo, i }: { algo: Algo; i: number }) {
  const [ref, on] = useInView<HTMLLIElement>();
  const { Icon } = algo;
  return (
    <li ref={ref} {...tiltHandlers(6)}
      className={`tilt group flex flex-col rounded-2xl border border-line bg-surface/70 p-5 hover:border-ember/50 ${on ? "opacity-100" : "translate-y-6 opacity-0"}`}
      style={{ transitionProperty: "opacity, transform, border-color", transitionDuration: "800ms", transitionDelay: on ? `${(i % 3) * 90}ms` : "0ms" }}>
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-ember/12 text-ember-bright ring-1 ring-ember/25"><Icon size={20} aria-hidden /></span>
        <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">{algo.family}</span>
      </div>
      <h4 className="mt-3 font-serif text-xl text-ink">{algo.name}</h4>
      <p className="mt-1.5 text-[13px] leading-relaxed text-dim">{algo.what}</p>
      <div className="my-3 rounded-xl bg-night-deep/60 p-2">{algo.visual(on)}</div>
      <p className="text-[13px] text-soft"><span className="text-ember-bright">Résultat · </span>{algo.result}</p>
      <p className="mt-2 font-mono text-[11px] text-muted">{algo.where}</p>
    </li>
  );
}

function movingAverage(values: number[], n: number): number[] {
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i - n + 1), i + 1);
    return window.reduce((a, b) => a + b, 0) / window.length;
  }).slice(n - 1);
}

function buildAlgos(d: EnergyPrices): Algo[] {
  const h1 = d.dependance.h1;
  const pts = d.dependance.points
    .filter((p) => !p.origine_gaz_masquee && p.part_gaz_russe_2021_pct !== null && p.code_pays !== "CY")
    .map((p) => ({ x: p.part_gaz_russe_2021_pct as number, y: p.pic_inflation_energie_pct }));
  const es = d.transmission.series.find((s) => s.zone === "ES" && s.code_coicop === "CP0451");
  const de = d.transmission.series.find((s) => s.zone === "DE" && s.code_coicop === "CP0451");
  const ea = d.contributions.series.EA20 ?? {};
  const step = 4;
  const stacks = d.contributions.periodes.map((_, i) => i).filter((i) => i % step === 0)
    .map((i) => CONTRIBUTION_ORDER.map((c) => ea[c]?.[i] ?? 0));
  const published = d.contributions.periodes.map((_, i) => i).filter((i) => i % step === 0).map((i) => ea.publie?.[i] ?? 0);
  const serv = (d.panel_prix.series.EA20?.SERV?.indice_base_ref ?? []).filter((v): v is number => v !== null);
  const fr = d.simulateur.pays.FR?.panier_moyen;
  const p = d.profils;
  const chosen = p.balayage_k.find((s) => s.k === p.k);
  const ttfRef = d.marche_energie.map((m) => m.ttf_base_ref);
  const servSmooth = movingAverage(serv, 12);
  return [
    {
      Icon: Shapes, name: "k-means", family: "apprentissage non supervisé",
      what: "Regroupe les pays qui se ressemblent sur 5 variables standardisées : gaz russe, électricité fossile, aides, pic d'inflation, salaire réel.",
      where: "analysis/profiles.py · scikit-learn", result: `${p.k} profils, ${p.n_ajustement} pays ajustés, 5 rattachés (données incomplètes).`,
      visual: (on) => <KMeansViz on={on} k={p.k} />,
    },
    {
      Icon: Layers, name: "Silhouette et coude", family: "choix du modèle",
      what: "Mesure si chaque pays est plus proche de son groupe que du groupe voisin, pour k = 2 à 6. Règle écrite à l'avance.",
      where: "analysis/profiles.py · choose_k", result: `k = ${p.k}, silhouette ${formatNumber(chosen?.silhouette ?? 0, 2)}.`,
      visual: (on) => <SilhouetteViz on={on} scan={p.balayage_k} k={p.k} />,
    },
    {
      Icon: Combine, name: "Algorithme hongrois", family: "optimisation",
      what: "Donne à chaque groupe le nom qui décrit le mieux son centroïde : l'affectation globale optimale, indépendante de l'ordre des groupes.",
      where: "analysis/profiles.py · scipy linear_sum_assignment", result: p.profils.map((x) => x.nom).join(" · "),
      visual: (on) => <HungarianViz on={on} names={p.profils.map((x) => x.nom)} />,
    },
    {
      Icon: TrendingUp, name: "Régression linéaire (OLS)", family: "statistique",
      what: "La droite des moindres carrés résume la tendance du nuage : de combien monte le pic quand la dépendance augmente.",
      where: "analysis/_data.py · scipy.stats.linregress", result: `pente ${formatNumber(h1.principal.slope, 2)} point par point de gaz russe, R² = ${formatNumber(h1.principal.r2, 3)}.`,
      visual: (on) => <RegressionViz on={on} points={pts} slope={h1.principal.slope} intercept={h1.principal.intercept} xMax={100} yMax={Math.max(...pts.map((q) => q.y)) * 1.1} />,
    },
    {
      Icon: ListOrdered, name: "Corrélation de Spearman", family: "statistique",
      what: "Compare les rangs plutôt que les valeurs : robuste aux pays extrêmes, adaptée à 22-27 points. Seuil de 5 %.",
      where: "analysis/_data.py · scipy.stats.spearmanr", result: `H1 : ρ = ${formatNumber(h1.principal.spearman_rho, 2)}, p = ${formatNumber(h1.principal.spearman_p, 2)} → pas de lien.`,
      visual: (on) => <SpearmanViz on={on} />,
    },
    {
      Icon: GitCompareArrows, name: "Corrélations décalées", family: "séries temporelles",
      what: "Corrèle le TTF du mois t avec chaque poste au mois t + k, pour k = 0 à 12 : le décalage k* qui colle le mieux est le délai de transmission.",
      where: "analysis/transmission.py", result: `électricité : Espagne k* = ${es?.k_star ?? "—"} (barres), Allemagne k* = ${de?.k_star ?? "—"}.`,
      visual: (on) => <LagViz on={on} corrs={es?.correlations ?? []} kStar={es?.k_star ?? null} />,
    },
    {
      Icon: Activity, name: "Test de Dickey-Fuller (ADF)", family: "séries temporelles",
      what: "Teste si une série revient vers sa moyenne. Sinon, deux séries persistantes peuvent sembler corrélées par simple tendance commune : garde-fou.",
      where: "analysis/transmission.py · statsmodels adfuller", result: `TTF : p = ${formatNumber(d.transmission.adf_p_ttf, 2)} → persistant, lecture descriptive.`,
      visual: (on) => <SeriesViz on={on} values={ttfRef} />,
    },
    {
      Icon: Calculator, name: "Contributions exactes", family: "comptabilité d'indice",
      what: "L'indice HICP est chaîné chaque décembre : on découpe la hausse en deux morceaux pour que la somme des 4 postes égale exactement l'inflation publiée.",
      where: "dbt/models/marts/mart_contributions.sql · testé", result: "somme des contributions = inflation publiée, aux arrondis d'Eurostat près.",
      visual: (on) => <ContribViz on={on} stacks={stacks} published={published} colors={CONTRIBUTION_ORDER.map((c) => COICOP_STYLE[c]?.color ?? "#888")} />,
    },
    {
      Icon: ShoppingBasket, name: "Panier fixe (Laspeyres)", family: "simulateur",
      what: "Votre inflation : moyenne des indices des 6 postes, pondérés par votre budget, base décembre 2020. Écrit deux fois, Python et TypeScript.",
      where: "simulator/basket.py · dashboard/src/lib/basket.ts", result: `identique au centime sur ${d.reference_cases.length} cas de référence (vitest).`,
      visual: (on) => <BasketViz on={on} shares={BASKET_ORDER.map((k) => ({ value: fr?.[k] ?? 0, color: BASKET_STYLE[k].color }))} />,
    },
    {
      Icon: Waves, name: "Moyenne mobile sur 12 mois", family: "lissage",
      what: "Les indices ne sont pas désaisonnalisés : une moyenne sur 12 mois efface exactement le motif annuel avant de mesurer « fusée et plume ».",
      where: "analysis/asymmetry.py", result: "services zone euro (gris : brut, braise : lissé) ; aucune baisse après le pic.",
      visual: (on) => <SeriesViz on={on} values={serv.slice(11)} smooth={servSmooth} />,
    },
    {
      Icon: Ruler, name: "Arrondi « à la Python »", family: "ingénierie",
      what: "round(2,675 ; 2) vaut 2,67 en Python : le double vaut 2,67499…. La version TypeScript relit la valeur décimale exacte et arrondit au demi pair.",
      where: "dashboard/src/lib/pyround.ts", result: "parité exacte Python ↔ TypeScript, testée.",
      visual: () => (
        <div className="grid h-28 place-items-center font-mono text-[13px] text-soft">
          <span>2,675 → <span className="text-ember-bright">2,67</span> · 0,125 → <span className="text-ember-bright">0,12</span></span>
        </div>
      ),
    },
  ];
}

const REJECTED = [
  { Icon: TreePine, name: "Forêt aléatoire", why: "Des centaines d'arbres pour 27 pays : le modèle apprendrait le bruit de chaque pays. Avec si peu d'observations, il ne peut pas battre une simple moyenne de façon fiable." },
  { Icon: Brain, name: "Réseaux de neurones, LSTM", why: "Faits pour des milliers de séries ou d'exemples. Ici, 48 mois et 27 pays : aucune validation crédible possible." },
  { Icon: Ban, name: "Régression multiple causale", why: "Isoler l'effet du gaz russe demanderait de contrôler BCE, change, logistique, sécheresse : plus de variables que de degrés de liberté." },
];

export function AlgoGrid({ data }: { data: EnergyPrices }) {
  const algos = buildAlgos(data);
  return (
    <div>
      <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {algos.map((a, i) => <Card key={a.name} algo={a} i={i} />)}
      </ul>
      <div className="mt-8 rounded-2xl border border-dashed border-muted/40 p-5">
        <h4 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Écartés, et pourquoi</h4>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {REJECTED.map(({ Icon, name, why }) => (
            <li key={name} className="flex gap-3">
              <Icon size={22} className="mt-0.5 shrink-0 text-muted" aria-hidden />
              <div>
                <p className="text-[14px] font-medium text-soft line-through decoration-ember/60">{name}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-dim">{why}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
