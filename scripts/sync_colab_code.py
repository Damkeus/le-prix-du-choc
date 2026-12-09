"""Régénère dashboard/src/data/analysisCode.ts à partir de analysis/*.py (code affiché dans les bulles du site)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODULES = {"dependance": "dependency", "transmission": "transmission", "asymetrie": "asymmetry",
           "aides": "aids", "profils": "profiles", "ukraine": "ukraine"}

lines = ["/**", " * Code réel des analyses d'origine (dépôt : analysis/*.py), copié tel quel pour les bulles « Colab ».",
         " * Fichier généré : ne pas modifier à la main. Régénérer avec `python3 scripts/sync_colab_code.py`.", " */",
         "export const ANALYSIS_CODE = {"]
for key, module in MODULES.items():
    source = (ROOT / "analysis" / f"{module}.py").read_text(encoding="utf-8")
    lines.append(f"  {key}: {json.dumps(source, ensure_ascii=False)},")
lines.append("} as const;")
(ROOT / "dashboard/src/data/analysisCode.ts").write_text("\n".join(lines) + "\n", encoding="utf-8")
