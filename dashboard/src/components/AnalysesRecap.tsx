import { ArrowUpRight } from "lucide-react";
import { ColabBubble } from "./ColabBubble";
import type { EnergyPrices } from "../lib/types";

interface Item {
  id: string;
  hypothesis: string;
  title: string;
  key: "h1" | "h3" | "asymetrie" | "h4" | "profils" | "h5";
  code: "dependance" | "transmission" | "asymetrie" | "aides" | "profils" | "ukraine";
  anchor: string;
  file: string;
  image?: string;
  alt?: string;
}

const ITEMS: Item[] = [
  { id: "dep", hypothesis: "H1 · H2", title: "Dépendance et inflation", key: "h1", code: "dependance", anchor: "#nuage", file: "analysis/dependency.py",
    image: "/colab/dependance-nuage.webp", alt: "Nuage de points : part de gaz russe en 2021 et pic d'inflation de l'énergie, 22 pays" },
  { id: "trans", hypothesis: "H3", title: "Transmission du gaz aux prix", key: "h3", code: "transmission", anchor: "#transmission", file: "analysis/transmission.py",
    image: "/colab/transmission-heatmap.webp", alt: "Carte de chaleur des corrélations décalées entre le TTF et chaque poste de prix" },
  { id: "asym", hypothesis: "Complément", title: "Fusée et plume", key: "asymetrie", code: "asymetrie", anchor: "#transmission", file: "analysis/asymmetry.py" },
  { id: "aides", hypothesis: "H4", title: "Aides et pouvoir d'achat", key: "h4", code: "aides", anchor: "#aides", file: "analysis/aids.py" },
  { id: "prof", hypothesis: "Exploration", title: "Profils de pays", key: "profils", code: "profils", anchor: "#profils", file: "analysis/profiles.py" },
  { id: "ukr", hypothesis: "H5", title: "Soutien à l'Ukraine", key: "h5", code: "ukraine", anchor: "#contexte", file: "analysis/ukraine.py" },
];

/** Récapitulatif des analyses d'origine : chaque carte rappelle le résultat et ouvre la preuve (capture et code réel). */
export function AnalysesRecap({ data }: { data: EnergyPrices }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {ITEMS.map((it) => {
        const text = data.a_retenir[it.key];
        return (
          <li key={it.id} className="card flex flex-col p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">{it.hypothesis}</span>
              <a href={it.anchor} className="inline-flex items-center gap-1 text-[12px] text-dim hover:text-ember-bright">
                Revoir le graphique <ArrowUpRight size={13} aria-hidden />
              </a>
            </div>
            <h3 className="mt-3 font-serif text-xl">{it.title}</h3>
            <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-soft">{typeof text === "string" ? text : ""}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <code className="font-mono text-[11px] text-muted">{it.file}</code>
              <ColabBubble figure={it.code} title={it.title} image={it.image} alt={it.alt} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
