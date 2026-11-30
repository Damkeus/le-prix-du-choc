"""Lecture des marts dbt (tables matérialisées) et petits outils statistiques partagés."""

from dataclasses import dataclass
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
from scipy import stats

ROOT = Path(__file__).resolve().parent.parent
WAREHOUSE = ROOT / "data" / "warehouse.duckdb"

WINDOW_START, WINDOW_END = "2021-01", "2024-12"
FOCUS = ("FR", "DE", "IT", "ES", "PL")
EURO_AREA = "EA20"


def query(sql: str) -> pd.DataFrame:
    """Exécute une requête en lecture seule sur l'entrepôt (marts et core sont des tables)."""
    if not WAREHOUSE.exists():
        raise FileNotFoundError(f"{WAREHOUSE} absent : lancer `dbt build` d'abord")
    with duckdb.connect(str(WAREHOUSE), read_only=True) as con:
        return con.sql(sql).df()


@dataclass(frozen=True)
class Association:
    """Lien entre deux variables sur un nuage de pays : Spearman (robuste) et pente OLS (lisible)."""

    n: int
    spearman_rho: float
    spearman_p: float
    slope: float
    intercept: float
    r2: float

    def as_dict(self) -> dict[str, float | int]:
        return {
            "n": self.n,
            "spearman_rho": round(self.spearman_rho, 3),
            "spearman_p": round(self.spearman_p, 4),
            "slope": round(self.slope, 4),
            "intercept": round(self.intercept, 3),
            "r2": round(self.r2, 3),
        }


def associate(x: pd.Series, y: pd.Series) -> Association:
    mask = x.notna() & y.notna()
    xs, ys = x[mask].to_numpy(float), y[mask].to_numpy(float)
    if len(xs) < 5:
        raise ValueError(f"Trop peu de points pour une association ({len(xs)})")
    rho, p = stats.spearmanr(xs, ys)
    fit = stats.linregress(xs, ys)
    return Association(len(xs), float(rho), float(p), float(fit.slope), float(fit.intercept),
                       float(fit.rvalue**2))


def outliers(df: pd.DataFrame, x: str, y: str, assoc: Association, top: int = 3) -> list[dict[str, object]]:
    """Pays les plus éloignés de la droite : résidus standardisés, triés par valeur absolue."""
    sub = df.dropna(subset=[x, y])
    resid = sub[y] - (assoc.intercept + assoc.slope * sub[x])
    z = (resid - resid.mean()) / resid.std(ddof=1)
    idx = z.abs().sort_values(ascending=False).index[:top]
    return [
        {"code_pays": sub.at[i, "code_pays"], "residu_std": round(float(z[i]), 2),
         "au_dessus": bool(z[i] > 0)}
        for i in idx
    ]


def verdict(rho: float, p: float, expected_sign: int, alpha: float = 0.05) -> str:
    """Statut d'hypothèse : « soutenue », « contredite » ou « non concluante » (seuil 5 %)."""
    if p >= alpha or np.isnan(p):
        return "non concluante"
    return "soutenue" if np.sign(rho) == expected_sign else "contredite"
