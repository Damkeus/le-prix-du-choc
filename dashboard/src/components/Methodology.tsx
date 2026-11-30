import { ExternalLink } from "lucide-react";
import type { EnergyPrices } from "../lib/types";

const DIMENSIONS = [
  { name: "Pays", key: "code_pays", note: "UE-27 + agrégats" },
  { name: "Mois", key: "periode", note: "2018-01 → 2024-12" },
  { name: "PosteCOICOP", key: "code_coicop", note: "21 postes HICP" },
  { name: "SourceElec", key: "code_source", note: "9 sources Ember" },
];

const FACTS = [
  { name: "IndicePrix", grain: "pays × mois × poste", src: "Eurostat HICP" },
  { name: "Consommation", grain: "pays × année × poste", src: "Eurostat", gap: true },
  { name: "ImportGaz", grain: "pays × mois × partenaire frontière", src: "Eurostat", gap: true },
  { name: "MixElectrique", grain: "pays × année × source", src: "Ember" },
  { name: "AidePublique", grain: "une ligne par mesure", src: "Bruegel" },
  { name: "SoutienUkraine", grain: "pays × type d'aide", src: "Kiel Institute" },
  { name: "PIB", grain: "pays × trimestre", src: "Eurostat", gap: true },
  { name: "Salaire", grain: "pays × trimestre", src: "Eurostat", gap: true },
  { name: "PrixGazMarche", grain: "mois", src: "Banque mondiale, BCE" },
];

const LIMITS = [
  "Corrélation n'est pas causalité. Reprise post-Covid, chaînes logistiques, politique monétaire de la BCE, change EUR/USD et sécheresse 2022 jouent en même temps.",
  "27 pays : les liens entre pays sont fragiles, et le lien gaz russe ↔ durée disparaît dans la seule zone euro (pays d'Europe centrale et orientale).",
  "Origine du gaz masquée pour l'Autriche, le Danemark, la Croatie et la Slovénie : exclus du test H1.",
  "Aides Bruegel arrêtées en janvier 2023 : ce sont des planchers. Les budgets annoncés ne sont pas des dépenses réalisées.",
  "Salaire : indice du coût salarial (non désaisonnalisé), absent pour le Danemark et la Suède ; pas de salaires mensuels.",
  "Profils types du simulateur : hypothèses écrites, étiquetées « simulé ». Le panier moyen du pays vient, lui, des pondérations HICP.",
];

/** Méthode, limites et modèle de données, directement sur la page. */
export function Methodology({ data }: { data: EnergyPrices }) {
  return (
    <div className="grid gap-8">
      <ol className="grid gap-3 text-[14px] leading-relaxed text-soft">
        <li><strong className="text-ink">1. Données publiques vérifiées avant la méthode.</strong> Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel, Kiel. Les pièges (TTF ≠ Henry Hub, gaz mensuel compté au transit) sont documentés.</li>
        <li><strong className="text-ink">2. Un modèle en étoile testé.</strong> dbt + DuckDB, clés et relations vérifiées, plus des tests métier : pondérations = 1 000 ‰, contributions = inflation publiée, IPC INSEE ≈ HICP Eurostat.</li>
        <li><strong className="text-ink">3. Des liens mesurés, pas supposés.</strong> ρ de Spearman et droite simple, corrélations décalées avec test ADF, k-means à règle écrite.</li>
        <li><strong className="text-ink">4. Un contrat unique.</strong> Tous les chiffres de cette page viennent d'un seul fichier JSON versionné (schéma v{data.meta.schema_version}, généré le {data.meta.genere_le}).</li>
        <li><strong className="text-ink">5. Deux implémentations du simulateur.</strong> Python et TypeScript, identiques au centime sur des cas de référence.</li>
      </ol>

      <figure className="card p-4">
        <p className="mb-3 text-[13px] text-soft">Modèle de données : 4 dimensions, 9 faits (étoile)</p>
        <div className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <ul className="grid content-start gap-2">
            {DIMENSIONS.map((d) => (
              <li key={d.name} className="rounded-xl border border-ember/40 bg-ember/[0.06] px-3 py-2">
                <p className="font-mono text-[13px] text-ember-bright">{d.name}</p>
                <p className="text-[11px] text-dim">PK {d.key} · {d.note}</p>
              </li>
            ))}
          </ul>
          <ul className="grid gap-2 sm:grid-cols-2">
            {FACTS.map((f) => (
              <li key={f.name} className={`rounded-xl border px-3 py-2 ${f.gap ? "border-dashed border-muted/60" : "border-line"}`}>
                <p className="font-mono text-[12px] text-ink">{f.name}</p>
                <p className="text-[11px] text-dim">{f.grain}</p>
                <p className="text-[10px] text-muted">{f.src}</p>
              </li>
            ))}
          </ul>
        </div>
        <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
          <span>Bordure en pointillés : grain réel différent de l'UML (documenté), clés étrangères testées vers chaque dimension.</span>
          <a href="/uml.svg" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ember-bright underline-offset-4 hover:underline">
            UML complet <ExternalLink size={12} aria-hidden />
          </a>
        </figcaption>
      </figure>

      <div>
        <h3 className="font-serif text-xl text-ink">Limites</h3>
        <ul className="mt-3 grid gap-2 text-[13px] leading-relaxed text-dim">
          {LIMITS.map((l) => <li key={l} className="border-l-2 border-line pl-3">{l}</li>)}
        </ul>
        <p className="mt-4 text-[12px] text-muted">
          Sources : {Object.values(data.meta.sources).join(" · ")}.
        </p>
      </div>
    </div>
  );
}
