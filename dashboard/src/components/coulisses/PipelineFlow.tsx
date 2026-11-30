import { Braces, Database, Download, FileCode2, MonitorPlay, Table2 } from "lucide-react";

const STEPS = [
  { Icon: Download, title: "Sources", sub: "Eurostat, BM, BCE, INSEE, Ember, Bruegel, Kiel" },
  { Icon: Table2, title: "Extraction", sub: "Python · tables longues" },
  { Icon: Database, title: "dbt + DuckDB", sub: "modèle UML · 98 tests" },
  { Icon: FileCode2, title: "Analyses", sub: "Python · stats et k-means" },
  { Icon: Braces, title: "Contrat JSON", sub: "une seule source de vérité" },
  { Icon: MonitorPlay, title: "Site · vidéo · dossier", sub: "même chiffres partout" },
];

/**
 * Le pipeline, avec des « paquets » de données qui circulent d'une étape à l'autre (animation CSS sur
 * offset-path : seul le compositeur travaille). Mouvement réduit : les paquets disparaissent.
 */
export function PipelineFlow() {
  return (
    <figure className="card relative overflow-hidden p-5">
      <ol className="relative grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {STEPS.map(({ Icon, title, sub }, i) => (
          <li key={title} className="relative flex flex-col items-start gap-2 rounded-xl border border-line bg-night-deep/50 p-3">
            <span className="font-mono text-[10px] text-ember">0{i + 1}</span>
            <Icon size={22} className="text-ember-bright" aria-hidden />
            <span className="text-[14px] font-medium text-ink">{title}</span>
            <span className="text-[11px] leading-snug text-dim">{sub}</span>
          </li>
        ))}
      </ol>
      <div className="pipeline-packets pointer-events-none absolute inset-x-5 top-1/2 hidden h-px xl:block" aria-hidden>
        <div className="absolute inset-0 bg-gradient-to-r from-ember/0 via-ember/40 to-ember/0" />
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="packet-lane absolute inset-0" style={{ animationDelay: `${i * -0.9}s` }}>
            <span className="absolute left-0 top-[-3px] size-[7px] rounded-full bg-ember-pale shadow-[0_0_10px_3px_rgb(244_162_89/0.7)]" />
          </span>
        ))}
      </div>
      <figcaption className="mt-3 text-[12px] text-muted">Chaque chiffre de ce site remonte, par ce chemin, à une source publique.</figcaption>
    </figure>
  );
}
