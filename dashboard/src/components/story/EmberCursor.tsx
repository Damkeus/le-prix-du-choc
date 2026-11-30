import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/gsap";

/**
 * Halo de braise qui suit le pointeur (souris uniquement, jamais au tactile ni en mouvement réduit).
 * Grossit au survol d'un élément interactif. Le curseur natif reste visible : c'est un ornement, pas un remplaçant.
 */
export function EmberCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || prefersReducedMotion()) return;
    const dot = dotRef.current;
    const halo = haloRef.current;
    if (!dot || !halo) return;
    dot.style.opacity = "1";
    halo.style.opacity = "1";
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let hx = x;
    let hy = y;
    let scale = 1;
    let target = 1;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const el = e.target as HTMLElement | null;
      target = el?.closest("a, button, select, input, [role='radio']") ? 2.4 : 1;
    };
    const loop = () => {
      hx += (x - hx) * 0.14;
      hy += (y - hy) * 0.14;
      scale += (target - scale) * 0.15;
      dot.style.transform = `translate3d(${x - 3}px, ${y - 3}px, 0)`;
      halo.style.transform = `translate3d(${hx - 20}px, ${hy - 20}px, 0) scale(${scale})`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50">
      <div ref={haloRef} className="absolute left-0 top-0 size-10 rounded-full border border-ember/50 opacity-0 mix-blend-screen" style={{ boxShadow: "0 0 24px rgb(244 162 89 / 0.35)" }} />
      <div ref={dotRef} className="absolute left-0 top-0 size-1.5 rounded-full bg-ember-pale opacity-0" />
    </div>
  );
}
