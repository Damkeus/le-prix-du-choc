"""« Mon inflation ressentie et mon pouvoir d'achat » : contrat Python du simulateur.

Panier à 6 composantes, chacune suivie par un indice HICP du pays :
  alimentation → FOOD, electricite → CP0451, gaz → CP0452 (CP045 si absent), carburant → CP0722,
  services → SERV, biens → IGD_NNRG.
Méthode : panier FIXE (Laspeyres) de base décembre 2020 = 1 :
  L(t) = Σ part_i × I_i(t) / I_i(2020-12)
  inflation ressentie(t) = 100 × (L(t) / L(t−12) − 1) ; hausse cumulée(t) = 100 × (L(t) − 1).
Pouvoir d'achat (si un salaire est saisi) : le salaire de 2021 suit l'indice des salaires du pays
(moyenne annuelle, 2021 = 1) ; il est déflaté par L(t) rapporté à sa moyenne de 2021.

La même logique est réimplémentée en TypeScript (dashboard/src/lib/basket.ts) ; la parité est testée sur les
`reference_cases` de l'export.
"""

import json
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_EXPORT = ROOT / "data" / "exports" / "energy_prices.json"

COMPONENTS: dict[str, str] = {
    "alimentation": "FOOD",
    "electricite": "CP0451",
    "gaz": "CP0452",
    "carburant": "CP0722",
    "services": "SERV",
    "biens": "IGD_NNRG",
}
GAS_FALLBACK = "CP045"
BASE_PERIOD = "2020-12"
START_PERIOD = "2021-01"
SUM_TOLERANCE_PCT = 0.5
DECIMALS = 2


@dataclass(frozen=True)
class BasketData:
    periods: tuple[str, ...]
    countries: dict[str, dict[str, object]]
    profiles: dict[str, dict[str, object]]

    @classmethod
    def from_dict(cls, section: dict[str, object]) -> "BasketData":
        return cls(tuple(section["periodes"]), dict(section["pays"]),  # type: ignore[arg-type]
                   {p["key"]: p for p in section["profils_types"]})  # type: ignore[union-attr]

    @classmethod
    def load(cls, path: Path = DEFAULT_EXPORT) -> "BasketData":
        return cls.from_dict(json.loads(path.read_text(encoding="utf-8"))["simulateur"])


def _validate_country(code: object, data: BasketData, field: str) -> str:
    if not isinstance(code, str) or code not in data.countries:
        accepted = ", ".join(sorted(data.countries))
        raise ValueError(f"Pays inconnu pour « {field} » : {code!r}. Codes acceptés : {accepted}")
    return code


def _validate_basket(payload: dict[str, object], data: BasketData) -> dict[str, float]:
    basket = payload.get("panier")
    profile = payload.get("profil")
    if basket is None and profile is None:
        raise ValueError("Fournir un panier (« panier ») ou un profil type (« profil »)")
    if basket is None:
        if profile not in data.profiles:
            raise ValueError(f"Profil type inconnu : {profile!r}. Profils : {', '.join(data.profiles)}")
        basket = data.profiles[profile]["panier"]  # type: ignore[index]
    if not isinstance(basket, dict):
        raise ValueError("Le panier doit associer chaque poste à une part en %")
    unknown = sorted(set(basket) - set(COMPONENTS))
    if unknown:
        raise ValueError(f"Poste de panier inconnu : {unknown[0]!r}. Postes : {', '.join(COMPONENTS)}")
    shares: dict[str, float] = {}
    for key in COMPONENTS:
        value = basket.get(key, 0)
        if isinstance(value, bool) or not isinstance(value, int | float):
            raise ValueError(f"La part de « {key} » doit être un nombre")
        if value < 0:
            raise ValueError(f"La part de « {key} » ne peut pas être négative")
        shares[key] = float(value)
    total = sum(shares.values())
    if abs(total - 100) > SUM_TOLERANCE_PCT:
        raise ValueError(f"Les parts du panier doivent totaliser 100 % (total reçu : {round(total, 2)} %)")
    return {k: v / total for k, v in shares.items()}


def _code_for(key: str, country: dict[str, object]) -> str:
    indices = country["indices"]
    code = COMPONENTS[key]
    return GAS_FALLBACK if code not in indices else code  # type: ignore[operator]


def basket_index(shares: dict[str, float], country: dict[str, object], periods: tuple[str, ...]) -> list[float]:
    """L(t) pour chaque période, base 2020-12 = 1."""
    base = periods.index(BASE_PERIOD)
    indices: dict[str, list[float]] = country["indices"]  # type: ignore[assignment]
    out = [0.0] * len(periods)
    for key, share in shares.items():
        if share == 0:
            continue
        series = indices[_code_for(key, country)]
        for t in range(len(periods)):
            out[t] += share * series[t] / series[base]
    return out


def _felt(shares: dict[str, float], code: str, data: BasketData) -> dict[str, object]:
    country = data.countries[code]
    level = basket_index(shares, country, data.periods)
    official: list[float] = country["inflation_officielle"]  # type: ignore[assignment]
    start = data.periods.index(START_PERIOD)
    rows = []
    for t in range(start, len(data.periods)):
        felt = 100 * (level[t] / level[t - 12] - 1)
        rows.append({
            "periode": data.periods[t],
            "inflation_ressentie_pct": round(felt, DECIMALS),
            "inflation_officielle_pct": official[t],
            "ecart_pp": round(felt - official[t], DECIMALS),
            "hausse_cumulee_pct": round(100 * (level[t] - 1), DECIMALS),
        })
    peak = max(rows, key=lambda r: r["inflation_ressentie_pct"])
    return {"level": level, "rows": rows, "peak": peak}


def _purchasing_power(salary: float, level: list[float], country: dict[str, object],
                      periods: tuple[str, ...]) -> dict[str, object] | None:
    wage_index: dict[str, float] | None = country.get("salaire_indice_annuel")  # type: ignore[assignment]
    if not wage_index:
        return None
    start = periods.index(START_PERIOD)
    level_2021 = sum(level[start:start + 12]) / 12
    rows = []
    for t in range(start, len(periods)):
        nominal = salary * wage_index[periods[t][:4]]
        real = nominal / (level[t] / level_2021)
        rows.append({"periode": periods[t], "salaire_nominal_eur": round(nominal, DECIMALS),
                     "salaire_reel_eur_2021": round(real, DECIMALS)})
    worst = min(rows, key=lambda r: r["salaire_reel_eur_2021"])
    last = rows[-1]
    return {
        "salaire_2021_eur": salary,
        "salaire_nominal_fin_eur": last["salaire_nominal_eur"],
        "salaire_reel_fin_eur_2021": last["salaire_reel_eur_2021"],
        "ecart_reel_fin_pct": round(100 * (last["salaire_reel_eur_2021"] / salary - 1), DECIMALS),
        "pire_mois": worst["periode"],
        "ecart_reel_pire_pct": round(100 * (worst["salaire_reel_eur_2021"] / salary - 1), DECIMALS),
        "serie": rows,
    }


def simulate(payload: dict[str, object], data: BasketData | None = None) -> dict[str, object]:
    """Entrée : {"pays": "FR", "panier": {poste: part %} | "profil": clé, "salaire_mensuel_eur"?: nombre,
    "pays_comparaison"?: "DE"}. Sortie : voir docs/integration.md."""
    data = data or BasketData.load()
    if not isinstance(payload, dict):
        raise ValueError("L'entrée doit être un objet")
    code = _validate_country(payload.get("pays"), data, "pays")
    shares = _validate_basket(payload, data)
    salary = payload.get("salaire_mensuel_eur")
    if salary is not None and (isinstance(salary, bool) or not isinstance(salary, int | float) or salary <= 0):
        raise ValueError("Le salaire mensuel doit être un nombre strictement positif")
    compare = payload.get("pays_comparaison")
    if compare is not None:
        compare = _validate_country(compare, data, "pays_comparaison")

    felt = _felt(shares, code, data)
    rows = felt["rows"]
    result: dict[str, object] = {
        "pays": code,
        "panier": {k: round(100 * v, DECIMALS) for k, v in shares.items()},
        "serie": rows,
        "pic": {"periode": felt["peak"]["periode"], "inflation_ressentie_pct": felt["peak"]["inflation_ressentie_pct"]},
        "ecart_moyen_pp": round(sum(r["ecart_pp"] for r in rows) / len(rows), DECIMALS),
        "hausse_cumulee_pct": rows[-1]["hausse_cumulee_pct"],
    }
    if salary is not None:
        power = _purchasing_power(float(salary), felt["level"], data.countries[code], data.periods)
        result["pouvoir_achat"] = power
        if power is None:
            result["pouvoir_achat_indisponible"] = "Pas d'indice des salaires publié pour ce pays (Eurostat)."
    if compare is not None:
        other = _felt(shares, compare, data)
        result["comparaison"] = {
            "pays": compare,
            "pic": {"periode": other["peak"]["periode"],
                    "inflation_ressentie_pct": other["peak"]["inflation_ressentie_pct"]},
            "hausse_cumulee_pct": other["rows"][-1]["hausse_cumulee_pct"],
            "ecart_hausse_cumulee_pp": round(rows[-1]["hausse_cumulee_pct"] - other["rows"][-1]["hausse_cumulee_pct"],
                                             DECIMALS),
        }
    return result
