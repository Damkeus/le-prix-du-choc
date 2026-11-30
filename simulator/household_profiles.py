"""Profils types de ménages pour le simulateur : HYPOTHÈSES ÉCRITES, étiquetées « simulé ».

Il n'existe pas de structure de consommation publique, harmonisée et récente, par type de ménage et par pays.
Ces paniers partent des pondérations HICP moyennes de la zone euro, puis déplacent le poids selon une hypothèse
explicite (ex. pas de voiture → carburant à 0). Le « panier moyen du pays », lui, vient des données publiques
(pondérations HICP 2021 du pays, normalisées sur les 6 postes du simulateur).
"""

HOUSEHOLD_PROFILES: tuple[dict[str, object], ...] = (
    {
        "key": "rural_gaz",
        "nom": "Ménage rural chauffé au gaz",
        "label": "simulé",
        "hypothese": "Maison chauffée au gaz, deux voitures : plus de gaz et de carburant, moins de services.",
        "panier": {"alimentation": 22, "electricite": 5, "gaz": 9, "carburant": 10, "services": 34, "biens": 20},
    },
    {
        "key": "urbain_sans_voiture",
        "nom": "Urbain sans voiture",
        "label": "simulé",
        "hypothese": "Appartement en ville chauffé à l'électricité ou en réseau, transports en commun : "
                     "pas de carburant, beaucoup de services.",
        "panier": {"alimentation": 16, "electricite": 3, "gaz": 2, "carburant": 0, "services": 58, "biens": 21},
    },
    {
        "key": "famille",
        "nom": "Famille avec enfants",
        "label": "simulé",
        "hypothese": "Plus d'alimentation et de biens (équipement, habillement), une voiture.",
        "panier": {"alimentation": 24, "electricite": 4, "gaz": 4, "carburant": 7, "services": 38, "biens": 23},
    },
    {
        "key": "retraite",
        "nom": "Retraité",
        "label": "simulé",
        "hypothese": "Plus de temps au domicile (chauffage, électricité), peu de carburant, services de santé.",
        "panier": {"alimentation": 22, "electricite": 5, "gaz": 6, "carburant": 4, "services": 45, "biens": 18},
    },
)
