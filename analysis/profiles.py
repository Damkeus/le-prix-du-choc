"""Profils de pays : k-means sur l'UE-27 (équivalent des profils de ménages d'Orium Lab).

Variables (standardisées) :
- part_gaz_russe_2021_pct      dépendance au gaz russe (importations 2021, par origine)
- part_fossile_2021_pct        part fossile du mix électrique 2021
- aides_menages_pct_pib        aides aux ménages, % du PIB 2022 (Bruegel, planchers)
- pic_inflation_totale_pct     pic du glissement annuel du HICP, 2021-2024
- creux_salaire_reel_pct       pire écart du salaire réel au même trimestre de 2021

Ajustement sur les pays aux données complètes. Les pays incomplets (origine du gaz masquée : AT, DK, HR, SI ;
pas d'indice des salaires : DK, SE) sont RATTACHÉS au centroïde le plus proche sur les variables disponibles,
et signalés comme tels.
Choix de k : silhouette et inertie (coude) pour k = 2..6. Règle déterministe : parmi k ∈ [3, 5], le plus grand k
dont la silhouette est à SILHOUETTE_TOLERANCE du maximum. Noms attribués par règles sur les centroïdes
(affectation optimale parmi 6 noms candidats, indépendante de l'ordre des clusters).
Lecture honnête : 27 pays, c'est une lecture structurée de l'échantillon, pas une découverte statistique.

Usage : uv run python -m analysis.profiles
"""

import json

import numpy as np
import pandas as pd
from scipy.optimize import linear_sum_assignment
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

from analysis import aids, dependency

FEATURES = ("part_gaz_russe_2021_pct", "part_fossile_2021_pct", "aides_menages_pct_pib",
            "pic_inflation_totale_pct", "creux_salaire_reel_pct")
K_RANGE = range(2, 7)
K_ALLOWED = range(3, 6)
SILHOUETTE_TOLERANCE = 0.02
SEED = 7

# Chaque nom est défini par la direction attendue de chaque variable (z-score du centroïde)
PROFILE_RULES: dict[str, tuple[str, str, dict[str, float]]] = {
    "gaz_russe_salaires_en_recul": (
        "Gaz russe, salaires en recul",
        "Très dépendants du gaz russe : inflation forte et salaire réel nettement sous 2021.",
        {"part_gaz_russe_2021_pct": 1.0, "creux_salaire_reel_pct": -1.0}),
    "gaz_russe_salaires_resistants": (
        "Gaz russe, salaires qui suivent",
        "Très dépendants du gaz russe : inflation forte, mais des salaires qui ont rattrapé les prix.",
        {"part_gaz_russe_2021_pct": 1.0, "creux_salaire_reel_pct": 1.0}),
    "choc_maximal": (
        "Choc inflationniste maximal",
        "Les pics d'inflation les plus hauts de l'Union, sans dépendance au gaz russe hors norme.",
        {"pic_inflation_totale_pct": 1.0, "part_gaz_russe_2021_pct": -0.5}),
    "fossile_peu_aide": (
        "Électricité fossile, peu d'aides",
        "Mix électrique très fossile et aides aux ménages limitées.",
        {"part_fossile_2021_pct": 1.0, "aides_menages_pct_pib": -1.0}),
    "bouclier_budgetaire": (
        "Électricité fossile sous bouclier",
        "Mix électrique fossile et aides massives aux ménages : le budget absorbe une partie du choc.",
        {"aides_menages_pct_pib": 1.0, "part_fossile_2021_pct": 0.5}),
    "bas_carbone_protege": (
        "Électricité bas carbone",
        "Mix nucléaire ou renouvelable et peu de gaz russe : un choc plus contenu.",
        {"part_fossile_2021_pct": -1.0, "part_gaz_russe_2021_pct": -0.5, "pic_inflation_totale_pct": -0.5}),
}


def load_frame() -> pd.DataFrame:
    dep = dependency.load()
    aid = aids.run()
    aid_df = pd.DataFrame(aid["pays"])[["code_pays", "aides_menages_pct_pib", "creux_salaire_reel_pct"]]
    df = dep.merge(aid_df, on="code_pays", how="left")
    # Origine du gaz masquée : la part affichée (0 %) est fausse, on la traite comme manquante
    df.loc[df["origine_gaz_masquee"], "part_gaz_russe_2021_pct"] = np.nan
    # Pas d'importations de gaz du tout (Chypre) : la dépendance au gaz russe est réellement nulle
    df.loc[df["gaz_total_2021_mm3"].fillna(0) == 0, "part_gaz_russe_2021_pct"] = 0.0
    return df[["code_pays", "nom", *FEATURES]]


def scan_k(x: np.ndarray) -> list[dict[str, float]]:
    rows = []
    for k in K_RANGE:
        km = KMeans(n_clusters=k, n_init=50, random_state=SEED).fit(x)
        rows.append({"k": k, "inertie": round(float(km.inertia_), 3),
                     "silhouette": round(float(silhouette_score(x, km.labels_)), 4)})
    return rows


def choose_k(scan: list[dict[str, float]]) -> int:
    allowed = [r for r in scan if r["k"] in K_ALLOWED]
    best = max(r["silhouette"] for r in allowed)
    return max(r["k"] for r in allowed if r["silhouette"] >= best - SILHOUETTE_TOLERANCE)


def name_clusters(centroids_z: np.ndarray) -> list[str]:
    """Affectation optimale cluster → nom (algorithme hongrois sur le score des règles)."""
    keys = list(PROFILE_RULES)
    score = np.zeros((len(centroids_z), len(keys)))
    for j, key in enumerate(keys):
        for feat, weight in PROFILE_RULES[key][2].items():
            score[:, j] += weight * centroids_z[:, FEATURES.index(feat)]
    rows, cols = linear_sum_assignment(-score)
    names = [""] * len(centroids_z)
    for r, c in zip(rows, cols, strict=True):
        names[r] = keys[c]
    return names


def nearest(z_row: np.ndarray, centroids_z: np.ndarray) -> int:
    """Centroïde le plus proche sur les seules variables disponibles (distance euclidienne partielle)."""
    mask = ~np.isnan(z_row)
    dist = ((centroids_z[:, mask] - z_row[mask]) ** 2).sum(axis=1)
    return int(np.argmin(dist))


def run() -> dict[str, object]:
    df = load_frame()
    complete = df.dropna(subset=list(FEATURES))
    mean = complete[list(FEATURES)].mean()
    std = complete[list(FEATURES)].std(ddof=0)
    z = ((df[list(FEATURES)] - mean) / std).to_numpy()
    z_complete = ((complete[list(FEATURES)] - mean) / std).to_numpy()

    scan = scan_k(z_complete)
    k = choose_k(scan)
    km = KMeans(n_clusters=k, n_init=50, random_state=SEED).fit(z_complete)
    centroids = km.cluster_centers_
    keys = name_clusters(centroids)

    countries = []
    for i, row in df.reset_index(drop=True).iterrows():
        is_complete = row["code_pays"] in set(complete["code_pays"])
        cluster = nearest(z[i], centroids)
        countries.append({
            "code_pays": row["code_pays"], "nom": row["nom"], "profil": keys[cluster],
            "rattache": not is_complete,
            **{f: (None if pd.isna(row[f]) else round(float(row[f]), 2)) for f in FEATURES},
        })

    profiles = []
    for c, key in enumerate(keys):
        name, description, _ = PROFILE_RULES[key]
        members = [p["code_pays"] for p in countries if p["profil"] == key]
        raw = centroids[c] * std.to_numpy() + mean.to_numpy()
        profiles.append({
            "key": key, "nom": name, "description": description, "label": "lecture structurée",
            "pays": members, "taille": len(members),
            "centroide": {f: round(float(v), 2) for f, v in zip(FEATURES, raw, strict=True)},
            "centroide_z": {f: round(float(v), 3) for f, v in zip(FEATURES, centroids[c], strict=True)},
        })
    return {
        "variables": list(FEATURES),
        "standardisation": {"moyenne": mean.round(4).to_dict(), "ecart_type": std.round(4).to_dict()},
        "balayage_k": scan,
        "k": k,
        "regle_k": f"plus grand k de [{min(K_ALLOWED)}, {max(K_ALLOWED)}] dont la silhouette est à "
                   f"{SILHOUETTE_TOLERANCE} du maximum",
        "n_ajustement": len(complete),
        "profils": profiles,
        "pays": json.loads(json.dumps(countries)),
        "avertissement": "27 pays : lecture structurée de l'échantillon, pas une découverte statistique.",
    }


if __name__ == "__main__":
    res = run()
    print("k =", res["k"], res["balayage_k"])
    for p in res["profils"]:
        print(p["key"], p["pays"], p["centroide"])
