"""Exporte marts et analyses en un JSON statique : data/exports/energy_prices.json (le CONTRAT).

Le dashboard, la vidéo et le dossier lisent tous ce fichier : aucun chiffre n'est saisi à la main ailleurs.
Une copie est placée dans dashboard/public/data/. Le schéma est décrit dans docs/integration.md.

Usage : uv run python -m scripts.export_energy_prices   (après `dbt build`)
"""

import json
import shutil
from datetime import date
from pathlib import Path

import pandas as pd

from analysis import aids, asymmetry, dependency, profiles, transmission, ukraine
from analysis._data import FOCUS, WINDOW_END, WINDOW_START, query
from scripts.key_messages import key_messages
from simulator.basket import COMPONENTS, GAS_FALLBACK, BasketData, simulate
from simulator.household_profiles import HOUSEHOLD_PROFILES

ROOT = Path(__file__).resolve().parent.parent
EXPORT_PATH = ROOT / "data" / "exports" / "energy_prices.json"
DASHBOARD_COPY = ROOT / "dashboard" / "public" / "data" / "energy_prices.json"
SCHEMA_VERSION = 1

PANEL_START = "2019-01"
PANEL_POSTES = ("CP00", "FOOD", "NRG", "IGD_NNRG", "SERV", "CP0451", "CP0452", "CP0722")
SIM_START = "2020-01"
SIM_CODES = (*COMPONENTS.values(), GAS_FALLBACK)


def records(df: pd.DataFrame, decimals: int = 2) -> list[dict[str, object]]:
    out = df.copy()
    num = out.select_dtypes("number").columns
    out[num] = out[num].round(decimals)
    return json.loads(out.to_json(orient="records", force_ascii=False))


def months(start: str, end: str) -> list[str]:
    return [p.strftime("%Y-%m") for p in pd.period_range(start, end, freq="M")]


# ---------------------------------------------------------------- dimensions et séries de référence
def dimensions() -> dict[str, object]:
    return {
        "pays": records(query("select code_pays, nom, zone_euro, est_agregat, origine_gaz_masquee, pays_focus, "
                              "lat, lon from core.dim_pays order by est_agregat, nom")),
        "postes": records(query("select code_coicop, libelle, niveau, ponderation from core.dim_poste_coicop "
                                "order by ordre")),
        "sources_elec": records(query("select * from core.dim_source_elec")),
        "evenements": records(query("select strftime(date_evenement, '%Y-%m-%d') as date, code_evenement, "
                                    "libelle, categorie, source from ref.ref_conflict_events order by 1")),
    }


def energy_market() -> list[dict[str, object]]:
    return records(query(f"""select periode, prix_ttf_eur_mwh, prix_brent_eur_bbl, usd_par_eur, ttf_base_ref,
        brent_base_ref, evenements from marts.mart_marche_energie where periode >= '{PANEL_START}'
        order by periode"""))


def electricity_mix() -> list[dict[str, object]]:
    return records(query("""select code_pays, code_source, generation_twh, part_pct from core.fct_mix_electrique
        where annee = 2021 order by code_pays, code_source"""))


def russian_gas_flows() -> dict[str, object]:
    """Importations de gaz par ORIGINE (annuel) : volume venant de Russie et total, par pays et par an.

    Sert à l'élément Three.js « flux du gaz russe ». Le mensuel n'est pas utilisé : il compte le transit.
    """
    years = list(range(2019, int(WINDOW_END[:4]) + 1))
    df = query(f"""select code_pays, annee,
            max(volume_mm3) filter (where partenaire = 'RU') as russie_mm3,
            max(volume_mm3) filter (where partenaire = 'TOTAL') as total_mm3
        from core.fct_import_gaz_origine where annee between {years[0]} and {years[-1]} group by all""")
    countries: dict[str, dict[str, list[float]]] = {}
    for code, g in df.groupby("code_pays"):
        g = g.set_index("annee").reindex(years).fillna(0)
        countries[code] = {"russie_mm3": [round(float(v), 1) for v in g["russie_mm3"]],
                           "total_mm3": [round(float(v), 1) for v in g["total_mm3"]]}
    eu_ru = [round(sum(c["russie_mm3"][i] for c in countries.values()), 1) for i in range(len(years))]
    eu_total = [round(sum(c["total_mm3"][i] for c in countries.values()), 1) for i in range(len(years))]
    return {
        "annees": years,
        "unite": "Mio m³",
        "pays": countries,
        "ue27": {"russie_mm3": eu_ru, "total_mm3": eu_total,
                 "part_russie_pct": [round(100 * r / t, 1) if t else None for r, t in zip(eu_ru, eu_total, strict=True)]},
        "avertissement": "Importations par pays d'origine (Eurostat nrg_ti_gas). Autriche, Danemark, Croatie et "
                         "Slovénie ne déclarent pas l'origine russe : leur flux affiché est nul ou sous-estimé.",
    }


def price_panel() -> dict[str, object]:
    periods = months(PANEL_START, WINDOW_END)
    postes = ", ".join(f"'{p}'" for p in PANEL_POSTES)
    df = query(f"""select code_pays, code_coicop, periode, indice_base_ref, taux_annuel from marts.mart_panel_prix
        where periode between '{PANEL_START}' and '{WINDOW_END}' and code_coicop in ({postes})""")
    series: dict[str, dict[str, dict[str, list[float | None]]]] = {}
    for (zone, poste), g in df.groupby(["code_pays", "code_coicop"]):
        g = g.set_index("periode").reindex(periods)
        series.setdefault(zone, {})[poste] = {
            "taux_annuel": [None if pd.isna(v) else round(float(v), 2) for v in g["taux_annuel"]],
            "indice_base_ref": [None if pd.isna(v) else round(float(v), 2) for v in g["indice_base_ref"]],
        }
    return {"periodes": periods, "series": series}


def contributions() -> dict[str, object]:
    periods = months(WINDOW_START, WINDOW_END)
    df = query(f"""select code_pays, periode, code_coicop, contribution_pp, taux_annuel_ensemble
        from marts.mart_contributions where periode between '{WINDOW_START}' and '{WINDOW_END}'""")
    out: dict[str, dict[str, list[float]]] = {}
    for zone, g in df.groupby("code_pays"):
        wide = g.pivot(index="periode", columns="code_coicop", values="contribution_pp").reindex(periods)
        total = g.groupby("periode")["taux_annuel_ensemble"].first().reindex(periods)
        out[zone] = {c: [round(float(v), 3) for v in wide[c]] for c in ("FOOD", "NRG", "IGD_NNRG", "SERV")}
        out[zone]["publie"] = [round(float(v), 2) for v in total]
    return {"periodes": periods, "postes": ["FOOD", "NRG", "IGD_NNRG", "SERV"], "series": out}


# ---------------------------------------------------------------- simulateur
def simulator_section() -> dict[str, object]:
    periods = months(SIM_START, WINDOW_END)
    codes = ", ".join(f"'{c}'" for c in (*SIM_CODES, "CP00"))
    idx = query(f"""select i.code_pays, i.code_coicop, i.periode, i.indice, i.taux_annuel
        from core.fct_indice_prix i join core.dim_pays p using (code_pays)
        where not p.est_agregat and i.code_coicop in ({codes}) and i.periode between '{SIM_START}' and '{WINDOW_END}'""")
    weights = query("""select code_pays, code_coicop, ponderation_pm from core.fct_ponderation where annee = 2021""")
    wages = query("""select code_pays, left(periode, 4) as annee, avg(indice_salaire) as indice
        from core.fct_salaire where periode >= '2021-01' group by all""")
    names = query("select code_pays, nom from core.dim_pays where not est_agregat")

    countries: dict[str, object] = {}
    for code, nom in names.itertuples(index=False):
        g = idx[idx["code_pays"] == code]
        wide = g.pivot(index="periode", columns="code_coicop", values="indice").reindex(periods)
        cp00 = g[g["code_coicop"] == "CP00"].set_index("periode")["taux_annuel"].reindex(periods)
        w = weights[weights["code_pays"] == code].set_index("code_coicop")["ponderation_pm"]
        gas_code = COMPONENTS["gaz"] if COMPONENTS["gaz"] in wide and wide[COMPONENTS["gaz"]].notna().all() \
            else GAS_FALLBACK
        raw = {k: float(w.get(gas_code if k == "gaz" else c, 0.0)) for k, c in COMPONENTS.items()}
        total = sum(raw.values())
        wage = wages[wages["code_pays"] == code].set_index("annee")["indice"]
        wage_index = ({y: round(float(wage[y] / wage["2021"]), 6) for y in sorted(wage.index)}
                      if "2021" in wage.index and wage.notna().all() and len(wage) == 4 else None)
        countries[code] = {
            "nom": nom,
            "indices": {c: [round(float(v), 2) for v in wide[c]] for c in SIM_CODES
                        if c in wide and wide[c].notna().all()},
            "inflation_officielle": [round(float(v), 2) for v in cp00],
            "salaire_indice_annuel": wage_index,
            "panier_moyen": {k: round(100 * v / total, 1) for k, v in raw.items()},
            "substitution_gaz": gas_code if gas_code != COMPONENTS["gaz"] else None,
        }
    return {
        "periodes": periods,
        "base": "2020-12",
        "composantes": [{"key": k, "code_coicop": c} for k, c in COMPONENTS.items()],
        "profils_types": list(HOUSEHOLD_PROFILES),
        "pays": countries,
    }


REFERENCE_PAYLOADS: tuple[dict[str, object], ...] = (
    {"pays": "FR", "profil": "rural_gaz", "salaire_mensuel_eur": 2000, "pays_comparaison": "DE"},
    {"pays": "DE", "profil": "urbain_sans_voiture", "salaire_mensuel_eur": 3200},
    {"pays": "IT", "profil": "famille", "pays_comparaison": "ES"},
    {"pays": "ES", "profil": "retraite", "salaire_mensuel_eur": 1500},
    {"pays": "PL", "panier": {"alimentation": 30, "electricite": 6, "gaz": 8, "carburant": 12, "services": 24,
                              "biens": 20}, "salaire_mensuel_eur": 1200, "pays_comparaison": "FR"},
    {"pays": "FI", "panier": {"alimentation": 20, "electricite": 10, "gaz": 10, "carburant": 10, "services": 30,
                              "biens": 20}},
    {"pays": "SE", "profil": "famille", "salaire_mensuel_eur": 3000},
    {"pays": "EE", "panier": {"alimentation": 100}},
    {"pays": "NL", "panier": {"alimentation": 19.8, "electricite": 4.1, "gaz": 6.0, "carburant": 5.2,
                              "services": 44.6, "biens": 20.6}, "salaire_mensuel_eur": 2800, "pays_comparaison": "BE"},
)


def reference_cases(section: dict[str, object]) -> list[dict[str, object]]:
    data = BasketData.from_dict(section)
    return [{"payload": p, "attendu": simulate(p, data)} for p in REFERENCE_PAYLOADS]


# ---------------------------------------------------------------- assemblage
def kiel_release() -> str:
    """Version du fichier Kiel, écrite par scripts/download_others.py (ex. « …Release_31.xlsx »)."""
    path = ROOT / "data" / "raw" / "kiel" / "VERSION.txt"
    if not path.exists():
        return "version inconnue"
    name = path.read_text(encoding="utf-8").strip()
    return name.split("__")[-1].removesuffix(".xlsx").replace("_", " ")


def main() -> None:
    sim = simulator_section()
    analyses = {
        "dependance": dependency.run(),
        "transmission": transmission.run(),
        "asymetrie": asymmetry.run(),
        "aides": aids.run(),
        "profils": profiles.run(),
        "soutien_ukraine": ukraine.run(),
    }
    export: dict[str, object] = {
        "meta": {
            "schema_version": SCHEMA_VERSION,
            "genere_le": date.today().isoformat(),
            "titre": "Guerre en Ukraine, énergie et prix à la consommation",
            "fenetre": {"debut": WINDOW_START, "fin": WINDOW_END, "reference": "2019-01 → 2020-12"},
            "pays_focus": list(FOCUS),
            "sources": {
                "prix": "Eurostat HICP (prc_hicp_midx, prc_hicp_manr, prc_hicp_inw)",
                "gaz": "Eurostat nrg_ti_gas (annuel, origine) et nrg_ti_gasm (mensuel, frontière)",
                "electricite": "Ember, Yearly electricity data",
                "marches": "Banque mondiale, Pink Sheet (TTF, Brent) ; BCE, change EUR/USD",
                "aides": "Bruegel, National fiscal policy responses to the energy crisis (09/2021 → 01/2023)",
                "salaires": "Eurostat lc_lci_r2_q (indice) et nama_10_fte (niveau 2021)",
                "pib": "Eurostat namq_10_gdp, nama_10_gdp",
                "ukraine": f"Kiel Institute, Ukraine Support Tracker ({kiel_release()})",
                "croisement_fr": "INSEE, IPC base 2015 (idbank 001759970)",
            },
            "avertissement": "Corrélations, pas causalité. Facteurs concurrents : reprise post-Covid, chaînes "
                             "logistiques, politique monétaire de la BCE, change EUR/USD, sécheresse 2022.",
        },
        **dimensions(),
        "marche_energie": energy_market(),
        "mix_electrique_2021": electricity_mix(),
        "flux_gaz_russe": russian_gas_flows(),
        "panel_prix": price_panel(),
        "contributions": contributions(),
        **analyses,
        "simulateur": sim,
        "reference_cases": reference_cases(sim),
    }
    export["a_retenir"] = key_messages(export)
    EXPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    EXPORT_PATH.write_text(json.dumps(export, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    DASHBOARD_COPY.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(EXPORT_PATH, DASHBOARD_COPY)
    print(f"ok  {EXPORT_PATH.relative_to(ROOT)} ({EXPORT_PATH.stat().st_size / 1024:.0f} Ko)")


if __name__ == "__main__":
    main()
