"""Pink Sheet (Banque mondiale) et change BCE → tables longues dans data/interim/markets/.

- pink_sheet.csv : (period, series, unit, value) pour les séries énergie utiles au projet.
  La période « 2022M08 » de la Banque mondiale est réécrite en « 2022-08 » (format, pas règle métier).
- ecb_fx.csv : (period, usd_per_eur).
Les conversions d'unités (USD/MMBtu → €/MWh) sont faites dans dbt, où elles sont testées.

Usage : uv run python -m scripts.extract_markets
"""

import csv
import re

import openpyxl

from scripts._http import RAW_DIR, ROOT

PINK_PATH = RAW_DIR / "markets" / "CMO-Historical-Data-Monthly.xlsx"
FX_PATH = RAW_DIR / "markets" / "ecb_exr_usd_eur_monthly.csv"
OUT_DIR = ROOT / "data" / "interim" / "markets"

PINK_SHEET = "Monthly Prices"
PINK_SERIES = ("Crude oil, Brent", "Natural gas, Europe", "Natural gas, US")
PERIOD = re.compile(r"^(\d{4})M(\d{2})$")
HEADER_SCAN_ROWS = 10


def extract_pink() -> int:
    ws = openpyxl.load_workbook(PINK_PATH, read_only=True, data_only=True)[PINK_SHEET]
    rows = list(ws.iter_rows(values_only=True))
    header_idx = next(i for i, r in enumerate(rows[:HEADER_SCAN_ROWS]) if r and "Crude oil, Brent" in r)
    header, units = rows[header_idx], rows[header_idx + 1]
    columns = {name: header.index(name) for name in PINK_SERIES}
    n = 0
    with (OUT_DIR / "pink_sheet.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(("period", "series", "unit", "value"))
        for row in rows[header_idx + 2:]:
            match = PERIOD.match(str(row[0] or ""))
            if match is None:
                continue
            period = f"{match.group(1)}-{match.group(2)}"
            for name, col in columns.items():
                value = row[col]
                if isinstance(value, (int, float)):
                    writer.writerow((period, name, str(units[col]).strip("()"), value))
                    n += 1
    return n


def extract_fx() -> int:
    n = 0
    with FX_PATH.open(encoding="utf-8", newline="") as fin, \
            (OUT_DIR / "ecb_fx.csv").open("w", encoding="utf-8", newline="") as fout:
        writer = csv.writer(fout)
        writer.writerow(("period", "usd_per_eur"))
        for row in csv.DictReader(fin):
            if row["OBS_VALUE"]:
                writer.writerow((row["TIME_PERIOD"], row["OBS_VALUE"]))
                n += 1
    return n


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"ok  markets/pink_sheet.csv {extract_pink():9d} lignes")
    print(f"ok  markets/ecb_fx.csv     {extract_fx():9d} lignes")


if __name__ == "__main__":
    main()
