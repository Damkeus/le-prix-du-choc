/**
 * Projection plane très simple (équirectangulaire corrigée par cos(latitude moyenne)) partagée par la scène
 * Three.js et les étiquettes HTML, pour qu'elles tombent au même endroit. Coordonnées en unités de scène.
 */
export interface MapPoint {
  lat: number;
  lon: number;
}

const LAT0 = 50;
const LON0 = 16;
const SCALE = 0.026;
const COS_LAT0 = Math.cos((LAT0 * Math.PI) / 180);

/** Demi-hauteur visible de la caméra orthographique et rapport largeur/hauteur fixe du cadre. */
export const HALF_HEIGHT = 0.48;
export const FRAME_ASPECT = 1.45;

/** Point de départ du flux : ouest de la Russie (convention graphique, pas une donnée). */
export const RUSSIA: MapPoint = { lat: 55.5, lon: 37.5 };

export function project(p: MapPoint): [number, number] {
  return [(p.lon - LON0) * COS_LAT0 * SCALE, (p.lat - LAT0) * SCALE];
}

/** Position en % du cadre (pour les étiquettes HTML), pour une caméra orthographique de demi-hauteur halfH. */
export function toPercent(p: MapPoint, aspect = FRAME_ASPECT, halfH = HALF_HEIGHT): { left: number; top: number } {
  const [x, y] = project(p);
  const halfW = halfH * aspect;
  return { left: ((x + halfW) / (2 * halfW)) * 100, top: ((halfH - y) / (2 * halfH)) * 100 };
}
