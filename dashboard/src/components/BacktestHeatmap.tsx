import { BACKTEST_COLUMNS, BACKTEST_ROWS } from "../data/scenarios";
import { formatNumber } from "../lib/format";
import { ColabCorner } from "./ColabBubble";

const CAP = 40;

/** Scoreur : erreur de prévision (MAPE) de chaque méthode en temps calme, avant la guerre. Plus bas = meilleur. */
export function BacktestHeatmap() {
  const best = BACKTEST_COLUMNS.map((_, c) => Math.min(...BACKTEST_ROWS.map((r) => r.mape[c] as number)));
  return (
    <ColabCorner figure="backtest" title="Scoreur : erreur de prévision en temps calme"
          image="/colab/scoreur-backtest.png" alt="Capture Colab : carte de chaleur des erreurs MAPE, six méthodes par dix séries">
    <figure className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-serif text-xl">Peut-on faire confiance au « sans guerre » ?</p>
          <p className="text-[12.5px] text-dim">
            Avant de fabriquer un monde sans guerre, on teste chaque méthode en temps calme : combien se trompe-t-elle avant la guerre (2021) ?
          </p>
        </div>

      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] border-separate border-spacing-[3px] text-center text-[12px]">
          <caption className="sr-only">Erreur moyenne en pourcentage (MAPE) par méthode et par série ; la valeur en gras est la meilleure de la colonne</caption>
          <thead>
            <tr>
              <th className="w-44" />
              {BACKTEST_COLUMNS.map((c) => <th key={c} scope="col" className="px-1 pb-1 align-bottom text-[11px] font-normal leading-tight text-dim">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {BACKTEST_ROWS.map((r) => (
              <tr key={r.code}>
                <th scope="row" className="pr-2 text-left text-[12px] font-normal text-soft">
                  <span className="mr-1.5 font-mono text-[10px] text-ember">{r.code}</span>{r.label}
                </th>
                {r.mape.map((v, c) => {
                  const isBest = v === best[c];
                  return (
                    <td key={c} className="rounded-md py-2 font-mono tabular"
                      style={{ background: `rgb(244 162 89 / ${(Math.min(v, CAP) / CAP) * 0.78 + 0.04})`, color: v / CAP > 0.45 ? "#1a0f05" : "#ece8f4",
                        outline: isBest ? "1.5px solid #ffe2c4" : undefined, fontWeight: isBest ? 700 : 400 }}>
                      {formatNumber(v, 1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-3 text-[12px] leading-relaxed text-muted">
        MAPE en % (plus bas = meilleur), meilleure méthode de chaque colonne encadrée. Lecture : l'alimentation se prévoit à 1-10 % près,
        l'énergie (gaz, pétrole) à 15-70 % près, même en temps calme. Les écarts de 2022 sont donc à lire à cette aune : +500 % sur le gaz
        dépasse largement l'erreur normale, +4 % sur la viande, non.
      </figcaption>
    </figure>
    </ColabCorner>
  );
}
