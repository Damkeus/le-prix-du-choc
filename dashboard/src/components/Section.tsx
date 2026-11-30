import { type ReactNode, useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "../lib/gsap";

interface Props {
  id: string;
  index: string;
  kicker?: string;
  title: string;
  lead: ReactNode;
  children: ReactNode;
}

/** Section éditoriale : en-tête collant à gauche, contenu à droite, révélée au scroll (GSAP ScrollTrigger). */
export function Section({ id, index, kicker, title, lead, children }: Props) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    let cancelled = false;
    let revert = () => undefined as void;
    void loadGsap().then(({ gsap }) => {
      if (cancelled || !rootRef.current) return;
      const ctx = gsap.context(() => {
      const sectionRevealTl = gsap.timeline({
        scrollTrigger: { trigger: rootRef.current, start: "top 78%", once: true },
        defaults: { ease: "power3.out" },
      });
      sectionRevealTl
        .from(".section-rule", { scaleX: 0, transformOrigin: "left center", duration: 1.1 })
        .from(".section-head > *", { y: 26, opacity: 0, duration: 0.9, stagger: 0.08 }, "-=0.8")
        .from(".section-body", { y: 30, opacity: 0, duration: 1 }, "-=0.6");
      }, rootRef);
      revert = () => ctx.revert();
    });
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={rootRef} id={id} aria-labelledby={`${id}-title`} className="relative scroll-mt-6 py-14">
      <div className="section-rule absolute inset-x-0 top-0 h-px bg-gradient-to-r from-ember/50 via-line to-transparent" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.34fr)_minmax(0,1fr)] lg:gap-12">
        <header className="section-head lg:sticky lg:top-10 lg:self-start">
          <p className="font-mono text-xs text-ember">
            {index}
            {kicker && <span className="ml-2 text-muted">· {kicker}</span>}
          </p>
          <h2 id={`${id}-title`} className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">
            {title}
          </h2>
          <div className="mt-4 text-[15px] leading-relaxed text-dim">{lead}</div>
        </header>
        <div className="section-body min-w-0">{children}</div>
      </div>
    </section>
  );
}
