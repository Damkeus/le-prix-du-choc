/**
 * Code affiché dans les bulles « Colab » du site, une entrée par figure.
 * Extrait du notebook d'analyse (graphique.ipynb) : chaque entrée regroupe les cellules exactes
 * qui chargent les séries depuis DuckDB, calculent les scénarios / le backtest et tracent la figure.
 */
export const CODE_PROVISOIRE = false;

const SETUP_CODE = `import duckdb
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

CHEMIN_DB = r"C:\\Users\\kaman\\Documents\\IESEG\\bootcamp-travaux\\Projet 1\\dbt\\data\\warehouse.duckdb"
MOIS_BASE = "2022-01"
DEBUT_GUERRE = "2022-02"
INFLATION_USD = 2.45
INFLATION_EUR = 2.0

SERIES = {
    "indice_fao_alimentaire":     {"nom": "FAO global",              "monnaie": "usd", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "indice_fao_cereals":         {"nom": "Céréales (FAO)",          "monnaie": "usd", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "indice_fao_huiles":          {"nom": "Huiles (FAO)",            "monnaie": "usd", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "indice_fao_viande":          {"nom": "Viande (FAO)",            "monnaie": "usd", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "indice_fao_produit_laitier": {"nom": "Produits laitiers (FAO)", "monnaie": "usd", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "indice_fao_sucre":           {"nom": "Sucre (FAO)",             "monnaie": "usd", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "prix_cacao_eur_t":           {"nom": "Cacao (€/t, témoin)",     "monnaie": "eur", "famille": "aliments", "debut": "2020-01", "fin": "2022-01"},
    "prix_ttf_eur_mwh":           {"nom": "Gaz TTF (€/MWh)",         "monnaie": "eur", "famille": "gaz", "debut": "2018-01", "fin": "2021-06"},
    "prix_brent_usd_bbl":         {"nom": "Pétrole Brent ($/baril)", "monnaie": "usd", "famille": "gaz", "debut": "2018-01", "fin": "2021-06"},
    "prix_henry_hub_usd_mmbtu":   {"nom": "Gaz Henry Hub ($/MMBtu, témoin)", "monnaie": "usd", "famille": "gaz", "debut": "2018-01", "fin": "2021-06"},
}

con = duckdb.connect(CHEMIN_DB, read_only=True)
liste_colonnes = ", ".join(SERIES.keys())

prix = con.sql(f"""
    with large as (
        select g.periode, {liste_colonnes}
        from core.fct_prix_gaz_marche as g
        left join core.fct_prix_alimentaire_marche as a using (periode)
    )
    unpivot large on {liste_colonnes} into name serie value reel
""").df() #modifier la forme de la table de verticale à horizontale

inflation = con.sql("""
    select periode, inflation_anticipee_10a_pct as taux_t10, ipc_fr_base2015 as ipc
    from core.fct_inflation order by periode
""").df() #on defini le format du tableau inflation

con.close()

apres_base = inflation["periode"] > MOIS_BASE #les mois qui sont apres le 2020-01

taux_usd = np.where(apres_base, INFLATION_USD, inflation["taux_t10"])
inflation["niveau_usd"] = np.exp(np.cumsum(np.log(1 + taux_usd / 100) / 12))
niveau_base = inflation.loc[inflation["periode"] == MOIS_BASE, "niveau_usd"].iloc[0]
inflation["indice_usd"] = inflation["niveau_usd"] / niveau_base

position_base = inflation.index[inflation["periode"] == MOIS_BASE][0]
inflation["mois_depuis_base"] = inflation.index - position_base
ipc_base = inflation.loc[inflation["periode"] == MOIS_BASE, "ipc"].iloc[0]
inflation["indice_eur"] = np.where(
    apres_base,
    (1 + INFLATION_EUR / 100) ** (inflation["mois_depuis_base"] / 12),
    inflation["ipc"] / ipc_base,
)`;

const SCENARIOS_CALC_CODE = `def scenario_sans_guerre(code_serie):
    reglage = SERIES[code_serie]
    colonne_indice = "indice_" + reglage["monnaie"]

    d = prix[prix["serie"] == code_serie].merge(inflation[["periode", colonne_indice]], on="periode")
    d = d.sort_values("periode").reset_index(drop=True)
    d = d.rename(columns={colonne_indice: "indice"})

    d["t"] = np.arange(len(d))
    d["reel_constant"] = d["reel"] / d["indice"]

    apprentissage = d[(d["periode"] >= reglage["debut"]) & (d["periode"] <= reglage["fin"])]
    pente, ordonnee = np.polyfit(apprentissage["t"], apprentissage["reel_constant"], deg=1)
    niveau_plateau = apprentissage["reel_constant"].tail(6).mean()

    d["cf_tendance"] = (ordonnee + pente * d["t"]) * d["indice"]
    d["cf_plateau"] = niveau_plateau * d["indice"]
    d["date"] = pd.to_datetime(d["periode"], format="%Y-%m")
    return d

resultats = pd.concat([scenario_sans_guerre(code) for code in SERIES], ignore_index=True)`;

const TRACER_FAMILLE_CODE = `COULEUR_REEL, COULEUR_TENDANCE, COULEUR_PLATEAU, COULEUR_TEXTE_2 = "#191919", "#257de0", "#f47230", "#666666"

import os
os.makedirs("figures", exist_ok=True)

def tracer_famille(famille, titre, fichier, ncols=3):
    codes = [code for code, r in SERIES.items() if r["famille"] == famille]
    nrows = int(np.ceil(len(codes) / ncols))
    fig, axes = plt.subplots(nrows, ncols, figsize=(5 * ncols, 3.4 * nrows), sharex=True)
    axes = np.array(axes).flatten()

    for ax, code in zip(axes, codes):
        d = resultats[resultats["serie"] == code]
        r = SERIES[code]
        ax.axvspan(pd.Timestamp(r["debut"]), pd.Timestamp(r["fin"]), color="#efefef", label="Période d'apprentissage")
        apres = d["date"] >= pd.Timestamp(MOIS_BASE)
        ax.fill_between(d["date"][apres], d["cf_plateau"][apres], d["cf_tendance"][apres],
                        color=COULEUR_TENDANCE, alpha=0.10, label="Fourchette sans guerre")
        ax.plot(d["date"], d["cf_tendance"], color=COULEUR_TENDANCE, lw=1.5, ls="--", label="Sans guerre : tendance")
        ax.plot(d["date"], d["cf_plateau"], color=COULEUR_PLATEAU, lw=1.5, ls="--", label="Sans guerre : plateau")
        ax.plot(d["date"], d["reel"], color=COULEUR_REEL, lw=2, label="Réel (avec guerre)")
        ax.axvline(pd.Timestamp(DEBUT_GUERRE), color=COULEUR_TEXTE_2, lw=1)
        ax.set_title(r["nom"], fontsize=11, loc="left")
        ax.tick_params(colors=COULEUR_TEXTE_2, labelsize=8)
        ax.grid(axis="y", color="#e6e6e6", lw=0.6)
        for cote in ["top", "right"]:
            ax.spines[cote].set_visible(False)

    for ax in axes[len(codes):]:
        ax.axis("off")

    poignees, etiquettes = axes[0].get_legend_handles_labels()
    fig.legend(poignees, etiquettes, loc="lower center", ncol=5, frameon=False)
    fig.suptitle(titre, fontsize=14, x=0.01, ha="left")
    fig.tight_layout(rect=[0, 0.08, 1, 0.96])
    fig.savefig(fichier, dpi=150)
    plt.show()`;

export const COLAB_CODE = {
  backtest: `${SETUP_CODE}

def preparer_serie(code_serie):
    colonne_indice = "indice_" + SERIES[code_serie]["monnaie"]
    d = prix[prix["serie"] == code_serie].merge(inflation[["periode", colonne_indice]], on="periode")
    d = d.sort_values("periode").reset_index(drop=True)
    d = d.rename(columns={colonne_indice: "indice"})
    d["t"] = np.arange(len(d))
    d["reel_constant"] = d["reel"] / d["indice"]
    return d

def plateau_nominal(d, app):
    dernier_prix = d.loc[app, "reel"].iloc[-1]
    return np.full(len(d), dernier_prix)

def plateau_reinflate(d, app):
    niveau = d.loc[app, "reel_constant"].tail(6).mean()
    return niveau * d["indice"].to_numpy()

def dernier_prix_reinflate(d, app):
    niveau = d.loc[app, "reel_constant"].iloc[-1]
    return niveau * d["indice"].to_numpy()

def moyenne_12m_reinflatee(d, app):
    niveau = d.loc[app, "reel_constant"].tail(12).mean()
    return niveau * d["indice"].to_numpy()

def tendance_lineaire(d, app):
    pente, ordonnee = np.polyfit(d.loc[app, "t"], d.loc[app, "reel_constant"], deg=1)
    return (ordonnee + pente * d["t"].to_numpy()) * d["indice"].to_numpy()

def tendance_log(d, app):
    pente, ordonnee = np.polyfit(d.loc[app, "t"], np.log(d.loc[app, "reel_constant"]), deg=1)
    return np.exp(ordonnee + pente * d["t"].to_numpy()) * d["indice"].to_numpy()

ALGOS = {
    "A1 plateau nominal": plateau_nominal,
    "A2 plateau 6 mois réinflaté": plateau_reinflate,
    "A2b dernier prix réinflaté": dernier_prix_reinflate,
    "A3 moyenne 12 mois réinflatée": moyenne_12m_reinflatee,
    "A4 tendance linéaire réinflatée": tendance_lineaire,
    "A5 tendance log réinflatée": tendance_log,
}

def calculer_scores(reel, prevu):
    reel = np.asarray(reel)
    prevu = np.asarray(prevu)
    erreur = prevu - reel
    return {
        "MAE": np.mean(np.abs(erreur)),
        "RMSE": np.sqrt(np.mean(erreur ** 2)),
        "MAPE": 100 * np.mean(np.abs(erreur) / reel),
        "biais_pct": 100 * np.mean(erreur / reel),
    }

BACKTEST = {
    "aliments": {"app": ("2020-01", "2021-06"), "test": ("2021-07", "2022-01")},
    "gaz":      {"app": ("2018-01", "2020-12"), "test": ("2021-01", "2021-06")},
}

lignes = []
for code, reglage in SERIES.items():
    d = preparer_serie(code)
    fen = BACKTEST[reglage["famille"]]
    app = d["periode"].between(*fen["app"])
    test = d["periode"].between(*fen["test"])
    for nom_algo, algo in ALGOS.items():
        prevu = algo(d, app)
        scores_algo = calculer_scores(d.loc[test, "reel"], prevu[test.to_numpy()])
        lignes.append({"serie": reglage["nom"], "famille": reglage["famille"], "algo": nom_algo, **scores_algo})

scores = pd.DataFrame(lignes)

tableau_mape = scores.pivot_table(index="algo", columns="serie", values="MAPE")
rangs = tableau_mape.rank(axis=0)
classement = pd.DataFrame({
    "MAPE_moyen": tableau_mape.mean(axis=1),
    "rang_moyen": rangs.mean(axis=1),
    "nb_victoires": (rangs == 1).sum(axis=1),
}).sort_values("rang_moyen")

ordre_series = [SERIES[c]["nom"] for c in SERIES]
tableau = tableau_mape[ordre_series].loc[classement.index]

fig, ax = plt.subplots(figsize=(13, 4.2))
image = ax.imshow(tableau.to_numpy(), cmap="Blues", aspect="auto", vmin=0, vmax=40)
ax.set_xticks(np.arange(tableau.shape[1]), tableau.columns, rotation=30, ha="right", fontsize=9)
ax.set_yticks(np.arange(tableau.shape[0]), tableau.index, fontsize=9)

for i in range(tableau.shape[0]):
    for j in range(tableau.shape[1]):
        valeur = tableau.iat[i, j]
        meilleur = valeur == tableau.iloc[:, j].min()
        ax.text(j, i, f"{valeur:.1f}", ha="center", va="center", fontsize=9,
                color="white" if valeur > 22 else "#191919", fontweight="bold" if meilleur else "normal")

fig.colorbar(image, ax=ax, label="MAPE (%) : plus bas = meilleur")
ax.set_title("Scoreur : erreur de prévision en temps calme (backtest avant-guerre)", loc="left")
fig.tight_layout()
fig.savefig("figures/scoreur_heatmap.png", dpi=150)
plt.show()`,

  alimentation: `${SETUP_CODE}

${SCENARIOS_CALC_CODE}

${TRACER_FAMILLE_CODE}

tracer_famille("aliments", "Prix alimentaires : réel vs scénarios sans guerre (inflation théorique incluse)", "figures/scenario_aliments.png", ncols=4)`,

  energie: `${SETUP_CODE}

${SCENARIOS_CALC_CODE}

${TRACER_FAMILLE_CODE}

tracer_famille("gaz", "Énergie : réel vs scénarios sans guerre (inflation théorique incluse)", "figures/scenario_gaz.png", ncols=3)`,

  effet: `${SETUP_CODE}

${SCENARIOS_CALC_CODE}

COULEUR_REEL, COULEUR_TENDANCE, COULEUR_PLATEAU, COULEUR_TEXTE_2 = "#191919", "#257de0", "#f47230", "#666666"

guerre_2022 = resultats[(resultats["periode"] >= DEBUT_GUERRE) & (resultats["periode"] <= "2022-12")]
effet = guerre_2022.groupby("serie").agg(
    reel=("reel", "mean"), tendance=("cf_tendance", "mean"), plateau=("cf_plateau", "mean")
)
effet["vs_tendance_pct"] = 100 * (effet["reel"] / effet["tendance"] - 1)
effet["vs_plateau_pct"] = 100 * (effet["reel"] / effet["plateau"] - 1)
effet["nom"] = [SERIES[c]["nom"] for c in effet.index]
effet["famille"] = [SERIES[c]["famille"] for c in effet.index]
effet = effet.sort_values("vs_plateau_pct")

fig, axes = plt.subplots(1, 2, figsize=(14, 5.5), gridspec_kw={"width_ratios": [7, 3]})
for ax, famille, titre in zip(axes, ["aliments", "gaz"], ["Produits alimentaires", "Énergie"]):
    e = effet[effet["famille"] == famille]
    y = np.arange(len(e))
    h = 0.38
    b1 = ax.barh(y + h / 2, e["vs_plateau_pct"], height=h, color=COULEUR_PLATEAU, label="vs plateau")
    b2 = ax.barh(y - h / 2, e["vs_tendance_pct"], height=h, color=COULEUR_TENDANCE, label="vs tendance")
    ax.bar_label(b1, fmt="%+.0f %%", fontsize=8, padding=3, color=COULEUR_TEXTE_2)
    ax.bar_label(b2, fmt="%+.0f %%", fontsize=8, padding=3, color=COULEUR_TEXTE_2)
    ax.set_yticks(y, e["nom"])
    ax.axvline(0, color=COULEUR_REEL, lw=1)
    ax.margins(x=0.2)
    ax.set_title(titre, loc="left")
    ax.set_xlabel("Écart réel / sans guerre (%)", color=COULEUR_TEXTE_2)
    for cote in ["top", "right"]:
        ax.spines[cote].set_visible(False)
axes[0].legend(frameon=False, loc="lower right")
fig.suptitle("Effet estimé de la guerre, moyenne février–décembre 2022", fontsize=14, x=0.01, ha="left")
fig.tight_layout()
fig.savefig("figures/effet_guerre_2022.png", dpi=150)
plt.show()`,
} as const;

export type ColabKey = keyof typeof COLAB_CODE;
