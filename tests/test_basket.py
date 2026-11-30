"""Simulateur « inflation ressentie » : contrat, validation et propriétés du panier fixe."""

import pytest

from simulator.basket import COMPONENTS, BasketData, simulate

DATA = BasketData.load()
FULL_FOOD = {"alimentation": 100}


def test_single_component_basket_tracks_its_index() -> None:
    """Un panier 100 % alimentation a exactement l'inflation de l'indice FOOD du pays."""
    out = simulate({"pays": "FR", "panier": FULL_FOOD}, DATA)
    food = DATA.countries["FR"]["indices"]["FOOD"]
    periods = DATA.periods
    t, base = periods.index("2024-12"), periods.index("2020-12")
    assert out["hausse_cumulee_pct"] == pytest.approx(100 * (food[t] / food[base] - 1), abs=0.01)
    assert len(out["serie"]) == 48
    assert out["serie"][0]["periode"] == "2021-01"


def test_profile_and_explicit_basket_give_the_same_result() -> None:
    profile = DATA.profiles["famille"]
    a = simulate({"pays": "IT", "profil": "famille"}, DATA)
    b = simulate({"pays": "IT", "panier": profile["panier"]}, DATA)
    assert a == b


def test_gap_is_felt_minus_official() -> None:
    out = simulate({"pays": "DE", "profil": "rural_gaz"}, DATA)
    for row in out["serie"]:
        assert row["ecart_pp"] == pytest.approx(row["inflation_ressentie_pct"] - row["inflation_officielle_pct"],
                                                abs=0.011)


def test_peak_is_the_maximum_of_the_series() -> None:
    out = simulate({"pays": "PL", "profil": "retraite"}, DATA)
    assert out["pic"]["inflation_ressentie_pct"] == max(r["inflation_ressentie_pct"] for r in out["serie"])


def test_purchasing_power_block_when_salary_is_given() -> None:
    out = simulate({"pays": "ES", "profil": "famille", "salaire_mensuel_eur": 1800}, DATA)
    power = out["pouvoir_achat"]
    assert power["salaire_2021_eur"] == 1800
    assert power["ecart_reel_pire_pct"] <= power["ecart_reel_fin_pct"]
    assert "pouvoir_achat" not in simulate({"pays": "ES", "profil": "famille"}, DATA)


def test_country_without_wage_index_explains_why() -> None:
    out = simulate({"pays": "SE", "profil": "famille", "salaire_mensuel_eur": 3000}, DATA)
    assert out["pouvoir_achat"] is None
    assert "indice des salaires" in out["pouvoir_achat_indisponible"]


def test_finland_gas_falls_back_to_cp045() -> None:
    assert DATA.countries["FI"]["substitution_gaz"] == "CP045"
    out = simulate({"pays": "FI", "panier": {"gaz": 100}}, DATA)
    assert out["hausse_cumulee_pct"] > 0


def test_comparison_with_another_country() -> None:
    out = simulate({"pays": "FR", "profil": "rural_gaz", "pays_comparaison": "DE"}, DATA)
    comp = out["comparaison"]
    assert comp["pays"] == "DE"
    assert comp["ecart_hausse_cumulee_pp"] == pytest.approx(out["hausse_cumulee_pct"] - comp["hausse_cumulee_pct"],
                                                            abs=0.011)


def test_country_average_basket_sums_to_100() -> None:
    for code, country in DATA.countries.items():
        assert sum(country["panier_moyen"].values()) == pytest.approx(100, abs=0.5), code
        assert set(country["panier_moyen"]) == set(COMPONENTS)


@pytest.mark.parametrize(
    ("payload", "message"),
    [
        ({"pays": "XX", "panier": FULL_FOOD}, "Pays inconnu"),
        ({"pays": "FR"}, "Fournir un panier"),
        ({"pays": "FR", "profil": "astronaute"}, "Profil type inconnu"),
        ({"pays": "FR", "panier": {"alimentation": 120, "gaz": -20}}, "négative"),
        ({"pays": "FR", "panier": {"alimentation": 50}}, "totaliser 100"),
        ({"pays": "FR", "panier": {"loisirs": 100}}, "Poste de panier inconnu"),
        ({"pays": "FR", "panier": {"alimentation": "100"}}, "doit être un nombre"),
        ({"pays": "FR", "panier": FULL_FOOD, "salaire_mensuel_eur": 0}, "strictement positif"),
        ({"pays": "FR", "panier": FULL_FOOD, "pays_comparaison": "US"}, "pays_comparaison"),
    ],
)
def test_invalid_payloads_raise_french_errors(payload: dict[str, object], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        simulate(payload, DATA)
