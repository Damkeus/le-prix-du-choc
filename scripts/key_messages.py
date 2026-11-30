"""Phrases « À retenir » et chiffres clés, construites à partir de l'export (aucun chiffre saisi à la main)."""

from collections.abc import Mapping, Sequence

SIGNIFICANCE = 0.05


def fr(x: float | None, decimals: int = 1) -> str:
    """Nombre au format français : virgule décimale, espace fine insécable pour les milliers."""
    if x is None:
        return "n.d."
    text = f"{x:,.{decimals}f}".replace(",", " ").replace(".", ",")
    return text.replace("-", "−")


MONTHS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
          "novembre", "décembre")


def month(period: str) -> str:
    """« 2022-08 » → « août 2022 »."""
    return f"{MONTHS[int(period[5:7]) - 1]} {period[:4]}"


def link(assoc: Mapping[str, float]) -> str:
    rho, p = assoc["spearman_rho"], assoc["spearman_p"]
    if p >= SIGNIFICANCE:
        return f"pas de lien net (ρ = {fr(rho, 2)}, p = {fr(p, 2)})"
    sens = "un lien positif" if rho > 0 else "un lien négatif"
    return f"{sens} (ρ = {fr(rho, 2)}, p = {fr(p, 3)})"


def lag_text(rows: Sequence[Mapping[str, object]], poste: str) -> str:
    row = _series(rows, "EA20", poste)
    return f"{row['k_star']} mois ou plus" if row["k_star_au_bord"] else f"{row['k_star']} mois"


def _series(rows: Sequence[Mapping[str, object]], zone: str, poste: str) -> Mapping[str, object]:
    return next(r for r in rows if r["zone"] == zone and r["code_coicop"] == poste)


def headline(export: Mapping[str, object]) -> dict[str, object]:
    market = export["marche_energie"]
    peak_ttf = max(market, key=lambda r: r["prix_ttf_eur_mwh"])
    ref = [r["prix_ttf_eur_mwh"] for r in market if "2019-01" <= r["periode"] <= "2020-12"]
    panel = export["panel_prix"]
    ea = panel["series"]["EA20"]["CP00"]["taux_annuel"]
    i = max(range(len(ea)), key=lambda j: ea[j] if ea[j] is not None else float("-inf"))
    return {
        "pic_ttf_eur_mwh": round(peak_ttf["prix_ttf_eur_mwh"], 1),
        "pic_ttf_periode": peak_ttf["periode"],
        "ttf_reference_eur_mwh": round(sum(ref) / len(ref), 1),
        "multiplicateur_ttf": round(peak_ttf["prix_ttf_eur_mwh"] / (sum(ref) / len(ref)), 1),
        "pic_inflation_zone_euro_pct": ea[i],
        "pic_inflation_zone_euro_periode": panel["periodes"][i],
    }


def key_messages(export: Mapping[str, object]) -> dict[str, object]:
    dep, tr, asy = export["dependance"], export["transmission"], export["asymetrie"]
    aid, prof, ukr = export["aides"], export["profils"], export["soutien_ukraine"]
    h1, h2 = dep["h1"], dep["h2"]
    sec, euro = h1["issues_secondaires"], h1["issues_secondaires_zone_euro"]
    lag = {p: lag_text(tr["series"], p) for p in ("CP0452", "CP0451", "NRG", "FOOD", "SERV")}
    rows = asy["series"]
    erased = {p: _series(rows, "EA20" if p != "TTF" else "marche", p)["part_hausse_effacee_pct"]
              for p in ("TTF", "NRG", "FOOD", "SERV")}
    shares = [p["aides_menages_pct_pib"] for p in aid["pays"] if p["aides_menages_pct_pib"] is not None]
    head = headline(export)
    return {
        "chiffres_cles": head,
        "choc": f"Le prix du gaz européen (TTF) a culminé à {fr(head['pic_ttf_eur_mwh'], 0)} €/MWh "
                f"({month(head['pic_ttf_periode'])}), {fr(head['multiplicateur_ttf'])} fois sa moyenne 2019-2020 ; "
                f"l'inflation de la zone euro a atteint {fr(head['pic_inflation_zone_euro_pct'])} % "
                f"({month(head['pic_inflation_zone_euro_periode'])}).",
        "h1": f"Sur {h1['principal']['n']} pays, la part de gaz russe en 2021 et le pic d'inflation énergie : "
              f"{link(h1['principal'])}. Avec l'inflation totale : {link(sec['pic_inflation_totale_pct'])} ; "
              f"avec la durée au-dessus de 5 % : {link(sec['duree_au_dessus_5pct_mois'])}. Dans la seule zone "
              f"euro, ce dernier lien devient : {link(euro['duree_au_dessus_5pct_mois'])}.",
        "h2": f"Part fossile du mix électrique et pic du prix de l'électricité au détail : {link(h2['principal'])}.",
        "h3": f"Zone euro : le gaz au détail suit le TTF avec {lag['CP0452']} de décalage, l'électricité "
              f"{lag['CP0451']}, l'énergie {lag['NRG']} ; pour l'alimentation, {lag['FOOD']}, et pour les "
              f"services, {lag['SERV']} (l'analyse s'arrête à 12 mois).",
        "asymetrie": f"Le TTF a effacé {fr(erased['TTF'], 0)} % de sa hausse, l'énergie au détail "
                     f"{fr(erased['NRG'], 0)} %, l'alimentation {fr(erased['FOOD'], 0)} % et les services "
                     f"{fr(erased['SERV'], 0)} % : les prix montent en fusée et ne redescendent pas.",
        "h4": f"Aides aux ménages de {fr(min(shares), 1)} à {fr(max(shares), 1)} % du PIB (planchers) ; avec le "
              f"pic d'inflation énergie : {link(aid['aides_vs_pic_energie'])}. Le salaire réel est passé sous "
              f"son niveau de 2021 dans {aid['pays_avec_baisse_salaire_reel']} pays sur "
              f"{aid['pays_couverts_salaire']}.",
        "profils": f"{prof['k']} profils de pays (lecture structurée de 27 pays) : "
                   + " ; ".join(f"{p['nom']} ({', '.join(p['pays'])})" for p in prof["profils"]) + ".",
        "h5": f"Soutien bilatéral à l'Ukraine (% du PIB) et dépendance au gaz russe : {link(ukr['association'])}.",
    }
