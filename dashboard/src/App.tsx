import { ChevronDown } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { AsymmetryBars } from "./components/AsymmetryBars";
import { AnalysesRecap } from "./components/AnalysesRecap";
import { BacktestHeatmap } from "./components/BacktestHeatmap";
import { ColabCorner } from "./components/ColabBubble";
import { ChartSlot } from "./components/ChartKit";
import { DecisionSection } from "./components/DecisionSection";
import { EffectBars } from "./components/EffectBars";
import { DependencePanel } from "./components/DependencePanel";
import { Hero } from "./components/Hero";
import { Methodology } from "./components/Methodology";
import { ProfileGallery } from "./components/ProfileGallery";
import { Section } from "./components/Section";
import { Simulator } from "./components/Simulator";
import { Takeaway } from "./components/Takeaway";
import { UkraineContext } from "./components/UkraineContext";
import { ShockScrolly } from "./components/ShockScrolly";
import { EmberCursor } from "./components/story/EmberCursor";
import { StoryRail } from "./components/story/StoryRail";
import { Ticker } from "./components/story/Ticker";
import { useChapterTracking } from "./lib/useStory";
import type { EnergyPrices } from "./lib/types";
import { useEnergyData } from "./lib/useEnergyData";

// Recharts (le gros du bundle) n'est chargé qu'à l'arrivée des graphiques
const ShockChart = lazy(() => import("./components/ShockChart"));
const TransmissionHeatmap = lazy(() => import("./components/TransmissionHeatmap"));
const ScenarioChart = lazy(() => import("./components/ScenarioChart"));
const ContributionsChart = lazy(() => import("./components/ContributionsChart"));
const DependenceScatter = lazy(() => import("./components/DependenceScatter"));
const AidsPanel = lazy(() => import("./components/AidsPanel"));
// Fil directeur 3D : chargé après le premier affichage (Three.js partagé avec le flux du gaz)
const Coulisses = lazy(() => import("./components/coulisses/Coulisses"));
const StoryBackground = lazy(() => import("./components/story/StoryBackground"));

/** Monte le fond 3D quand le navigateur est inactif : il ne retarde jamais le premier affichage. */
function DeferredBackground({ data }: { data: EnergyPrices }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const id = idle(() => setShow(true));
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id as number);
  }, []);
  const countries = useMemo(
    () => data.pays.filter((p) => !p.est_agregat && p.lat !== null && p.lon !== null).map((p) => ({ lat: p.lat as number, lon: p.lon as number })),
    [data],
  );
  const sizes = useMemo(() => data.profils.profils.map((p) => p.taille), [data]);
  if (!show) return null;
  return (
    <Suspense fallback={null}>
      <StoryBackground countries={countries} profileSizes={sizes} />
    </Suspense>
  );
}

const text = (data: EnergyPrices, key: string): string => {
  const v = data.a_retenir[key];
  return typeof v === "string" ? v : "";
};

function Dashboard({ data }: { data: EnergyPrices }) {
  useChapterTracking(true);
  return (
    <>
      <DeferredBackground data={data} />
      <StoryRail />
      <EmberCursor />
      <Hero figures={data.a_retenir.chiffres_cles} />
      <Ticker data={data} />

      <Section id="dependance" index="01" kicker="Problème" title="La dépendance"
        lead={<>En 2021, une partie de l'Europe chauffe ses maisons et ses usines au gaz russe. Puis le flux se tarit. Faites défiler les années.</>}>
        <DependencePanel flux={data.flux_gaz_russe} pays={data.pays} points={data.dependance.points} />
      </Section>

      <Section id="choc" index="02" kicker="Problème" title="Le choc"
        lead={<>Le prix du gaz européen décolle dès l'automne 2021, puis s'envole avec la guerre et la fermeture de Nord Stream. Le pétrole bouge beaucoup moins.</>}>
        <ShockScrolly market={data.marche_energie} events={data.evenements} reference={data.a_retenir.chiffres_cles.ttf_reference_eur_mwh} />
        <Takeaway text={text(data, "choc")} />
        <details className="group mt-6 rounded-2xl border border-line bg-surface/50 p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] text-soft">
            Explorer les données : TTF et Brent rebasés, mois par mois
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-4"><ChartSlot height={420}><ShockChart market={data.marche_energie} events={data.evenements} /></ChartSlot></div>
        </details>
      </Section>

      <Section id="transmission" index="03" kicker="Démarche" title="La transmission"
        lead={<>Combien de mois entre le marché du gaz et les prix en rayon ? Ça dépend du poste… et du pays : tarif indexé sur le marché, contrats annuels ou bouclier.</>}>
        <ColabCorner figure="transmission" title="Transmission du gaz aux prix" image="/colab/transmission-heatmap.webp"><ChartSlot height={420}><TransmissionHeatmap transmission={data.transmission} pays={data.pays} /></ChartSlot></ColabCorner>
        <Takeaway text={text(data, "h3")} />
        <ColabCorner figure="asymetrie" title="Fusée et plume"><AsymmetryBars series={data.asymetrie.series} /></ColabCorner>
        <Takeaway text={text(data, "asymetrie")} />
      </Section>

      <Section id="contributions" index="04" kicker="Démarche" title="Ce qui a fait l'inflation"
        lead={<>D'abord l'énergie, puis l'alimentation, enfin les biens et les services. Choisissez un pays pour voir qui a porté la hausse, mois par mois.</>}>
        <ChartSlot height={440}><ContributionsChart contributions={data.contributions} pays={data.pays} /></ChartSlot>
      </Section>

      <Section id="scenarios" index="05" kicker="Démarche" title={"Et sans la guerre\u00a0?"}
        lead={<>Ce qu'auraient coûté l'énergie et la nourriture si l'invasion n'avait pas eu lieu : deux scénarios, inflation théorique incluse, comparés au prix réel. Sélectionnez les produits.</>}>
        <ChartSlot height={560}><ScenarioChart /></ChartSlot>
        <Takeaway text="L'énergie explose bien au-delà de ses scénarios (gaz TTF : +510 % contre le plateau, +1 136 % contre la tendance). L'alimentation, elle, reste dans la fourchette ou retombe dessous : la guerre a surtout pesé sur la facture d'énergie, très peu sur le panier alimentaire pris globalement." />
        <div className="mt-8"><EffectBars /></div>
        <div className="mt-8"><BacktestHeatmap /></div>
      </Section>

      <Section id="nuage" index="06" kicker="Découvertes" title={"Dépendance → inflation\u00a0?"}
        lead={<>Le test de nos hypothèses H1 et H2 sur les 27 pays. Le résultat est plus nuancé que l'intuition de départ.</>}>
        <ColabCorner figure="dependance" title="Dépendance et inflation" image="/colab/dependance-nuage.webp"><ChartSlot height={480}><DependenceScatter dependance={data.dependance} /></ChartSlot></ColabCorner>
        <Takeaway text={text(data, "h1")} />
        <Takeaway text={text(data, "h2")} />
      </Section>

      <Section id="aides" index="07" kicker="Découvertes" title="Les aides et le pouvoir d'achat"
        lead={<>Boucliers tarifaires, baisses de taxes, chèques énergie : les États ont dépensé très inégalement. Le salaire réel, lui, a reculé presque partout.</>}>
        <ColabCorner figure="aides" title="Aides et pouvoir d'achat"><ChartSlot height={720}><AidsPanel aides={data.aides} /></ChartSlot></ColabCorner>
        <Takeaway text={text(data, "h4")} />
      </Section>

      <Section id="profils" index="08" kicker="Découvertes" title="Profils de pays"
        lead={<>Cinq variables, un regroupement k-means : des familles de pays face au même choc. Une lecture structurée, pas une loi.</>}>
        <ColabCorner figure="profils" title="Profils de pays"><ProfileGallery profils={data.profils} pays={data.pays} /></ColabCorner>
        <Takeaway text={text(data, "profils")} />
      </Section>

      <Section id="contexte" index="09" kicker="Contexte" title="Le soutien à l'Ukraine"
        lead={<>Contexte, présenté de façon descriptive : le soutien bilatéral des pays de l'UE, rapporté à leur PIB.</>}>
        <ColabCorner figure="ukraine" title="Soutien à l'Ukraine"><UkraineContext soutien={data.soutien_ukraine} /></ColabCorner>
        <Takeaway text={text(data, "h5")} />
      </Section>

      <Section id="simulateur" index="10" kicker="Recommandations" title={"Et votre panier\u00a0?"}
        lead={<>L'inflation officielle est une moyenne. Composez votre budget, choisissez votre pays : voici votre inflation ressentie, et ce qu'il reste de votre salaire.</>}>
        <Simulator sim={data.simulateur} />
      </Section>

      <Section id="decision" index="11" kicker="Recommandations" title={"Décider avec les données"}
        lead={<>De l'enquête aux réflexes : comment ces chiffres peuvent changer la manière de consommer.</>}>
        <DecisionSection />
      </Section>

      <Section id="preuves" index="12" kicker="Preuves" title={"Nos analyses, preuves à l'appui"}
        lead={<>Chaque résultat du récit s'appuie sur un calcul que l'on peut relire : la capture du graphique et le code qui l'a produit, dans une bulle.</>}>
        <AnalysesRecap data={data} />
      </Section>

      <Section id="methode" index="13" kicker="Méthode" title="Méthode et limites"
        lead={<>Ce qu'il faut savoir pour lire ces chiffres correctement.</>}>
        <Methodology data={data} />
      </Section>

      <Section id="coulisses" index="14" kicker="Coulisses" title="Sous le capot"
        lead={<>Les bibliothèques, les algorithmes et le chemin de chaque chiffre. Chaque carte montre ce que fait la méthode, où elle vit dans le code et ce qu'elle a donné sur nos données.</>}>
        <ChartSlot height={1400}><Coulisses data={data} /></ChartSlot>
      </Section>
    </>
  );
}

export function App() {
  const state = useEnergyData();
  return (
    <div className="grain relative isolate mx-auto max-w-6xl px-4 sm:px-8 xl:pl-24">
      <header className="flex items-center justify-between gap-3 py-6">
        <a href="/" className="flex items-center gap-2.5 font-serif text-xl tracking-wide">
          <span className="inline-block size-2.5 rounded-full bg-ember shadow-[0_0_18px_rgb(244_162_89/0.9)]" />
          Le prix du choc
        </a>
        <span className="rounded-full border border-line bg-surface/70 px-3 py-1 font-mono text-[11px] text-dim">UE-27 · 2021-2024</span>
      </header>
      <main>
        {state.status === "loading" && <div className="py-32 text-center text-muted" role="status">Chargement des données…</div>}
        {state.status === "error" && (
          <div className="my-20 rounded-2xl border border-up/40 bg-up/10 p-6 text-up" role="alert">
            Impossible de charger les données ({state.message}). Rechargez la page.
          </div>
        )}
        {state.status === "ready" && <Dashboard data={state.data} />}
      </main>
      <footer className="border-t border-line py-10 text-xs leading-relaxed text-muted">
        Projet de fin de bootcamp data (Le Wagon) · Données publiques : Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel,
        Kiel Institute · Corrélations, pas causalité.
      </footer>
    </div>
  );
}
