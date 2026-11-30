"""Asymétrie « fusée et plume » : les prix montent-ils plus vite qu'ils ne redescendent ?

Les indices ne sont pas désaisonnalisés (soldes, saison touristique) : on travaille sur leur MOYENNE MOBILE
sur 12 mois, qui neutralise exactement un motif saisonnier annuel (au prix d'un décalage d'environ 6 mois).
Sur la fenêtre 2021-01 → 2024-12, pour chaque poste (et pour le TTF, traité de la même façon) :
- montée : de janvier 2021 au pic, en % par mois ;
- descente : du pic au point bas qui suit, en % par mois (0 si le pic est le dernier point : effet cliquet) ;
- part de la hausse effacée : (pic − point bas après le pic) / (pic − niveau de janvier 2021).

Usage : uv run python -m analysis.asymmetry
"""

import pandas as pd

from analysis._data import EURO_AREA, FOCUS, WINDOW_END, WINDOW_START, query

SMOOTHING_MONTHS = 12
SMOOTHING_START = "2020-02"  # 11 mois avant la fenêtre : la moyenne mobile est complète dès 2021-01
POSTES = ("CP0452", "CP0451", "NRG", "CP0722", "FOOD", "IGD_NNRG", "SERV", "CP00")
AREAS = (EURO_AREA, *FOCUS)


def months_between(a: str, b: str) -> int:
    return (int(b[:4]) - int(a[:4])) * 12 + int(b[5:7]) - int(a[5:7])


def rocket_feather(series: pd.Series) -> dict[str, object]:
    """series : niveaux indexés par période 'AAAA-MM', triés, sur la fenêtre."""
    s = series.dropna()
    start_period, start = s.index[0], float(s.iloc[0])
    peak_period = s.idxmax()
    peak = float(s.max())
    after = s.loc[peak_period:]
    trough_period = after.idxmin()
    trough = float(after.min())

    up_months = months_between(start_period, peak_period)
    down_months = months_between(peak_period, trough_period)
    rise = 100 * (peak / start - 1)
    fall = 100 * (trough / peak - 1)
    speed_up = rise / up_months if up_months else None
    speed_down = fall / down_months if down_months else 0.0
    erased = (peak - trough) / (peak - start) if peak > start else None
    return {
        "date_pic": peak_period,
        "hausse_pct": round(rise, 2),
        "mois_de_hausse": up_months,
        "vitesse_hausse_pct_mois": round(speed_up, 3) if speed_up is not None else None,
        "date_point_bas": trough_period,
        "baisse_pct": round(fall, 2),
        "mois_de_baisse": down_months,
        "vitesse_baisse_pct_mois": round(speed_down, 3),
        "part_hausse_effacee_pct": round(100 * erased, 1) if erased is not None else None,
        "cliquet": down_months == 0,
    }


def load_levels() -> pd.DataFrame:
    areas = ", ".join(f"'{a}'" for a in AREAS)
    postes = ", ".join(f"'{p}'" for p in POSTES)
    return query(f"""
        select code_pays, code_coicop, periode, indice from core.fct_indice_prix
        where code_pays in ({areas}) and code_coicop in ({postes})
          and periode between '{SMOOTHING_START}' and '{WINDOW_END}'
        order by periode
    """)


def smoothed(series: pd.Series) -> pd.Series:
    return series.rolling(SMOOTHING_MONTHS).mean().loc[WINDOW_START:WINDOW_END]


def run() -> dict[str, object]:
    levels = load_levels()
    rows = []
    for (area, poste), g in levels.groupby(["code_pays", "code_coicop"]):
        series = smoothed(g.set_index("periode")["indice"])
        rows.append({"zone": area, "code_coicop": poste, **rocket_feather(series)})
    ttf = query(f"""select periode, prix_ttf_eur_mwh from core.fct_prix_gaz_marche
                    where periode between '{SMOOTHING_START}' and '{WINDOW_END}' order by periode""")
    rows.append({"zone": "marche", "code_coicop": "TTF",
                 **rocket_feather(smoothed(ttf.set_index("periode")["prix_ttf_eur_mwh"]))})
    return {
        "question": "Les prix à la consommation redescendent-ils aussi vite que les prix de l'énergie ?",
        "methode": f"Moyenne mobile sur {SMOOTHING_MONTHS} mois des niveaux, fenêtre {WINDOW_START} → {WINDOW_END}",
        "series": rows,
    }


if __name__ == "__main__":
    for r in run()["series"]:
        if r["zone"] in (EURO_AREA, "marche"):
            print(f"{r['code_coicop']:9s} pic {r['date_pic']} +{r['hausse_pct']:6.1f}% "
                  f"effacée {r['part_hausse_effacee_pct']}% cliquet={r['cliquet']}")
