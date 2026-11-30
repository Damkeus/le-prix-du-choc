"""Met les fichiers Eurostat (SDMX-CSV) en tables longues homogènes dans data/interim/eurostat/.

Une ligne = une observation : (dimensions…, period, value, flag). On retire seulement les colonnes
techniques (DATAFLOW, LAST UPDATE, CONF_STATUS) et les observations vides.
Aucune règle métier ici : filtres de pays, de postes et de fenêtre sont faits dans dbt (staging).

Usage : uv run python -m scripts.extract_eurostat
"""

import csv
from pathlib import Path

from scripts._http import RAW_DIR, ROOT

SRC_DIR = RAW_DIR / "eurostat"
OUT_DIR = ROOT / "data" / "interim" / "eurostat"
DROPPED = {"DATAFLOW", "LAST UPDATE", "CONF_STATUS"}
RENAMED = {"TIME_PERIOD": "period", "OBS_VALUE": "value", "OBS_FLAG": "flag"}


def extract(src: Path, out: Path) -> int:
    with src.open(encoding="utf-8", newline="") as fin, out.open("w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        fields = [RENAMED.get(f, f) for f in reader.fieldnames or [] if f not in DROPPED]
        writer = csv.DictWriter(fout, fieldnames=fields)
        writer.writeheader()
        n = 0
        for row in reader:
            if not row["OBS_VALUE"]:
                continue
            writer.writerow({RENAMED.get(k, k): v for k, v in row.items() if k not in DROPPED})
            n += 1
    return n


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sources = sorted(SRC_DIR.glob("*.csv"))
    if not sources:
        raise FileNotFoundError(f"Aucun fichier dans {SRC_DIR} : lancer scripts.download_eurostat")
    for src in sources:
        n = extract(src, OUT_DIR / src.name)
        print(f"ok  eurostat/{src.name:28s} {n:9d} lignes")


if __name__ == "__main__":
    main()
