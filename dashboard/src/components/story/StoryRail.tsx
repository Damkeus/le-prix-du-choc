import { CHAPTERS, chapterById } from "../../lib/story";
import { useStory } from "../../lib/useStory";

/**
 * Le fil directeur visible : un trait vertical qui se remplit au fil du scroll, un nœud par chapitre qui
 * s'allume quand on l'atteint, et le nom du chapitre courant. Sur mobile : une barre de progression en haut.
 * Transformations uniquement (scaleY / scaleX) : pas de reflow pendant le scroll.
 */
export function StoryRail() {
  const { chapter, progress } = useStory();
  const current = chapterById(chapter);
  const currentIdx = CHAPTERS.findIndex((c) => c.id === chapter);
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 h-[3px] bg-line/60 lg:hidden" aria-hidden>
        <div className="h-full origin-left bg-gradient-to-r from-ember-deep via-ember to-ember-pale" style={{ transform: `scaleX(${progress})` }} />
      </div>

      <nav aria-label="Chapitres du récit" className="fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 xl:block">
        <div className="relative flex flex-col gap-[18px] py-2">
          <div className="absolute left-[5px] top-0 h-full w-px bg-line" aria-hidden />
          <div className="absolute left-[5px] top-0 h-full w-px origin-top bg-gradient-to-b from-ember-pale via-ember to-ember-deep shadow-[0_0_12px_rgb(244_162_89/0.7)]"
            style={{ transform: `scaleY(${progress})` }} aria-hidden />
          {CHAPTERS.map((c, i) => {
            const reached = i <= currentIdx;
            const active = c.id === chapter;
            return (
              <a key={c.id} href={`#${c.id}`} className="group relative flex items-center gap-3" aria-current={active ? "step" : undefined}>
                <span className={`relative z-10 size-[11px] rounded-full border transition-all duration-500 ${
                  active ? "scale-125 border-ember-pale bg-ember shadow-[0_0_16px_4px_rgb(244_162_89/0.6)]"
                    : reached ? "border-ember/70 bg-ember/60" : "border-line bg-night-deep"}`} />
                <span className={`whitespace-nowrap font-mono text-[10px] tracking-wider transition-all duration-300 ${
                  active ? "text-ember-bright opacity-100" : "text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
                  {c.index} · {c.label}
                </span>
              </a>
            );
          })}
        </div>
      </nav>

      <p className="sr-only" aria-live="polite">Chapitre {current.index} : {current.label}</p>
    </>
  );
}
