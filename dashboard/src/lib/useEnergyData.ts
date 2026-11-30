import { useEffect, useState } from "react";
import type { EnergyPrices } from "./types";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: EnergyPrices };

const SCHEMA_VERSION = 1;

/** Garde-fou minimal sur le contrat : version et sections indispensables au rendu. */
function isEnergyPrices(value: unknown): value is EnergyPrices {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const meta = v.meta as Record<string, unknown> | undefined;
  return (
    meta?.schema_version === SCHEMA_VERSION &&
    Array.isArray(v.marche_energie) &&
    typeof v.simulateur === "object" &&
    typeof v.dependance === "object"
  );
}

export function useEnergyData(): State {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/energy_prices.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<unknown>;
      })
      .then((json) => {
        if (!isEnergyPrices(json)) throw new Error("format de données inattendu (version du contrat ?)");
        setState({ status: "ready", data: json });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: err instanceof Error ? err.message : "erreur inconnue" });
      });
    return () => controller.abort();
  }, []);
  return state;
}
