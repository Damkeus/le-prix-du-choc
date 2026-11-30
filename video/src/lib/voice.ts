/**
 * Voix off (ElevenLabs, voix « Kevan - Narrateur Cinématique », prise A) et son minutage mot à mot
 * (transcription ElevenLabs Scribe, public/voix/prise-a.words.json). Les scènes se calent sur ces repères.
 */
import words from "../../public/voix/prise-a.words.json";

export const FPS = 30;
export const VOICE_FILE = "voix/prise-a.mp3";

interface Word {
  text: string;
  start: number;
  end: number;
}

/** Mots prononcés (les balises de direction « [slow, grave] », « [pause] » ne sont pas dites). */
export const WORDS: Word[] = (words as { words: Word[] }).words.filter((w) => !/^\[|\]$/.test(w.text));

/** Début (s) du premier mot qui commence par `text`, à partir de l'instant `after`. */
export function cue(text: string, after = 0): number {
  const w = WORDS.find((x) => x.start >= after && x.text.toLowerCase().startsWith(text.toLowerCase()));
  if (!w) throw new Error(`Repère introuvable dans la voix off : « ${text} » après ${after} s`);
  return w.start;
}

/** Fin (s) du dernier mot de la voix off. */
export const VOICE_END = WORDS[WORDS.length - 1]?.end ?? 0;

/** Bornes des scènes (s), posées sur la respiration entre deux phrases. */
export const TIMELINE = {
  question: { start: 0, end: cue("En", 11) },
  dependance: { start: cue("En", 11), end: cue("Entre-temps") },
  choc: { start: cue("Entre-temps"), end: cue("Puis") },
  inflation: { start: cue("Puis"), end: cue("Même") },
  factures: { start: cue("Même"), end: cue("Derrière") },
  pipeline: { start: cue("Derrière"), end: cue("Le", 47) - 0.6 },
  final: { start: cue("Le", 47) - 0.6, end: VOICE_END + 3 },
} as const;

export const DURATION_FRAMES = Math.ceil(TIMELINE.final.end * FPS);

/** Convertit un instant absolu (s) en image relative au début d'une scène. */
export const frameIn = (sceneStart: number) => (seconds: number): number => Math.round((seconds - sceneStart) * FPS);

/** Phrases (pour les sous-titres) : mots regroupés jusqu'à une ponctuation forte. */
export const SENTENCES: { text: string; start: number; end: number }[] = (() => {
  const out: { text: string; start: number; end: number }[] = [];
  let buf: Word[] = [];
  for (const w of WORDS) {
    buf.push(w);
    if (/[.?!:]$|\.\.\.$/.test(w.text) || w.text === "?") {
      out.push({ text: buf.map((b) => b.text).join(" ").replace(" ?", " ?").replace(" :", " :"), start: buf[0]!.start, end: w.end });
      buf = [];
    }
  }
  if (buf.length) out.push({ text: buf.map((b) => b.text).join(" "), start: buf[0]!.start, end: buf[buf.length - 1]!.end });
  return out;
})();
