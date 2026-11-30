# Contrat d'intégration

> Ce document décrit ce qu'un autre produit (ou le dashboard, ou la vidéo) peut lire et appeler **sans copier ce dépôt** : un fichier JSON statique et une fonction pure, implémentée deux fois.

## 1. Export statique

Fichier : `data/exports/energy_prices.json` (copie servie par le dashboard à `/data/energy_prices.json`).
Il est régénéré par `scripts/export_energy_prices.py` après `dbt build`. Version du schéma : `meta.schema_version = 1`. Toute modification incompatible incrémente cette version ; le dashboard refuse un fichier d'une autre version (`useEnergyData.ts`).

| Clé | Contenu |
|---|---|
| `meta` | version du schéma, date de génération, fenêtre, pays du récit, sources, avertissement causalité |
| `pays`, `postes`, `sources_elec` | dimensions : codes, libellés, zone euro, origine du gaz masquée, centre géographique ; pondération UE 2021 des postes |
| `evenements` | chronologie sourcée du conflit (date, libellé, catégorie, source) |
| `marche_energie` | par mois : TTF en €/MWh, Brent en €/baril, change, indices base 2019-2020 = 100, événements du mois |
| `mix_electrique_2021` | pays × source : production (TWh) et part (%) |
| `flux_gaz_russe` | par pays et par an (2019-2024) : importations venues de Russie et totales, **par origine** (Mio m³) ; agrégat UE-27 |
| `panel_prix` | zone × poste × mois (2019-2024) : glissement annuel et indice base 2019-2020 = 100 |
| `contributions` | zone × mois (2021-2024) : contributions de l'énergie, de l'alimentation, des biens et des services, et inflation publiée |
| `dependance` | H1 et H2 : associations (ρ, p, pente, R²), pays atypiques, statut ; nuage UE-27 (`points`) |
| `transmission` | H3 : corrélations décalées k = 0..12 par zone et par poste, k*, robustesse mensuelle, test ADF, statut |
| `asymetrie` | « fusée et plume » : hausse jusqu'au pic, part effacée, cliquet |
| `aides` | H4 : aides en % du PIB, associations, salaire réel (creux, fin 2024, série trimestrielle des 5 pays), statut |
| `profils` | k-means : variables, standardisation, balayage de k, règle, profils (centroïdes), affectation des pays (rattachés signalés) |
| `soutien_ukraine` | H5 : soutien bilatéral par type et en % du PIB 2021, association, statut |
| `simulateur` | données du simulateur : périodes, composantes, profils types, indices par pays, inflation officielle, indice des salaires |
| `reference_cases` | couples entrée → sortie complète du simulateur, générés par Python, pour tester toute réimplémentation |
| `a_retenir` | chiffres clés et phrases « À retenir », générés à partir des valeurs ci-dessus |

## 2. Le simulateur « inflation ressentie »

Implémenté deux fois, **identique au centime** sur `reference_cases` :

- Python : `simulator.basket.simulate(payload, data=None)`
- TypeScript : `simulateBasket(data.simulateur, payload)` dans `dashboard/src/lib/basket.ts`

### Méthode

Panier **fixe** (Laspeyres), base décembre 2020 = 1 : `L(t) = Σ part_i × I_i(t) / I_i(2020-12)`. Inflation ressentie = `L(t) / L(t − 12) − 1` ; hausse cumulée = `L(t) − 1`. Six composantes suivies par un indice HICP du pays : alimentation (`FOOD`), électricité (`CP0451`), gaz (`CP0452`, ou `CP045` si absent, cas de la Finlande), carburant (`CP0722`), services (`SERV`), biens (`IGD_NNRG`).

Pouvoir d'achat : le salaire mensuel saisi (euros de 2021) suit l'indice des salaires du pays (moyenne annuelle, 2021 = 1), puis il est déflaté par `L(t)` rapporté à sa moyenne de 2021.

### Entrée

```json
{ "pays": "FR", "profil": "rural_gaz", "salaire_mensuel_eur": 2000, "pays_comparaison": "DE" }
```

| Champ | Type | Obligatoire | Règle |
|---|---|---|---|
| `pays` | code | oui | un des 27 pays de l'UE (code Eurostat, Grèce = `EL`) |
| `panier` | objet `{poste: part %}` | oui, sauf si `profil` | postes : `alimentation`, `electricite`, `gaz`, `carburant`, `services`, `biens` ; parts ≥ 0, total 100 % (± 0,5) ; poste absent = 0 |
| `profil` | clé | oui, sauf si `panier` | `rural_gaz`, `urbain_sans_voiture`, `famille`, `retraite` (hypothèses écrites, « simulé ») |
| `salaire_mensuel_eur` | nombre | non | strictement positif |
| `pays_comparaison` | code | non | un des 27 pays |

### Sortie

```json
{
  "pays": "FR",
  "panier": { "alimentation": 22.0, "electricite": 5.0, "gaz": 9.0, "carburant": 10.0, "services": 34.0, "biens": 20.0 },
  "serie": [{"periode": "2021-01", "inflation_ressentie_pct": -0.23, "inflation_officielle_pct": 0.8, "ecart_pp": -1.03, "hausse_cumulee_pct": 0.48}, "… 47 autres mois"],
  "pic": { "periode": "2022-06", "inflation_ressentie_pct": 11.82 },
  "ecart_moyen_pp": 1.65,
  "hausse_cumulee_pct": 24.82,
  "pouvoir_achat": { "salaire_2021_eur": 2000.0, "salaire_nominal_fin_eur": 2226.56, "salaire_reel_fin_eur_2021": 1852.28, "ecart_reel_fin_pct": -7.39, "pire_mois": "2022-11", "ecart_reel_pire_pct": -8.7, "serie": ["… 48 mois"] },
  "comparaison": { "pays": "DE", "pic": { "periode": "2022-10", "inflation_ressentie_pct": 16.98 }, "hausse_cumulee_pct": 29.66, "ecart_hausse_cumulee_pp": -4.84 }
}
```

`serie` couvre 48 mois (2021-01 → 2024-12). `pouvoir_achat` n'est présent que si un salaire est saisi ; il vaut `null` pour un pays sans indice des salaires (Danemark, Suède), avec la raison dans `pouvoir_achat_indisponible`. `comparaison` n'est présent que si `pays_comparaison` est donné. Les valeurs de l'exemple sont exactement celles du premier cas de référence de l'export ; seules les séries mensuelles sont abrégées.

### Erreurs

Entrée invalide → `ValueError` (Python) ou `Error` (TypeScript), avec un **message en français**. Exemples : « Pays inconnu pour « pays » : XX… », « Les parts du panier doivent totaliser 100 % (total reçu : 50 %) », « La part de « gaz » ne peut pas être négative », « Le salaire mensuel doit être un nombre strictement positif ».

### Arrondis

Toutes les valeurs sont arrondies à 2 décimales **à la manière de Python** (au demi pair, sur la valeur décimale exacte du nombre). La version TypeScript utilise `pyRound` (`dashboard/src/lib/pyround.ts`) : `Math.round(x * 100) / 100` divergerait sur certains nombres.

## 3. Versions

| Élément | Version |
|---|---|
| Schéma du contrat | 1 |
| Kiel Ukraine Support Tracker | tracée dans `meta.sources.ukraine` |
| Base Bruegel | mise à jour couvrant 09/2021 → 01/2023 |
| HICP | `prc_hicp_midx` en base 2015 (série arrêtée par Eurostat le 06/02/2026, complète sur la fenêtre) |
