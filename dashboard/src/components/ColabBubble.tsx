import { Check, Code2, Copy, X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { ANALYSIS_CODE } from "../data/analysisCode";
import { CODE_PROVISOIRE, COLAB_CODE } from "../data/colabCode";

const ALL_CODE: Record<string, string> = { ...COLAB_CODE, ...ANALYSIS_CODE };

interface Props {
  figure: keyof typeof COLAB_CODE | keyof typeof ANALYSIS_CODE;
  title: string;
  /** Capture brute du notebook ; sans elle, la fenêtre n'affiche que le code. */
  image?: string;
  alt?: string;
  /** « corner » : pastille discrète posée sur le graphique ; « pill » : bouton libellé. */
  variant?: "pill" | "corner";
}

/**
 * Bulle « Colab » : ouvre une fenêtre avec la capture brute du notebook et le code qui l'a produite,
 * pour pouvoir démontrer chaque graphique en soutenance. <dialog> natif : focus piégé, Échap, fond cliquable.
 */
export function ColabBubble({ figure, title, image, alt, variant = "pill" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const code = ALL_CODE[figure] ?? "";
  const provisional = CODE_PROVISOIRE && figure in COLAB_CODE;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        title="Voir le Colab : capture et code"
        aria-label={variant === "corner" ? `Voir le Colab : ${title}` : undefined}
        className={variant === "corner"
          ? "grid size-8 place-items-center rounded-full border border-ember/30 bg-night-deep/70 text-ember/80 opacity-60 backdrop-blur transition-all duration-200 hover:scale-110 hover:border-ember hover:opacity-100 focus-visible:opacity-100"
          : "group inline-flex items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-[12px] text-ember-pale transition-colors hover:border-ember hover:bg-ember/20"}
        aria-haspopup="dialog"
      >
        <Code2 size={variant === "corner" ? 15 : 14} aria-hidden />
        {variant === "pill" && "Voir le Colab : capture et code"}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`colab-${figure}`}
        onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="m-auto w-[min(96vw,64rem)] max-h-[92vh] overflow-y-auto rounded-2xl border border-ember/30 bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-ember">Google Colab · preuve de la figure</p>
            <h3 id={`colab-${figure}`} className="mt-1 font-serif text-2xl">{title}</h3>
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fermer"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-dim hover:border-ember hover:text-ink">
            <X size={16} aria-hidden />
          </button>
        </div>
        <div className={`grid gap-5 p-5 ${image ? "lg:grid-cols-2" : ""}`}>
          {image && <figure className="min-w-0">
            <figcaption className="mb-2 text-[12px] uppercase tracking-wider text-muted">Sortie brute du notebook</figcaption>
            <a href={image} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line bg-white">
              <img src={image} alt={alt ?? title} loading="lazy" className="w-full" />
            </a>
            <p className="mt-2 text-[11px] text-muted">Cliquer l'image pour l'ouvrir en taille réelle.</p>
          </figure>}
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[12px] uppercase tracking-wider text-muted">Code utilisé</span>
              <button type="button" onClick={() => void copy()}
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px] text-dim hover:border-ember hover:text-ink">
                {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                {copied ? "Copié" : "Copier"}
              </button>
            </div>
            <pre className="max-h-[30rem] overflow-auto rounded-xl border border-line bg-night-deep p-4 font-mono text-[11.5px] leading-relaxed text-soft">
              <code>{code}</code>
            </pre>
            {provisional && (
              <p className="mt-2 text-[11px] text-muted">Version de présentation de la méthode ; le code exact du notebook remplacera ce bloc.</p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Pose la pastille « Colab » en haut à droite de n'importe quel graphique (le parent devient `relative`). */
export function ColabCorner({ children, ...bubble }: Omit<Props, "variant"> & { children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      <div className="absolute right-2 top-2 z-10"><ColabBubble {...bubble} variant="corner" /></div>
    </div>
  );
}
