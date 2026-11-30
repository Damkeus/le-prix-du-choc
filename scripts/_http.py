"""Téléchargement HTTP commun : user-agent, délai, contrôle du type de fichier.

Un portail statistique renvoie souvent une page HTML (ou un message SOAP) avec un code 200
quand la requête est invalide : on vérifie donc la signature du contenu avant d'écrire sur le disque.
"""

from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
USER_AGENT = "energie-prix-ukraine-lab/0.1 (projet pedagogique, donnees publiques)"
TIMEOUT_S = 180

XLSX_MAGIC = b"PK"  # un .xlsx est une archive zip
XML_MAGIC = b"<?xml"


def fetch(url: str) -> bytes:
    response = requests.get(url, timeout=TIMEOUT_S, headers={"User-Agent": USER_AGENT})
    response.raise_for_status()
    return response.content


def check_csv(content: bytes, url: str, first_column: str) -> None:
    """Un CSV attendu doit commencer par l'en-tête connu (sinon : page d'erreur, XML de faute…)."""
    head = content[:200].decode("utf-8", errors="replace").lstrip("﻿")
    if not head.startswith(first_column):
        raise ValueError(f"{url} n'a pas renvoyé le CSV attendu (début : {head[:80]!r})")


def check_magic(content: bytes, url: str, magic: bytes) -> None:
    if not content.lstrip().startswith(magic):
        raise ValueError(f"{url} n'a pas renvoyé le format attendu (signature {magic!r} absente)")


def save(content: bytes, subdir: str, name: str) -> Path:
    target_dir = RAW_DIR / subdir
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / name
    target.write_bytes(content)
    print(f"ok  {subdir}/{name:38s} {len(content) / 1024:9.1f} Ko")
    return target
