import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { simulateBasket } from "./basket";
import { pyRound } from "./pyround";
import type { EnergyPrices } from "./types";

const data = JSON.parse(
  readFileSync(new URL("../../public/data/energy_prices.json", import.meta.url), "utf-8"),
) as EnergyPrices;

describe("parité avec le simulateur Python (reference_cases)", () => {
  it.each(data.reference_cases.map((c, i) => ({ ...c, id: `${i + 1} · ${c.payload.pays}` })))(
    "cas $id : sortie identique",
    ({ payload, attendu }) => {
      expect(simulateBasket(data.simulateur, payload)).toEqual(attendu);
    },
  );
});

describe("validation (messages en français, comme ValueError côté Python)", () => {
  const sim = data.simulateur;
  it.each([
    [{ pays: "XX", panier: { alimentation: 100 } }, "Pays inconnu"],
    [{ pays: "FR" }, "Fournir un panier"],
    [{ pays: "FR", profil: "astronaute" }, "Profil type inconnu"],
    [{ pays: "FR", panier: { alimentation: 120, gaz: -20 } }, "négative"],
    [{ pays: "FR", panier: { alimentation: 50 } }, "totaliser 100"],
    [{ pays: "FR", panier: { loisirs: 100 } }, "Poste de panier inconnu"],
    [{ pays: "FR", panier: { alimentation: 100 }, salaire_mensuel_eur: 0 }, "strictement positif"],
    [{ pays: "FR", panier: { alimentation: 100 }, pays_comparaison: "US" }, "pays_comparaison"],
  ])("%j → %s", (payload, message) => {
    expect(() => simulateBasket(sim, payload as never)).toThrow(message);
  });
});

describe("pyRound reproduit round() de Python", () => {
  it.each([
    [2.675, 2, 2.67], // 2.675 vaut en réalité 2.67499999… : Python donne 2.67
    [0.125, 2, 0.12], // vrai demi : au pair
    [0.375, 2, 0.38],
    [-0.125, 2, -0.12],
    [1.005, 2, 1.0],
    [12.345678, 2, 12.35],
    [2.5, 0, 2],
    [3.5, 0, 4],
  ])("round(%d, %d) = %d", (x, d, expected) => {
    expect(pyRound(x, d)).toBe(expected);
  });
});
