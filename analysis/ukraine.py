"""H5 (contexte, DESCRIPTIF) : le soutien apporté à l'Ukraine est-il lié à la dépendance au gaz russe ?

Aucun jugement : on décrit le soutien bilatéral (Kiel Institute) en % du PIB 2021, par type, et on mesure
seulement s'il varie avec la part de gaz russe de 2021. Pays à origine du gaz masquée exclus du test.

Usage : uv run python -m analysis.ukraine
"""

import json

from analysis._data import associate, query, verdict


def run() -> dict[str, object]:
    df = query("select * from marts.mart_soutien_ukraine order by code_pays, type_aide")
    by_country = (
        df.groupby(["code_pays", "nom"], as_index=False)
        .agg(total_meur=("montant_meur", "sum"), total_pct_pib_2021=("total_pct_pib_2021", "first"),
             part_gaz_russe_2021_pct=("part_gaz_russe_2021_pct", "first"),
             origine_gaz_masquee=("origine_gaz_masquee", "first"))
    )
    testable = by_country[~by_country["origine_gaz_masquee"] & by_country["part_gaz_russe_2021_pct"].notna()]
    assoc = associate(testable["part_gaz_russe_2021_pct"], testable["total_pct_pib_2021"])
    p_value_ok = assoc.spearman_p >= 0.05
    by_type = df[["code_pays", "type_aide", "montant_meur", "montant_pct_pib_2021"]].round(4)
    return {
        "hypothese": "Le soutien à l'Ukraine (en % du PIB) n'est pas lié au niveau de dépendance au gaz russe.",
        "cadre": "Volet descriptif et neutre. Source : Kiel Institute, Ukraine Support Tracker "
                 "(allocations bilatérales cumulées).",
        "association": assoc.as_dict(),
        # H5 postule une ABSENCE de lien : elle est « soutenue » si aucun lien significatif n'apparaît
        "statut": "soutenue" if p_value_ok else verdict(assoc.spearman_rho, assoc.spearman_p, expected_sign=0),
        "pays": json.loads(by_country.round(4).to_json(orient="records")),
        "par_type": json.loads(by_type.to_json(orient="records")),
    }


if __name__ == "__main__":
    res = run()
    print(res["statut"], res["association"])
