"""H4 : les aides publiques ont-elles réduit le pic d'inflation et protégé le salaire réel ?

Volet 1 : aides aux ménages (Bruegel, % du PIB 2022, montants PLANCHERS) → pic d'inflation énergie et totale.
Volet 2 : salaire réel (indice des salaires déflaté par le HICP, même trimestre de 2021 = 100) :
          creux, date du creux, niveau fin 2024, et lien avec les aides.
H4 est « soutenue » si les aides sont associées à un pic plus BAS (rho < 0, p < 5 %) ET que le salaire réel
a malgré tout baissé dans la majorité des pays.

Usage : uv run python -m analysis.aids
"""

import json

import pandas as pd

from analysis._data import FOCUS, WINDOW_END, associate, query, verdict

LAST_QUARTER = WINDOW_END[:5] + "10"  # 4e trimestre de la dernière année, rattaché à octobre


def load_aids() -> pd.DataFrame:
    return query("select * from marts.mart_aides_vs_inflation order by code_pays")


def load_real_wages() -> pd.DataFrame:
    return query("""
        select code_pays, periode, trimestre, indice_salaire_reel_2021, ecart_salaire_reel_2021_pct,
               salaire_nominal_eur_mois, salaire_reel_eur_mois_prix_2021
        from marts.mart_pouvoir_achat
        where periode >= '2021-01' and indice_salaire_reel_2021 is not null
        order by code_pays, periode
    """)


def wage_summary(wages: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for code, g in wages.groupby("code_pays"):
        trough = g.loc[g["ecart_salaire_reel_2021_pct"].idxmin()]
        last = g[g["periode"] == LAST_QUARTER]
        rows.append({
            "code_pays": code,
            "creux_salaire_reel_pct": round(float(trough["ecart_salaire_reel_2021_pct"]), 2),
            "trimestre_creux": trough["trimestre"],
            "salaire_reel_fin_2024_pct": round(float(last["ecart_salaire_reel_2021_pct"].iloc[0]), 2)
            if len(last) else None,
        })
    return pd.DataFrame(rows)


def run() -> dict[str, object]:
    aids = load_aids()
    wages = load_real_wages()
    summary = wage_summary(wages)
    df = aids.merge(summary, on="code_pays", how="left")

    x = "aides_menages_pct_pib"
    peak_energy = associate(df[x], df["pic_inflation_energie_pct"])
    peak_total = associate(df[x], df["pic_inflation_totale_pct"])
    wage_link = associate(df[x], df["creux_salaire_reel_pct"])
    # Seules les mesures sur les PRIX (boucliers, baisses de taxes) réduisent l'indice mesuré ; les transferts
    # de revenu (chèques) aident les ménages sans toucher l'IPC. On isole donc les aides « prix ».
    df = df.assign(aides_menages_prix_pct_pib=100 * df["aides_menages_prix_meur"] / df["pib_2022_meur"])
    price_peak = associate(df["aides_menages_prix_pct_pib"], df["pic_inflation_energie_pct"])
    fell = int((df["creux_salaire_reel_pct"] < 0).sum())
    covered = int(df["creux_salaire_reel_pct"].notna().sum())

    peak_status = verdict(peak_energy.spearman_rho, peak_energy.spearman_p, expected_sign=-1)
    wage_fell = fell > covered / 2
    status = "soutenue" if peak_status == "soutenue" and wage_fell else (
        "partielle" if wage_fell or peak_status == "soutenue" else "non soutenue")

    cols = ["code_pays", "nom", "pays_focus", "aides_menages_meur", "aides_totales_meur", "aides_menages_prix_meur",
            "aides_menages_revenu_meur", "nb_mesures", "aides_menages_pct_pib", "aides_menages_prix_pct_pib", "aides_totales_pct_pib",
            "pic_inflation_totale_pct", "pic_inflation_energie_pct", "inflation_cumulee_2021_2024_pct",
            "creux_salaire_reel_pct", "trimestre_creux", "salaire_reel_fin_2024_pct"]
    table = df[cols].copy()
    num = table.select_dtypes("number").columns
    table[num] = table[num].round(2)
    focus_wages = wages[wages["code_pays"].isin(FOCUS)].copy()
    focus_wages[["indice_salaire_reel_2021", "ecart_salaire_reel_2021_pct"]] = focus_wages[
        ["indice_salaire_reel_2021", "ecart_salaire_reel_2021_pct"]].round(2)
    return {
        "hypothese": "Les aides (en % du PIB) réduisent le pic d'inflation, mais n'empêchent pas une baisse "
                     "du salaire réel.",
        "avertissement": "Montants Bruegel arrêtés en janvier 2023 : ce sont des planchers.",
        "aides_vs_pic_energie": peak_energy.as_dict(),
        "aides_vs_pic_total": peak_total.as_dict(),
        "aides_vs_creux_salaire_reel": wage_link.as_dict(),
        "aides_prix_vs_pic_energie": price_peak.as_dict(),
        "pays_avec_baisse_salaire_reel": fell,
        "pays_couverts_salaire": covered,
        "statut_volet_pic": peak_status,
        "statut": status,
        "pays": json.loads(table.to_json(orient="records")),
        "salaire_reel_trimestriel_focus": json.loads(
            focus_wages[["code_pays", "periode", "trimestre", "indice_salaire_reel_2021",
                         "ecart_salaire_reel_2021_pct"]].to_json(orient="records")),
    }


if __name__ == "__main__":
    res = run()
    print(res["statut"], res["statut_volet_pic"], res["aides_vs_pic_energie"], res["aides_vs_pic_total"])
    print("aides prix :", res["aides_prix_vs_pic_energie"])
    print("salaire réel en baisse :", res["pays_avec_baisse_salaire_reel"], "/", res["pays_couverts_salaire"],
          res["aides_vs_creux_salaire_reel"])
