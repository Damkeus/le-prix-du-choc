"""Vérifie les fichiers fournis à la main dans data/raw/manual/ (pas d'URL de téléchargement stable).

Usage : uv run python scripts/check_manual.py
Seul le fichier Bruegel est utilisé par le pipeline. Les autres fichiers déposés au départ sont
remplacés par des téléchargements scriptés (voir docs/donnees.md, § « Fichiers fournis »).
"""

from dataclasses import dataclass
from pathlib import Path

import openpyxl

from scripts._http import RAW_DIR, XLSX_MAGIC

MANUAL_DIR = RAW_DIR / "manual"


@dataclass(frozen=True)
class ManualFile:
    name: str
    origin: str
    required_sheets: tuple[str, ...]


BRUEGEL = ManualFile(
    name="aide_aux_consommateurs_par_pays.xlsx",
    origin=(
        "Bruegel, « National fiscal policy responses to the energy crisis » (Sgaravatti et al.), "
        "mise à jour couvrant 09/2021 → 01/2023 : https://www.bruegel.org/dataset/"
        "national-policies-shield-consumers-rising-energy-prices"
    ),
    required_sheets=("Index", "France", "Germany", "Italy", "Spain", "Poland"),
)


def check(file: ManualFile) -> Path:
    path = MANUAL_DIR / file.name
    if not path.exists():
        raise FileNotFoundError(f"Fichier manquant : {path}\nÀ télécharger depuis : {file.origin}")
    if not path.read_bytes()[:2] == XLSX_MAGIC:
        raise ValueError(f"{path.name} n'est pas un fichier xlsx valide")
    sheets = set(openpyxl.load_workbook(path, read_only=True).sheetnames)
    missing = [s for s in file.required_sheets if s not in sheets]
    if missing:
        raise ValueError(f"{path.name} : feuilles absentes {missing}")
    return path


def main() -> None:
    path = check(BRUEGEL)
    print(f"ok  manual/{path.name}")


if __name__ == "__main__":
    main()
