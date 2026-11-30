import { type ReactNode, useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "../lib/gsap";
import { SplitWords } from "./SplitWords";

interface Props {
  id: string;
  index: string;
  kicker?: string;
  title: string;
  lead: ReactNode;
  children: ReactNode;
}

/**
 * Section éditoriale du fil directeur : grand numéro en filigrane (parallaxe), titre révélé mot à mot,
 * contenu dévoilé par un rideau (clip-path), en-tête collant à gauche. Animations GSAP ScrollTrigger,
 * uniquement sur transform / opacity / clip-path.
 */
export function Section({ id, index, kicker, title, lead, children }: Props) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    let cancelled = false;
    let revert = () => undefined as void;
    void loadGsap().then(({ gsap }) => {
      const root = rootRef.current;
      if (cancelled || !root) return;
      const ctx = gsap.context(() => {
        const sectionRevealTl = gsap.timeline({
          scrollTrigger: { trigger: root, start: "top 75%", once: true },
          defaults: { ease: "power3.out" },
        });
        sectionRevealTl
          .from(".section-rule", { scaleX: 0, transformOrigin: "left center", duration: 1.2 })
          .from(".section-index", { y: 20, opacity: 0, duration: 0.7 }, "-=0.9")
          .fromTo(".section-title .split-word", { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.05 }, "-=0.6")
          .from(".section-lead", { y: 18, opacity: 0, duration: 0.8 }, "-=0.6")
          .fromTo(".section-body", { clipPath: "inset(0 0 100% 0)", y: 40 }, { clipPath: "inset(0 0 0% 0)", y: 0, duration: 1.3, ease: "expo.out" }, "-=0.7");

        gsap.fromTo(".chapter-ghost", { yPercent: 25 }, {
          yPercent: -35, ease: "none",
          scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true },
        });
      }, root);
      revert = () => ctx.revert();
    });
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={rootRef} id={id} aria-labelledby={`${id}-title`} className="relative scroll-mt-6 py-20 sm:py-28">
      <span className="chapter-ghost pointer-events-none absolute -top-6 right-0 -z-10 hidden select-none sm:block" aria-hidden>{index}</span>
      <div className="section-rule absolute inset-x-0 top-0 h-px bg-gradient-to-r from-ember/60 via-line to-transparent" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.34fr)_minmax(0,1fr)] lg:gap-12">
        <header className="lg:sticky lg:top-12 lg:self-start">
          <p className="section-index font-mono text-xs text-ember">
            {index}
            {kicker && <span className="ml-2 text-muted">· {kicker}</span>}
          </p>
          <h2 id={`${id}-title`} className="section-title mt-2 font-serif text-3xl leading-tight sm:text-[2.6rem]">
            <SplitWords text={title} />
          </h2>
          <div className="section-lead mt-4 text-[15px] leading-relaxed text-dim">{lead}</div>
        </header>
        <div className="section-body min-w-0">{children}</div>
      </div>
    </section>
  );
}
