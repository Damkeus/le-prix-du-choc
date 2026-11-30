"""H1 et H2 : la dépendance énergétique de 2021 explique-t-elle l'ampleur du choc d'inflation ?

H1 : part du gaz russe dans les importations 2021 (par ORIGINE) → pic d'inflation énergie (NRG).
     Analyse principale sans les pays dont l'origine est masquée (AT, DK, HR, SI) ni ceux sans gaz (CY) ;
     analyse de sensibilité sur tous les pays.
H2 : part fossile du mix électrique 2021 → pic d'inflation de l'électricité au détail (CP0451).

Usage : uv run python -m analysis.dependency
"""

import json

import pandas as pd

from analysis._data import associate, outliers, query, verdict


def load() -> pd.DataFrame:
    return query("select * from marts.mart_dependance_pays order by code_pays")


def h1(df: pd.DataFrame) -> dict[str, object]:
    main = df[~df["origine_gaz_masquee"] & (df["gaz_total_2021_mm3"] > 0)]
    x, y = "part_gaz_russe_2021_pct", "pic_inflation_energie_pct"
    assoc = associate(main[x], main[y])
    sensitivity = associate(df[x], df[y])
    secondary = {
        outcome: associate(main[x], main[outcome]).as_dict()
        for outcome in ("pic_inflation_totale_pct", "inflation_cumulee_2021_2024_pct", "duree_au_dessus_5pct_mois")
    }
    # Facteur confondant : les pays les plus dépendants sont surtout d'Europe centrale et orientale, souvent
    # hors zone euro (politique monétaire, salaires). On refait le test à l'intérieur de la zone euro.
    euro = main[main["zone_euro"]]
    within_euro = {
        outcome: associate(euro[x], euro[outcome]).as_dict()
        for outcome in ("pic_inflation_totale_pct", "duree_au_dessus_5pct_mois")
    }
    return {
        "hypothese": "Plus la part de gaz russe (2021) est forte, plus le pic d'inflation énergie est élevé.",
        "x": x, "y": y,
        "exclus": sorted(set(df["code_pays"]) - set(main["code_pays"])),
        "principal": assoc.as_dict(),
        "sensibilite_tous_pays": sensitivity.as_dict(),
        "issues_secondaires": secondary,
        "issues_secondaires_zone_euro": within_euro,
        "atypiques": outliers(main, x, y, assoc),
        "statut": verdict(assoc.spearman_rho, assoc.spearman_p, expected_sign=+1),
    }


def h2(df: pd.DataFrame) -> dict[str, object]:
    x, y = "part_fossile_2021_pct", "pic_inflation_electricite_pct"
    assoc = associate(df[x], df[y])
    energy = associate(df[x], df["pic_inflation_energie_pct"])
    return {
        "hypothese": "Un mix électrique peu fossile amortit la hausse du prix de l'électricité au détail.",
        "x": x, "y": y,
        "principal": assoc.as_dict(),
        "fossile_vs_pic_energie": energy.as_dict(),
        "atypiques": outliers(df, x, y, assoc),
        "statut": verdict(assoc.spearman_rho, assoc.spearman_p, expected_sign=+1),
    }


def points(df: pd.DataFrame) -> list[dict[str, object]]:
    """Le nuage UE-27 tel qu'affiché par le dashboard (une ligne par pays)."""
    cols = [
        "code_pays", "nom", "zone_euro", "pays_focus", "origine_gaz_masquee", "part_gaz_russe_2021_pct",
        "part_fossile_2021_pct", "part_gaz_elec_2021_pct", "part_nucleaire_2021_pct",
        "part_renouvelable_2021_pct", "pic_inflation_totale_pct", "date_pic_totale",
        "pic_inflation_energie_pct", "date_pic_energie", "pic_inflation_electricite_pct",
        "inflation_cumulee_2021_2024_pct", "duree_au_dessus_5pct_mois",
    ]
    out = df[cols].copy()
    num = out.select_dtypes("number").columns
    out[num] = out[num].round(2)
    return json.loads(out.to_json(orient="records"))


def run() -> dict[str, object]:
    df = load()
    return {"h1": h1(df), "h2": h2(df), "points": points(df)}


if __name__ == "__main__":
    res = run()
    for key in ("h1", "h2"):
        print(key, res[key]["statut"], res[key]["principal"], [o["code_pays"] for o in res[key]["atypiques"]])
