import { ArrowDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { formatMonth, formatNumber } from "../lib/format";
import { loadGsap, prefersReducedMotion } from "../lib/gsap";
import type { KeyMessages } from "../lib/types";
import { SplitWords } from "./SplitWords";

interface Props {
  figures: KeyMessages["chiffres_cles"];
}

/** Bouton « aimanté » : il suit légèrement le pointeur (souris uniquement, transform seulement). */
const magnetic = {
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
  },
  onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.transform = "";
  },
};

/** Titre révélé mot à mot, mot de braise qui rougeoie, compteurs du choc animés (GSAP). */
export function Hero({ figures }: Props) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (prefersReducedMotion()) {
      root.classList.add("hero-ready");
      return;
    }
    let cancelled = false;
    let revert = () => undefined as void;
    const reveal = () => root.classList.add("hero-ready");
    loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      const ctx = gsap.context(() => {
        const heroRevealTl = gsap.timeline({ defaults: { ease: "power4.out" } });
        heroRevealTl
          .fromTo(
            ".hero-title .split-word",
            { y: 0, yPercent: 120, filter: "blur(8px)" }, // y: 0 annule le translateY CSS anti-flash, lu en px par GSAP
            { y: 0, yPercent: 0, filter: "blur(0px)", duration: 1.3, stagger: 0.05 },
          )
          .fromTo(".hero-fade", { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, "-=0.9");

        // Les compteurs partent de la valeur de référence 2019-2020 : on voit le choc se produire
        for (const el of gsap.utils.toArray<HTMLElement>("[data-count-to]")) {
          const to = Number(el.dataset.countTo);
          const from = Number(el.dataset.countFrom ?? 0);
          const digits = Number(el.dataset.digits ?? 0);
          const counter = { v: from };
          heroRevealTl.to(
            counter,
            { v: to, duration: 2.2, ease: "power2.out", onUpdate: () => { el.textContent = formatNumber(counter.v, digits); } },
            0.6,
          );
        }

        gsap.to(".ember-glow", { backgroundPosition: "200% 0", duration: 6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      }, rootRef);
      reveal();
      revert = () => ctx.revert();
    }, reveal); // si GSAP ne charge pas, on affiche tout sans animation
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={rootRef} id="intro" aria-labelledby="hero-title" className="relative flex min-h-[calc(100svh-5rem)] flex-col justify-center pb-16 pt-6">
      <p className="hero-fade font-mono text-[11px] uppercase tracking-[0.32em] text-ember">
        24 février 2022 → décembre 2024 · UE-27
      </p>
      <h1 id="hero-title" className="hero-title mt-5 max-w-4xl font-serif text-[2.6rem] leading-[1.05] sm:text-7xl">
        <SplitWords text="La dépendance au gaz russe a-t-elle fait" />
        <SplitWords text={"nos prix\u00a0?"} className="ember-glow italic" />
      </h1>
      <p className="hero-fade mt-6 max-w-2xl text-lg leading-relaxed text-dim">
        Même choc pour toute l'Europe, factures très différentes. On suit la chaîne de 2021 à 2024 : dépendance,
        choc de marché, prix en rayon, aides publiques, pouvoir d'achat.
      </p>

      <dl className="hero-fade mt-10 grid gap-4 sm:grid-cols-3">
        <div className="card-ember p-5">
          <dt className="text-[13px] text-dim">Pic du gaz européen (TTF)</dt>
          <dd className="mt-2 font-serif text-5xl text-ember-bright tabular">
            <span data-count-to={figures.pic_ttf_eur_mwh} data-count-from={figures.ttf_reference_eur_mwh}>
              {formatNumber(figures.pic_ttf_eur_mwh, 0)}
            </span>
            <span className="ml-1 font-sans text-base text-dim">€/MWh</span>
          </dd>
          <p className="mt-1 text-[12px] text-muted">{formatMonth(figures.pic_ttf_periode)}</p>
        </div>
        <div className="card p-5">
          <dt className="text-[13px] text-dim">Par rapport à 2019-2020</dt>
          <dd className="mt-2 font-serif text-5xl tabular">
            ×<span data-count-to={figures.multiplicateur_ttf} data-count-from={1} data-digits={1}>
              {formatNumber(figures.multiplicateur_ttf, 1)}
            </span>
          </dd>
          <p className="mt-1 text-[12px] text-muted">moyenne de référence : {formatNumber(figures.ttf_reference_eur_mwh, 1)} €/MWh</p>
        </div>
        <div className="card p-5">
          <dt className="text-[13px] text-dim">Pic d'inflation, zone euro</dt>
          <dd className="mt-2 font-serif text-5xl tabular">
            <span data-count-to={figures.pic_inflation_zone_euro_pct} data-count-from={0} data-digits={1}>
              {formatNumber(figures.pic_inflation_zone_euro_pct, 1)}
            </span>
            <span className="ml-1 font-sans text-base text-dim">%</span>
          </dd>
          <p className="mt-1 text-[12px] text-muted">{formatMonth(figures.pic_inflation_zone_euro_periode)}, sur un an</p>
        </div>
      </dl>

      <div className="hero-fade mt-12 flex items-center gap-6">
        <a href="#dependance" {...magnetic} className="group relative inline-flex items-center gap-3 rounded-full border border-ember/60 bg-ember/10 px-6 py-3 text-[15px] text-ember-pale transition-colors hover:bg-ember/20">
          Entrer dans le récit
          <ArrowDown size={16} className="transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
        </a>
        <span className="hidden items-center gap-3 font-mono text-[11px] uppercase tracking-[0.25em] text-muted sm:flex" aria-hidden>
          <span className="scroll-cue relative h-10 w-px overflow-hidden bg-line"><span className="absolute inset-x-0 top-0 h-3 bg-ember" /></span>
          11 chapitres
        </span>
      </div>
    </section>
  );
}
