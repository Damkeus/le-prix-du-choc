"""Marchés de l'énergie et change : Pink Sheet (Banque mondiale) et EUR/USD (BCE) → data/raw/markets/.

Usage : uv run python scripts/download_markets.py
- Pink Sheet mensuelle : « Natural gas, Europe » (TTF, USD/MMBtu) et « Crude oil, Brent » (USD/bbl).
  L'URL du fichier change à chaque publication : on la lit sur la page de la Banque mondiale,
  avec une URL de repli connue.
- BCE : taux de change de référence USD pour 1 EUR, moyenne mensuelle (EXR.M.USD.EUR.SP00.A).
"""

import re

from scripts._http import XLSX_MAGIC, check_csv, check_magic, fetch, save

PINK_PAGE = "https://www.worldbank.org/en/research/commodity-markets"
PINK_FALLBACK = (
    "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/"
    "CMO-Historical-Data-Monthly.xlsx"
)
PINK_PATTERN = re.compile(r"https?://[^\"']*CMO-Historical-Data-Monthly\.xlsx")

ECB_URL = (
    "https://data-api.ecb.europa.eu/service/data/EXR/M.USD.EUR.SP00.A"
    "?startPeriod=2018-01&format=csvdata"
)


def pink_sheet_url() -> str:
    page = fetch(PINK_PAGE).decode("utf-8", errors="replace")
    match = PINK_PATTERN.search(page)
    return match.group(0) if match else PINK_FALLBACK


def main() -> None:
    url = pink_sheet_url()
    content = fetch(url)
    check_magic(content, url, XLSX_MAGIC)
    save(content, "markets", "CMO-Historical-Data-Monthly.xlsx")

    content = fetch(ECB_URL)
    check_csv(content, ECB_URL, first_column="KEY")
    save(content, "markets", "ecb_exr_usd_eur_monthly.csv")


if __name__ == "__main__":
    main()
