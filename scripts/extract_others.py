"""INSEE, Ember, Kiel et Bruegel → tables longues dans data/interim/.

- insee/ipc_fr.csv            : (idbank, period, value)
- ember/generation.csv        : colonnes utiles du fichier Ember, toutes zones (filtre dans dbt)
- kiel/country_summary.csv    : (country, column_index, column_label, unit, value) — feuille « Country Summary (€) »
- bruegel/measures.csv        : une ligne par ligne de tableau, cellules en texte brut (aucune interprétation :
                                budgets « 8.4 bn to 10 bn », dates « NaN »… sont décodés dans dbt)

Usage : uv run python -m scripts.extract_others
"""

import csv
import re
from collections.abc import Iterable, Sequence
from datetime import datetime
from pathlib import Path

import openpyxl

from scripts._http import RAW_DIR, ROOT

INTERIM = ROOT / "data" / "interim"

INSEE_OBS = re.compile(r'TIME_PERIOD="([\d-]+)"\s+OBS_VALUE="([-\d.]+)"')
INSEE_FILE = re.compile(r"_(\d{9})\.xml$")

EMBER_COLUMNS = (
    "Area", "ISO 3 code", "Year", "Area type", "Electricity source", "Is aggregated source",
    "Generation (TWh)", "Share of generation (%)", "EU member",
)

KIEL_SHEET = "Country Summary (€)"
KIEL_HEADER = "Country"  # cellule qui ouvre la ligne d'en-tête ; la ligne suivante porte les unités
KIEL_HEADER_SCAN_ROWS = 20

BRUEGEL_FIRST_SHEET = 2  # les deux premières feuilles sont « Index » et « Methodology »
BRUEGEL_HEADER = "Measure"
BRUEGEL_WIDTH = 13


def write_csv(path: Path, header: Sequence[str], rows: Iterable[Sequence[object]]) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(header)
        for row in rows:
            writer.writerow(row)
            n += 1
    print(f"ok  {path.relative_to(INTERIM)!s:32s} {n:9d} lignes")
    return n


def insee_rows() -> Iterable[tuple[str, str, str]]:
    for path in sorted((RAW_DIR / "insee").glob("*.xml")):
        idbank = INSEE_FILE.search(path.name).group(1)  # type: ignore[union-attr]
        for period, value in INSEE_OBS.findall(path.read_text(encoding="utf-8")):
            yield idbank, period, value


def ember_rows() -> Iterable[list[str]]:
    path = RAW_DIR / "ember" / "release_generation_yearly_global.csv"
    with path.open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            yield [row[c] for c in EMBER_COLUMNS]


def kiel_rows() -> Iterable[tuple[object, ...]]:
    ws = openpyxl.load_workbook(RAW_DIR / "kiel" / "Ukraine_Support_Tracker.xlsx", read_only=True,
                                data_only=True)[KIEL_SHEET]
    rows = list(ws.iter_rows(values_only=True))
    # Le tableau ne commence pas forcément en colonne A : on cherche la cellule « Country »
    h_row, h_col = next((i, r.index(KIEL_HEADER)) for i, r in enumerate(rows[:KIEL_HEADER_SCAN_ROWS])
                        if KIEL_HEADER in r)
    header, units = rows[h_row], rows[h_row + 1]
    for row in rows[h_row + 2:]:
        country = row[h_col]
        if not isinstance(country, str) or not country.strip():
            continue
        for idx in range(h_col + 1, len(header)):
            if header[idx] is not None and isinstance(row[idx], (int, float)):
                yield country.strip(), idx, str(header[idx]).strip(), str(units[idx]).strip(), row[idx]


def cell_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.strftime("%d/%m/%Y")
    return str(value).strip()


def bruegel_rows() -> Iterable[list[object]]:
    wb = openpyxl.load_workbook(RAW_DIR / "manual" / "aide_aux_consommateurs_par_pays.xlsx",
                                read_only=True, data_only=True)
    for sheet in wb.sheetnames[BRUEGEL_FIRST_SHEET:]:
        rows = list(wb[sheet].iter_rows(values_only=True))
        start = next(i for i, r in enumerate(rows) if r and cell_text(r[0]) == BRUEGEL_HEADER) + 1
        for line, row in enumerate(rows[start:], start=start + 1):
            cells = [cell_text(c) for c in row[:BRUEGEL_WIDTH]]
            cells += [""] * (BRUEGEL_WIDTH - len(cells))
            if any(cells):
                yield [sheet, line, *cells]


def main() -> None:
    write_csv(INTERIM / "insee" / "ipc_fr.csv", ("idbank", "period", "value"), insee_rows())
    write_csv(INTERIM / "ember" / "generation.csv", EMBER_COLUMNS, ember_rows())
    write_csv(INTERIM / "kiel" / "country_summary.csv",
              ("country", "column_index", "column_label", "unit", "value"), kiel_rows())
    write_csv(INTERIM / "bruegel" / "measures.csv",
              ("sheet", "line", "measure", "hh", "firms", "targeted", "price", "income", "utilities",
               "budget_raw", "start_raw", "end_raw", "announcement_raw", "source_1", "source_2"),
              bruegel_rows())


if __name__ == "__main__":
    main()
