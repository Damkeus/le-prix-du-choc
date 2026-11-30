"""Autres sources publiques → data/raw/{insee,ember,kiel}/.

Usage : uv run python scripts/download_others.py
- INSEE (BDM, SDMX) : IPC base 2015, ensemble des ménages, France, ensemble (idbank 001759970),
  pour le croisement IPC INSEE ↔ HICP Eurostat. Série « arrêtée » en 2026 (passage en base 2025),
  mais complète sur 2018-2024.
- Ember : données annuelles d'électricité, format long (génération par source, TWh et %).
- Kiel Institute : Ukraine Support Tracker (xlsx). L'URL change à chaque version : on la lit sur la page.

La base Bruegel des aides publiques n'a pas d'URL de téléchargement stable : elle est fournie à la main
(data/raw/manual/) et contrôlée par scripts/check_manual.py.
"""

import re

from scripts._http import RAW_DIR, XLSX_MAGIC, XML_MAGIC, check_csv, check_magic, fetch, save

INSEE_IDBANKS = {"001759970": "ipc_ensemble_base2015"}
INSEE_URL = "https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/{idbank}?startPeriod=2018-01"

# L'ancienne URL (storage.googleapis.com/.../yearly_full_release_long_format.csv) renvoie désormais
# un avis de déménagement avec un code 200 : le contrôle d'en-tête l'a détecté.
EMBER_URL = "https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv"

KIEL_HOST = "https://www.ifw-kiel.de"
KIEL_PAGE = f"{KIEL_HOST}/topics/war-against-ukraine/ukraine-support-tracker/"
KIEL_PATTERN = re.compile(r'href="([^"]*Ukraine_Support_Tracker[^"]*\.xlsx)"')


def download_insee() -> None:
    for idbank, name in INSEE_IDBANKS.items():
        url = INSEE_URL.format(idbank=idbank)
        content = fetch(url)
        check_magic(content, url, XML_MAGIC)
        save(content, "insee", f"{name}_{idbank}.xml")


def download_ember() -> None:
    content = fetch(EMBER_URL)
    check_csv(content, EMBER_URL, first_column="Area")
    save(content, "ember", "release_generation_yearly_global.csv")


def download_kiel() -> None:
    page = fetch(KIEL_PAGE).decode("utf-8", errors="replace")
    match = KIEL_PATTERN.search(page)
    if match is None:
        raise ValueError(f"Lien du fichier Kiel introuvable sur {KIEL_PAGE}")
    href = match.group(1)
    url = href if href.startswith("http") else f"{KIEL_HOST}{href}"
    content = fetch(url)
    check_magic(content, url, XLSX_MAGIC)
    save(content, "kiel", "Ukraine_Support_Tracker.xlsx")
    release = url.rsplit("/", 1)[-1]
    (RAW_DIR / "kiel" / "VERSION.txt").write_text(release, encoding="utf-8")  # tracée dans l'export
    print(f"    version Kiel : {release}")


def main() -> None:
    download_insee()
    download_ember()
    download_kiel()


if __name__ == "__main__":
    main()
