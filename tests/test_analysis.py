"""Briques statistiques des analyses, sur des données synthétiques dont on connaît la réponse."""

import numpy as np
import pandas as pd
import pytest

from analysis._data import associate, verdict
from analysis.asymmetry import rocket_feather
from analysis.profiles import FEATURES, PROFILE_RULES, choose_k, name_clusters, nearest
from analysis.transmission import best_lag, lagged_correlations


def monthly(values: list[float] | np.ndarray, start: str = "2019-01") -> pd.Series:
    idx = [p.strftime("%Y-%m") for p in pd.period_range(start, periods=len(values), freq="M")]
    return pd.Series(values, index=idx, dtype=float)


def test_associate_detects_a_monotone_link() -> None:
    x = pd.Series(range(10), dtype=float)
    a = associate(x, 2 * x + 1)
    assert a.spearman_rho == pytest.approx(1)
    assert a.slope == pytest.approx(2)
    assert verdict(a.spearman_rho, a.spearman_p, expected_sign=+1) == "soutenue"
    assert verdict(a.spearman_rho, a.spearman_p, expected_sign=-1) == "contredite"


def test_associate_refuses_too_few_points() -> None:
    with pytest.raises(ValueError, match="Trop peu"):
        associate(pd.Series([1.0, 2.0, 3.0]), pd.Series([1.0, 2.0, 3.0]))


def test_lagged_correlation_recovers_a_known_delay() -> None:
    rng = np.random.default_rng(0)
    driver = monthly(rng.normal(size=72).cumsum())
    response = driver.shift(5)  # la réponse reproduit le moteur avec 5 mois de retard
    k, corr = best_lag(lagged_correlations(driver, response))
    assert k == 5
    assert corr == pytest.approx(1)


def test_rocket_feather_on_a_spike_that_partly_reverts() -> None:
    series = monthly([100, 110, 120, 130, 125, 120, 115], start="2021-01")
    out = rocket_feather(series)
    assert out["date_pic"] == "2021-04"
    assert out["hausse_pct"] == pytest.approx(30)
    assert out["part_hausse_effacee_pct"] == pytest.approx(50)
    assert not out["cliquet"]


def test_rocket_feather_flags_a_ratchet_when_peak_is_last() -> None:
    out = rocket_feather(monthly([100, 101, 103, 106], start="2021-01"))
    assert out["cliquet"]
    assert out["part_hausse_effacee_pct"] == 0


def test_choose_k_prefers_larger_k_within_tolerance() -> None:
    scan = [{"k": 2, "silhouette": 0.40}, {"k": 3, "silhouette": 0.30}, {"k": 4, "silhouette": 0.31},
            {"k": 5, "silhouette": 0.295}, {"k": 6, "silhouette": 0.50}]
    assert choose_k(scan) == 5  # k = 2 et 6 hors bornes ; 0.295 est à 0.02 du maximum autorisé (0.31)


def test_cluster_names_follow_centroid_profiles() -> None:
    gas = np.zeros(len(FEATURES))
    gas[FEATURES.index("part_gaz_russe_2021_pct")] = 2.0
    gas[FEATURES.index("creux_salaire_reel_pct")] = -2.0
    clean = np.zeros(len(FEATURES))
    clean[FEATURES.index("part_fossile_2021_pct")] = -2.0
    names = name_clusters(np.vstack([gas, clean]))
    assert names == ["gaz_russe_salaires_en_recul", "bas_carbone_protege"]
    assert set(names) <= set(PROFILE_RULES)


def test_nearest_centroid_ignores_missing_features() -> None:
    centroids = np.array([[0.0, 0.0], [5.0, 5.0]])
    assert nearest(np.array([np.nan, 4.5]), centroids) == 1
