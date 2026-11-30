"""Le contrat JSON : structure, cohérence interne et reproductibilité des cas de référence."""

import json
from pathlib import Path

import pytest

from simulator.basket import BasketData, simulate

EXPORT = Path(__file__).resolve().parent.parent / "data" / "exports" / "energy_prices.json"
DATA = json.loads(EXPORT.read_text(encoding="utf-8"))

EXPECTED_KEYS = {
    "meta", "pays", "postes", "evenements", "marche_energie", "mix_electrique_2021", "panel_prix", "contributions",
    "dependance", "transmission", "asymetrie", "aides", "profils", "soutien_ukraine", "simulateur",
    "reference_cases", "a_retenir",
}


def test_schema_has_all_sections_and_a_version() -> None:
    assert EXPECTED_KEYS <= set(DATA)
    assert DATA["meta"]["schema_version"] == 1


@pytest.mark.parametrize("case", DATA["reference_cases"], ids=lambda c: c["payload"]["pays"])
def test_reference_cases_are_reproducible(case: dict[str, object]) -> None:
    data = BasketData.from_dict(DATA["simulateur"])
    assert simulate(case["payload"], data) == case["attendu"]


def test_contributions_add_up_to_published_inflation() -> None:
    contrib = DATA["contributions"]
    for zone, series in contrib["series"].items():
        for t in range(len(contrib["periodes"])):
            total = sum(series[p][t] for p in contrib["postes"])
            assert total == pytest.approx(series["publie"][t], abs=0.15), (zone, contrib["periodes"][t])


def test_every_hypothesis_has_a_status() -> None:
    statuses = [DATA["dependance"]["h1"], DATA["dependance"]["h2"], DATA["transmission"], DATA["aides"],
                DATA["soutien_ukraine"]]
    assert all(s["statut"] for s in statuses)


def test_profiles_cover_the_27_countries() -> None:
    assigned = [p["code_pays"] for p in DATA["profils"]["pays"]]
    assert len(assigned) == len(set(assigned)) == 27
    assert sum(p["taille"] for p in DATA["profils"]["profils"]) == 27


def test_key_messages_are_generated_from_numbers() -> None:
    messages = DATA["a_retenir"]
    head = messages["chiffres_cles"]
    peak = max(r["prix_ttf_eur_mwh"] for r in DATA["marche_energie"])
    assert head["pic_ttf_eur_mwh"] == pytest.approx(peak, abs=0.05)
    assert all(isinstance(v, str) and v for k, v in messages.items() if k != "chiffres_cles")
