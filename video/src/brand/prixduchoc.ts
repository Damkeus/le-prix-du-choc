import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

/** DA « Le prix du choc » : mêmes tokens que dashboard/src/index.css (nuit profonde, accent braise). */
export const BR = {
  nightDeep: "#05050c",
  night: "#080810",
  nightGlow: "#16111f",
  surface: "#0f0f22",
  line: "#1f2240",
  ink: "#ece8f4",
  soft: "#c9c5d8",
  dim: "#9d99b6",
  muted: "#8583a3",
  ember: "#f4a259",
  emberBright: "#ffbf80",
  emberPale: "#ffe2c4",
  emberDeep: "#a8501a",
  energy: "#e96a04",
  gas: "#1976c5",
  gasGlow: "#4f9be6",
  electricity: "#a88724",
  neutral: "#6f717d",
} as const;

/** Adresse prévue du site : à confirmer au déploiement Vercel (phase 8), puis re-rendre la vidéo. */
export const SITE_URL = "le-prix-du-choc.vercel.app";

export const FONT = {
  sans: loadJakarta("normal", { weights: ["400", "500", "600"], subsets: ["latin", "latin-ext"] }).fontFamily,
  serif: loadPlayfair("normal", { weights: ["500"], subsets: ["latin", "latin-ext"] }).fontFamily,
  serifItalic: loadPlayfair("italic", { weights: ["500"], subsets: ["latin", "latin-ext"] }).fontFamily,
  mono: loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily,
} as const;
