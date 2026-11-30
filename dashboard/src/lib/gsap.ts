/**
 * GSAP + ScrollTrigger chargés à la demande (≈ 45 kB gz hors du JS initial).
 * Une seule promesse partagée : le premier composant qui anime déclenche le chargement.
 */
type GsapModules = { gsap: typeof import("gsap").gsap; ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger };

let pending: Promise<GsapModules> | null = null;

export function loadGsap(): Promise<GsapModules> {
  pending ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, st]) => {
    g.gsap.registerPlugin(st.ScrollTrigger);
    return { gsap: g.gsap, ScrollTrigger: st.ScrollTrigger };
  });
  return pending;
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
