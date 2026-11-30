import { Easing, interpolate, spring } from "remotion";

type Ease = (t: number) => number;

/** Courbes partagées par toutes les scènes. */
export const EASE = {
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  inExpo: Easing.bezier(0.7, 0, 0.84, 0),
  inOutExpo: Easing.bezier(0.87, 0, 0.13, 1),
  outCubic: Easing.bezier(0.33, 1, 0.68, 1),
  inOutCubic: Easing.bezier(0.65, 0, 0.35, 1),
  outQuart: Easing.bezier(0.25, 1, 0.5, 1),
  outBack: Easing.bezier(0.34, 1.56, 0.64, 1),
} satisfies Record<string, Ease>;

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Progression 0→1 (easée) de la frame `f` sur [from, to]. */
export const span = (f: number, from: number, to: number, ease: Ease = EASE.outExpo): number =>
  interpolate(f, [from, to], [0, 1], { ...CLAMP, easing: ease });

/** Pop à ressort (0 → dépassement → 1) démarrant à la frame `at`. */
export const pop = (
  f: number,
  at: number,
  fps: number,
  cfg: { damping?: number; stiffness?: number; mass?: number } = {}
): number => spring({ frame: f - at, fps, config: { damping: 14, stiffness: 180, mass: 0.8, ...cfg } });

/** 1 dans [from, to], 0 hors, avec fondus de `fade` frames aux bords. */
export const windowed = (f: number, from: number, to: number, fade = 8): number =>
  Math.min(span(f, from - fade, from, EASE.outCubic), 1 - span(f, to, to + fade, EASE.outCubic));

/** Entrée standard : opacité + translation verticale. */
export const rise = (f: number, at: number, dist = 28, dur = 22): { opacity: number; transform: string } => {
  const t = span(f, at, at + dur);
  return { opacity: t, transform: `translateY(${(1 - t) * dist}px)` };
};

/** Décalage d'entrée pour le i-ème élément d'une liste. */
export const stagger = (i: number, start: number, step = 4): number => start + i * step;

export const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Pseudo-aléatoire stable dans [0, 1) — jamais Math.random() dans un rendu. */
export const hash = (seed: number | string): number => {
  let h = 2166136261;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};
