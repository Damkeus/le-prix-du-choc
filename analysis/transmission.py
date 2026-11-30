"""H3 : transmission du prix du gaz (TTF) aux postes de l'indice des prix, avec quel délai ?

Corrélation décalée corr(TTF(t), poste(t + k)) pour k = 0 … 12 mois, sur des GLISSEMENTS ANNUELS en log
(log P(t) − log P(t−12)), réponse du poste observée sur la fenêtre 2021-01 → 2024-12.
k* = décalage qui maximise la corrélation. Robustesse : mêmes calculs sur les variations mensuelles en log.
Garde-fou : test ADF de stationnarité de chaque série (les glissements annuels sont très persistants sur
une fenêtre courte : la corrélation reste descriptive, pas un effet causal).

Usage : uv run python -m analysis.transmission
"""

import warnings

import numpy as np
import pandas as pd
from statsmodels.tsa.stattools import adfuller

from analysis._data import EURO_AREA, FOCUS, WINDOW_END, WINDOW_START, query

MAX_LAG = 12
POSTES = ("CP0452", "CP0451", "NRG", "CP0722", "FOOD", "IGD_NNRG", "SERV", "CP00")
AREAS = (EURO_AREA, *FOCUS)
ADF_ALPHA = 0.05


def load_ttf() -> pd.Series:
    df = query("select periode, prix_ttf_eur_mwh from core.fct_prix_gaz_marche order by periode")
    return df.set_index("periode")["prix_ttf_eur_mwh"]


def load_indices(area: str) -> pd.DataFrame:
    postes = ", ".join(f"'{p}'" for p in POSTES)
    df = query(f"""
        select periode, code_coicop, indice from core.fct_indice_prix
        where code_pays = '{area}' and code_coicop in ({postes})
    """)
    return df.pivot(index="periode", columns="code_coicop", values="indice").sort_index()


def yoy_log(s: pd.Series) -> pd.Series:
    return np.log(s).diff(12)


def mom_log(s: pd.Series) -> pd.Series:
    return np.log(s).diff(1)


def lagged_correlations(driver: pd.Series, response: pd.Series) -> list[float | None]:
    """corr(driver(t), response(t + k)), la réponse restant dans la fenêtre d'analyse."""
    out: list[float | None] = []
    resp = response.loc[WINDOW_START:WINDOW_END]
    for k in range(MAX_LAG + 1):
        shifted = driver.shift(k).reindex(resp.index)  # driver(t − k) aligné sur response(t)
        pair = pd.concat([shifted, resp], axis=1).dropna()
        out.append(round(float(pair.corr().iloc[0, 1]), 3) if len(pair) > 10 else None)
    return out


def best_lag(corrs: list[float | None]) -> tuple[int | None, float | None]:
    valid = [(k, c) for k, c in enumerate(corrs) if c is not None]
    if not valid:
        return None, None
    return max(valid, key=lambda kc: kc[1])


def adf_pvalue(s: pd.Series) -> float:
    clean = s.dropna()
    with warnings.catch_warnings():  # p-value hors table de MacKinnon : bornée, sans conséquence ici
        warnings.simplefilter("ignore")
        return round(float(adfuller(clean, autolag="AIC")[1]), 4)


def transmission_for(area: str, ttf: pd.Series) -> list[dict[str, object]]:
    idx = load_indices(area)
    driver_yoy, driver_mom = yoy_log(ttf), mom_log(ttf)
    rows = []
    for poste in POSTES:
        if poste not in idx:
            continue
        yoy = lagged_correlations(driver_yoy, yoy_log(idx[poste]))
        mom = lagged_correlations(driver_mom, mom_log(idx[poste]))
        k_star, c_star = best_lag(yoy)
        k_mom, c_mom = best_lag(mom)
        rows.append({
            "zone": area, "code_coicop": poste, "correlations": yoy, "k_star": k_star, "corr_k_star": c_star,
            "k_star_au_bord": k_star == MAX_LAG,  # le maximum est peut-être au-delà de 12 mois
            "robustesse_mensuelle": {"correlations": mom, "k_star": k_mom, "corr_k_star": c_mom},
            "adf_p_poste": adf_pvalue(yoy_log(idx[poste]).loc["2019-01":WINDOW_END]),
        })
    return rows


def run() -> dict[str, object]:
    ttf = load_ttf()
    rows = [r for area in AREAS for r in transmission_for(area, ttf)]
    ea = {r["code_coicop"]: r["k_star"] for r in rows if r["zone"] == EURO_AREA}
    # Deux volets : (1) énergie en 0-3 mois ; (2) alimentation et services nettement plus tard que l'énergie
    energy_fast = all(ea.get(p) is not None and ea[p] <= 3 for p in ("CP0452", "NRG"))
    later = [p for p in ("FOOD", "SERV") if ea.get(p) is not None and ea[p] > (ea.get("NRG") or 0)]
    if energy_fast and len(later) == 2:
        status = "soutenue"
    elif energy_fast or len(later) == 2:
        status = "partielle"
    else:
        status = "non soutenue"
    ttf_adf = adf_pvalue(yoy_log(ttf).loc["2019-01":WINDOW_END])
    return {
        "hypothese": "Le TTF se transmet aux postes énergie en 0-3 mois, puis à l'alimentation et aux services "
                     "avec plusieurs mois de retard.",
        "methode": "corr(glissement annuel log TTF(t), glissement annuel log poste(t+k)), k = 0..12, "
                   f"réponse sur {WINDOW_START} → {WINDOW_END}",
        "max_lag": MAX_LAG,
        "adf_p_ttf": ttf_adf,
        "stationnaire_au_seuil": ADF_ALPHA,
        "series": rows,
        "k_star_zone_euro": ea,
        "statut": status,
    }


if __name__ == "__main__":
    res = run()
    print(res["statut"], "ADF TTF p =", res["adf_p_ttf"])
    for r in res["series"]:
        if r["zone"] == EURO_AREA:
            print(r["code_coicop"], r["k_star"], r["corr_k_star"], "| mensuel", r["robustesse_mensuelle"]["k_star"],
                  r["robustesse_mensuelle"]["corr_k_star"], "| ADF", r["adf_p_poste"])
