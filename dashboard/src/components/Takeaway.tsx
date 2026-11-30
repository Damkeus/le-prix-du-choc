import { Lightbulb } from "lucide-react";
import { statusTone } from "../lib/format";

const TONE = {
  ok: "border-down/40 bg-down/10 text-down",
  partial: "border-ember/40 bg-ember/10 text-ember-bright",
  no: "border-line bg-surface2 text-soft",
} as const;

/** Badge de statut d'hypothèse : libellé texte, jamais la couleur seule. */
export function StatusBadge({ hypothesis, status }: { hypothesis: string; status: string }) {
  const { label, tone } = statusTone(status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${TONE[tone]}`}>
      {hypothesis} · {label}
    </span>
  );
}

/** Encadré « À retenir » : phrase générée par l'export à partir des chiffres (aucun nombre saisi à la main). */
export function Takeaway({ text }: { text: string }) {
  return (
    <aside className="mt-6 flex gap-3 rounded-2xl border border-ember/25 bg-ember/[0.05] p-4 text-[14px] leading-relaxed text-soft">
      <Lightbulb size={18} className="mt-0.5 shrink-0 text-ember" aria-hidden />
      <p>
        <strong className="font-semibold text-ember-bright">À retenir : </strong>
        {text}
      </p>
    </aside>
  );
}
