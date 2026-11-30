import { lazy, useMemo, useState } from "react";
import { simulateBasket } from "../lib/basket";
import { formatEur, formatMonth, formatNumber } from "../lib/format";
import { BASKET_ORDER, BASKET_STYLE, Gap } from "../lib/series";
import type { Basket, BasketKey, SimResult, SimulatorSection } from "../lib/types";
import { ChartSlot } from "./ChartKit";

const SimulatorChart = lazy(() => import("./SimulatorChart"));

const AVERAGE = "moyen";

interface State {
  country: string;
  profile: string;
  basket: Record<BasketKey, number>;
  salary: string;
  compare: string;
}

const roundBasket = (b: Basket): Record<BasketKey, number> =>
  Object.fromEntries(BASKET_ORDER.map((k) => [k, Math.round(b[k] ?? 0)])) as Record<BasketKey, number>;

/** Remet le total à 100 en ajustant le plus gros poste (les parts restent entières). */
function normalize(b: Record<BasketKey, number>): Record<BasketKey, number> {
  const total = BASKET_ORDER.reduce((s, k) => s + b[k], 0);
  if (total === 0) return b;
  const scaled = Object.fromEntries(BASKET_ORDER.map((k) => [k, Math.round((b[k] * 100) / total)])) as Record<BasketKey, number>;
  const diff = 100 - BASKET_ORDER.reduce((s, k) => s + scaled[k], 0);
  const biggest = BASKET_ORDER.reduce((a, k) => (scaled[k] > scaled[a] ? k : a), BASKET_ORDER[0] as BasketKey);
  return { ...scaled, [biggest]: scaled[biggest] + diff };
}

function Stat({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface2/60 p-4">
      <dt className="text-[12px] text-dim">{label}</dt>
      <dd className="mt-1 font-serif text-3xl text-ink tabular">{children}</dd>
      {note && <p className="mt-1 text-[11px] text-muted">{note}</p>}
    </div>
  );
}

/** « Mon inflation ressentie et mon pouvoir d'achat » : panier, pays, salaire → simulateBasket (parité Python). */
export function Simulator({ sim }: { sim: SimulatorSection }) {
  const countries = useMemo(
    () => Object.entries(sim.pays).map(([code, c]) => ({ code, nom: c.nom })).sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
    [sim],
  );
  const [state, setState] = useState<State>(() => ({
    country: "FR", profile: AVERAGE, basket: normalize(roundBasket(sim.pays.FR?.panier_moyen ?? {})), salary: "2000", compare: "DE",
  }));
  const total = BASKET_ORDER.reduce((s, k) => s + state.basket[k], 0);

  const outcome = useMemo((): { result: SimResult } | { error: string } => {
    try {
      const salary = Number(state.salary.replace(",", "."));
      return {
        result: simulateBasket(sim, {
          pays: state.country,
          panier: state.basket,
          ...(state.salary.trim() && salary > 0 ? { salaire_mensuel_eur: salary } : {}),
          ...(state.compare && state.compare !== state.country ? { pays_comparaison: state.compare } : {}),
        }),
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Simulation impossible" };
    }
  }, [sim, state]);

  const pickProfile = (key: string) => {
    const basket = key === AVERAGE ? sim.pays[state.country]?.panier_moyen : sim.profils_types.find((p) => p.key === key)?.panier;
    setState((s) => ({ ...s, profile: key, basket: normalize(roundBasket(basket ?? {})) }));
  };
  const profileNote = sim.profils_types.find((p) => p.key === state.profile)?.hypothese
    ?? "Pondérations HICP 2021 du pays, ramenées aux 6 postes du simulateur (données publiques).";

  return (
    <div className="card-ember p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <form className="grid content-start gap-5" onSubmit={(e) => e.preventDefault()} aria-label="Paramètres du simulateur">
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-[12px] text-dim">
              Votre pays
              <select value={state.country} onChange={(e) => setState((s) => ({ ...s, country: e.target.value }))} className="px-3 py-2 text-[14px]">
                {countries.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-[12px] text-dim">
              Comparer avec
              <select value={state.compare} onChange={(e) => setState((s) => ({ ...s, compare: e.target.value }))} className="px-3 py-2 text-[14px]">
                <option value="">Aucun pays</option>
                {countries.map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}
              </select>
            </label>
          </div>

          <fieldset>
            <legend className="text-[12px] text-dim">Point de départ</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[{ key: AVERAGE, nom: "Panier moyen du pays", label: "données" }, ...sim.profils_types].map((p) => (
                <button key={p.key} type="button" onClick={() => pickProfile(p.key)} aria-pressed={state.profile === p.key}
                  className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${state.profile === p.key ? "border-ember/70 bg-ember/15 text-ember-pale" : "border-line text-dim hover:text-soft"}`}>
                  {p.nom}{p.label === "simulé" && <span className="ml-1 text-[10px] text-muted">(simulé)</span>}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">{profileNote}</p>
          </fieldset>

          <fieldset className="grid gap-2.5">
            <legend className="mb-1 flex w-full items-center justify-between text-[12px] text-dim">
              <span>Votre budget, en % des dépenses</span>
              <span className={`font-mono tabular ${total === 100 ? "text-down" : "text-up"}`}>total {total} %</span>
            </legend>
            {BASKET_ORDER.map((k) => {
              const { Icon, color, label } = BASKET_STYLE[k];
              return (
                <label key={k} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-[13px] text-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="grid size-6 place-items-center rounded-md" style={{ background: `${color}26`, color }} aria-hidden><Icon size={14} /></span>
                    {label}
                  </span>
                  <input type="range" min={0} max={70} step={1} value={state.basket[k]}
                    onChange={(e) => setState((s) => ({ ...s, profile: "", basket: { ...s.basket, [k]: Number(e.target.value) } }))}
                    style={{ accentColor: color }} aria-label={`${label}, part du budget`} />
                  <span className="text-right font-mono tabular">{state.basket[k]} %</span>
                </label>
              );
            })}
            {total !== 100 && (
              <button type="button" onClick={() => setState((s) => ({ ...s, basket: normalize(s.basket) }))}
                className="justify-self-start rounded-full border border-ember/50 px-3 py-1 text-[12px] text-ember-bright hover:bg-ember/10">
                Ramener le total à 100 %
              </button>
            )}
          </fieldset>

          <label className="grid gap-1 text-[12px] text-dim">
            Salaire mensuel net en 2021 (facultatif, €)
            <input type="number" inputMode="numeric" min={1} step={50} value={state.salary}
              onChange={(e) => setState((s) => ({ ...s, salary: e.target.value }))} className="px-3 py-2 text-[14px]" />
          </label>
        </form>

        <div aria-live="polite" aria-atomic="true">
          {"error" in outcome ? (
            <p role="alert" className="rounded-xl border border-up/40 bg-up/10 p-4 text-[13px] text-up">{outcome.error}</p>
          ) : (
            <Results result={outcome.result} sim={sim} />
          )}
        </div>
      </div>
    </div>
  );
}

function Results({ result, sim }: { result: SimResult; sim: SimulatorSection }) {
  const name = (c: string) => sim.pays[c]?.nom ?? c;
  const power = result.pouvoir_achat;
  return (
    <div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Stat label="Votre pic d'inflation ressentie" note={formatMonth(result.pic.periode)}>
          {formatNumber(result.pic.inflation_ressentie_pct, 1)} %
        </Stat>
        <Stat label="Écart moyen avec l'inflation officielle" note="2021-2024, en points par mois">
          <Gap value={result.ecart_moyen_pp} unit="pt" />
        </Stat>
        <Stat label="Hausse de vos prix depuis janvier 2021" note="panier fixe, fin 2024">
          +{formatNumber(result.hausse_cumulee_pct, 1)} %
        </Stat>
        {power ? (
          <Stat label="Pouvoir d'achat fin 2024" note={`salaire ${formatEur(power.salaire_nominal_fin_eur)}, soit ${formatEur(power.salaire_reel_fin_eur_2021)} en euros de 2021`}>
            <Gap value={power.ecart_reel_fin_pct} unit="%" />
          </Stat>
        ) : (
          <Stat label="Pouvoir d'achat" note={result.pouvoir_achat_indisponible ?? "Saisissez un salaire pour le calculer."}>—</Stat>
        )}
      </dl>
      {result.comparaison && (
        <p className="mt-4 text-[13px] leading-relaxed text-soft">
          Le même panier en {name(result.comparaison.pays)} : pic à {formatNumber(result.comparaison.pic.inflation_ressentie_pct, 1)} %
          ({formatMonth(result.comparaison.pic.periode)}), hausse cumulée de {formatNumber(result.comparaison.hausse_cumulee_pct, 1)} %.
          Chez vous : <Gap value={result.comparaison.ecart_hausse_cumulee_pp} unit="pt" />.
        </p>
      )}
      <ChartSlot height={240}>
        <SimulatorChart result={result} />
      </ChartSlot>
    </div>
  );
}
