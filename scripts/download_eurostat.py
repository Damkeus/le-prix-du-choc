"""Télécharge les jeux Eurostat (API SDMX 2.1, format SDMX-CSV) dans data/raw/eurostat/.

Usage : uv run python scripts/download_eurostat.py
Un fichier par jeu de données, codes bruts (pas de libellés) : le mapping métier est fait dans dbt.
"""

from dataclasses import dataclass

from scripts._http import check_csv, fetch, save

API = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data"

# UE-27 (Grèce = EL chez Eurostat) + agrégats de comparaison
EU27 = (
    "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "EL", "HU", "IE",
    "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
)
AGGREGATES = ("EU27_2020", "EA20")
GEO = "+".join(EU27 + AGGREGATES)
GEO_COUNTRIES = "+".join(EU27)

# Postes HICP : tous postes, 12 divisions COICOP, détail énergie, et les 4 agrégats spéciaux
# (FOOD, NRG, IGD_NNRG, SERV) qui partitionnent l'indice d'ensemble et servent aux contributions.
COICOP_CODES = (
    "CP00", "CP01", "CP02", "CP03", "CP04", "CP05", "CP06", "CP07", "CP08", "CP09", "CP10", "CP11", "CP12",
    "CP045", "CP0451", "CP0452", "CP0722",
    "FOOD", "NRG", "IGD_NNRG", "SERV",
)
COICOP = "+".join(COICOP_CODES)
COICOP_NA = "+".join(f"CP{i:02d}" for i in range(1, 13)) + "+TOTAL"

START_MONTH = "2018-01"  # 2019-2020 = référence ; 2018 pour les glissements annuels de 2019
START_YEAR = "2018"


@dataclass(frozen=True)
class Dataset:
    code: str
    key: str
    start: str
    note: str


DATASETS: tuple[Dataset, ...] = (
    Dataset("prc_hicp_midx", f"M.I15.{COICOP}.{GEO}", START_MONTH, "IndicePrix.indice (2015=100)"),
    Dataset("prc_hicp_manr", f"M.RCH_A.{COICOP}.{GEO}", START_MONTH, "IndicePrix.taux_annuel"),
    Dataset("prc_hicp_inw", f"A.{COICOP}.{GEO}", START_YEAR, "pondérations ‰ pays × année × poste"),
    Dataset("nama_10_co3_p3", f"A.CP_MEUR.{COICOP_NA}.{GEO_COUNTRIES}", START_YEAR, "Consommation"),
    Dataset("nrg_ti_gasm", f"M.G3000..MIO_M3.{GEO_COUNTRIES}", START_MONTH, "ImportGaz (tous partenaires)"),
    Dataset("nrg_ti_gas", f"A.G3000..MIO_M3.{GEO_COUNTRIES}", START_YEAR, "ImportGaz annuel (contrôle)"),
    Dataset("namq_10_gdp", f"Q.CP_MEUR.NSA.B1GQ.{GEO_COUNTRIES}", "2018-Q1", "PIB trimestriel"),
    Dataset("nama_10_gdp", f"A.CP_MEUR.B1GQ.{GEO_COUNTRIES}", START_YEAR, "PIB annuel (aides en % du PIB)"),
    Dataset("lc_lci_r2_q", f"Q.NSA.I20.B-S.D11.{GEO_COUNTRIES}", "2018-Q1", "Salaire : indice trimestriel"),
    # Pas de filtre géo : les Pays-Bas sont absents de ce jeu et un code inconnu fait échouer la requête
    Dataset("nama_10_fte", "A.EUR.", START_YEAR, "Salaire moyen annuel ETP (€)"),
)


def url_for(ds: Dataset) -> str:
    return f"{API}/{ds.code}/{ds.key}?startPeriod={ds.start}&format=SDMX-CSV"


def main() -> None:
    for ds in DATASETS:
        url = url_for(ds)
        content = fetch(url)
        check_csv(content, url, first_column="DATAFLOW")
        save(content, "eurostat", f"{ds.code}.csv")


if __name__ == "__main__":
    main()
