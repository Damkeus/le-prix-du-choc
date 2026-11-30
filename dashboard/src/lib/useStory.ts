import { useEffect, useSyncExternalStore } from "react";
import { CHAPTERS, story, type StoryState } from "./story";

/** Lecture React du magasin du fil directeur. */
export function useStory(): StoryState {
  return useSyncExternalStore(story.subscribe, story.get, story.get);
}

/**
 * Observe les sections du récit (attribut data-chapter) : la section qui traverse le milieu de l'écran devient
 * le chapitre actif. Met aussi à jour la progression globale (sans écouteur de scroll lourd : rAF + passive).
 */
export function useChapterTracking(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)).filter((el): el is HTMLElement => el !== null);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) story.set({ chapter: e.target.id });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.forEach((s) => io.observe(s));

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        story.set({ progress: max > 0 ? window.scrollY / max : 0 });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ready]);
}
