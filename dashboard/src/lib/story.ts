/**
 * Fil directeur du site : « le voyage d'une molécule de gaz ».
 * Chaque chapitre (section) correspond à un ÉTAT de la scène Three.js de fond ; le scroll fait passer d'un état
 * à l'autre. Un petit magasin, sans dépendance, partage l'état entre React (sections, rail) et la boucle WebGL,
 * qui le lit à chaque image sans provoquer de rendu React.
 */

export type SceneState = "sphere" | "stream" | "heat" | "bands" | "scatter" | "cool" | "clusters" | "grid";

export interface Chapter {
  id: string;
  index: string;
  label: string;
  state: SceneState;
  /** Présence du fond 0..1 : vif dans les respirations, discret derrière les graphiques denses. */
  intensity: number;
  /** Décalage horizontal de la forme (unités de scène) pour dégager la colonne de texte. */
  offsetX: number;
}

/** Ordre du récit : Problème → Démarche → Découvertes → Recommandations → Coulisses. */
export const CHAPTERS: Chapter[] = [
  { id: "intro", index: "00", label: "La question", state: "sphere", intensity: 1.0, offsetX: 1.05 },
  { id: "dependance", index: "01", label: "La dépendance", state: "stream", intensity: 0.55, offsetX: 0.4 },
  { id: "choc", index: "02", label: "Le choc", state: "heat", intensity: 0.75, offsetX: 0.4 },
  { id: "transmission", index: "03", label: "La transmission", state: "bands", intensity: 0.35, offsetX: 0 },
  { id: "contributions", index: "04", label: "Ce qui a fait l'inflation", state: "bands", intensity: 0.3, offsetX: 0 },
  { id: "scenarios", index: "05", label: "Et sans la guerre ?", state: "bands", intensity: 0.3, offsetX: 0 },
  { id: "nuage", index: "06", label: "Dépendance → inflation ?", state: "scatter", intensity: 0.32, offsetX: 0.55 },
  { id: "aides", index: "07", label: "Aides et pouvoir d'achat", state: "cool", intensity: 0.25, offsetX: 0.55 },
  { id: "profils", index: "08", label: "Profils de pays", state: "clusters", intensity: 0.55, offsetX: 0.75 },
  { id: "contexte", index: "09", label: "Le soutien à l'Ukraine", state: "cool", intensity: 0.25, offsetX: 0.55 },
  { id: "simulateur", index: "10", label: "Et votre panier ?", state: "sphere", intensity: 0.4, offsetX: 0.9 },
  { id: "decision", index: "11", label: "Décider avec les données", state: "sphere", intensity: 0.5, offsetX: 0.9 },
  { id: "preuves", index: "12", label: "Nos analyses, preuves", state: "grid", intensity: 0.3, offsetX: 0.3 },
  { id: "methode", index: "13", label: "Méthode et limites", state: "grid", intensity: 0.3, offsetX: 0.3 },
  { id: "coulisses", index: "14", label: "Sous le capot", state: "grid", intensity: 0.4, offsetX: 0.3 },
];

export interface StoryState {
  /** Chapitre actif (id de section). */
  chapter: string;
  /** Chaleur 0..1 : le TTF normalisé du mois affiché dans le scrollytelling du choc. */
  heat: number;
  /** Progression globale de la page, 0..1. */
  progress: number;
}

type Listener = (s: StoryState) => void;

let state: StoryState = { chapter: "intro", heat: 0, progress: 0 };
const listeners = new Set<Listener>();

export const story = {
  get: (): StoryState => state,
  /** Nouvel objet à chaque mise à jour (pas de mutation) ; les abonnés React ne sont notifiés qu'au changement. */
  set(patch: Partial<StoryState>): void {
    const next = { ...state, ...patch };
    const changed = (Object.keys(patch) as (keyof StoryState)[]).some((k) => next[k] !== state[k]);
    state = next;
    if (changed) listeners.forEach((l) => l(state));
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export const chapterById = (id: string): Chapter => CHAPTERS.find((c) => c.id === id) ?? (CHAPTERS[0] as Chapter);
