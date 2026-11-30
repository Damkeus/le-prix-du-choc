# Inventaire des données : énergie, prix à la consommation et guerre en Ukraine

Inventaire réalisé le 30/11/2026, à partir des fichiers téléchargés par `scripts/download_*.py` et du fichier Bruegel déposé à la main (`scripts/check_manual.py`).

Règle suivie : **on vérifie les données avant de promettre une méthode.** Chaque écart entre le modèle de données (`docs/uml.pdf`) et ce que les sources permettent est listé au § 4, avec la décision proposée.

## 1. Sources retenues

| Table UML | Source | Fichier brut | Fréquence | Couverture | Unité | Licence |
|---|---|---|---|---|---|---|
| IndicePrix (`indice`) | Eurostat `prc_hicp_midx` | `eurostat/prc_hicp_midx.csv` | Mensuelle | 2018-01 → 2025-12, UE-27 + UE + ZE, 21 postes, **aucun trou** sur 2021-2024 | Indice 2015 = 100 | Eurostat, réutilisation libre |
| IndicePrix (`taux_annuel`) | Eurostat `prc_hicp_manr` | `eurostat/prc_hicp_manr.csv` | Mensuelle | idem | % sur 12 mois | idem |
| PosteCOICOP (`ponderation`) | Eurostat `prc_hicp_inw` | `eurostat/prc_hicp_inw.csv` | Annuelle | 2018 → 2025, 29 zones | ‰ | idem |
| Consommation | Eurostat `nama_10_co3_p3` | `eurostat/nama_10_co3_p3.csv` | **Annuelle** | 27 pays jusqu'en **2022** ; 10 pays en 2023, 3 en 2024 | M€ courants | idem |
| ImportGaz | Eurostat `nrg_ti_gasm` (mensuel) et `nrg_ti_gas` (annuel) | `eurostat/nrg_ti_gas*.csv` | Mensuelle / annuelle | 2018 → 2026-10, 27 pays, 166 partenaires | Mio m³ | idem |
| MixElectrique / SourceElec | Ember, *Yearly electricity data* | `ember/release_generation_yearly_global.csv` | Annuelle | 1985 → 2025, 27 pays UE | TWh, % | CC BY 4.0 |
| AidePublique | Bruegel, *National fiscal policy responses to the energy crisis* | `manual/aide_aux_consommateurs_par_pays.xlsx` | Mesures datées | 09/2021 → **01/2023**, 27 pays UE + NO + UK | M€ | CC BY, citer Bruegel |
| SoutienUkraine | Kiel Institute, *Ukraine Support Tracker* (version 31) | `kiel/Ukraine_Support_Tracker.xlsx` | Cumul à date | 01/2022 → dernière version | Md€, % du PIB 2021 | Usage académique, citer Kiel |
| PIB | Eurostat `namq_10_gdp` (+ `nama_10_gdp` annuel) | `eurostat/namq_10_gdp.csv` | **Trimestrielle** | 2018-Q1 → 2024-Q4 complet, 27 pays | M€ courants | Eurostat |
| Salaire | Eurostat `lc_lci_r2_q` (indice) et `nama_10_fte` (niveau) | `eurostat/lc_lci_r2_q.csv`, `nama_10_fte.csv` | Trimestrielle / annuelle | Indice : 25 pays (sans DK ni SE) ; niveau : 26 pays (sans NL) | Indice 2020 = 100 ; € par ETP | Eurostat |
| PrixGazMarche | Banque mondiale, Pink Sheet (*Natural gas, Europe* = TTF ; *Crude oil, Brent*) | `markets/CMO-Historical-Data-Monthly.xlsx` | Mensuelle | 1960 → 2026 | USD/MMBtu ; USD/bbl | CC BY 4.0 |
| (change) | BCE, `EXR.M.USD.EUR.SP00.A` | `markets/ecb_exr_usd_eur_monthly.csv` | Mensuelle | 2018-01 → 2026-10 | USD pour 1 € | BCE |
| (croisement FR) | INSEE, IPC base 2015, ensemble (idbank 001759970) | `insee/ipc_ensemble_base2015_001759970.xml` | Mensuelle | 2018-01 → 2025-12 (série arrêtée, passage en base 2025) | Indice 2015 = 100 | Licence ouverte Etalab |
| Chronologie | Seed manuel sourcé `ref_conflict_events` | à écrire en phase 2 | Événements | 2022-02-24 → 2025-01-01 | — | sources citées ligne à ligne |

Les postes HICP téléchargés : `CP00` (ensemble), les 12 divisions `CP01`…`CP12`, le détail énergie `CP045` (électricité, gaz et autres combustibles), `CP0451` (électricité), `CP0452` (gaz), `CP0722` (carburants), et les **4 agrégats spéciaux** `FOOD`, `NRG`, `IGD_NNRG`, `SERV`. Ces quatre agrégats partitionnent l'indice d'ensemble : leurs pondérations somment à 1 000 ‰ dans les 29 zones et pour chaque année (écart maximal 0,01 ‰, dû aux arrondis). Ce sont eux qui serviront aux contributions.

## 2. Contrôles qualité réalisés

| Contrôle | Résultat |
|---|---|
| **Complétude** HICP 2021-01 → 2024-12 | 0 mois manquant sur 27 pays × 21 postes. Seule exception : `CP0452` (gaz) n'existe pas pour la **Finlande** (pondération publiée, indice absent). |
| **Complétude** PIB trimestriel 2024-Q4 | 27 pays sur 27. |
| **Complétude** consommation par poste | 27 pays jusqu'en 2022 seulement : 2023 et 2024 manquent pour la plupart des pays. |
| **Cohérence** des pondérations | `FOOD + NRG + IGD_NNRG + SERV` = 1 000 ‰ (± 0,01) partout. |
| **Cohérence** des unités | TTF et Brent en dollars : conversion prévue en €/MWh avec le change BCE mensuel. 1 MMBtu = 0,293071 MWh. Exemple : TTF d'août 2022 = 70,04 $/MMBtu, soit environ 237 €/MWh. |
| **Exactitude** IPC INSEE ↔ HICP Eurostat (France) | Glissement annuel HICP − IPC compris entre **+0,12 et +1,05 point** sur 2021-2024 (moyenne +0,55). Même mois de pic (**février 2023**) : 7,3 % en HICP contre 6,3 % en IPC. L'écart s'explique : le HICP pondère davantage l'énergie et l'alimentation et exclut une partie des dépenses de santé. Il est **borné**, et ce sera le test de cohérence entre publications. |
| **Exactitude** importations : total ↔ partenaires | Voir § 3 : le mensuel et l'annuel ne mesurent **pas** la même chose. |
| **Pertinence** | Chaque table sert au moins une hypothèse (§ 5). |

## 3. Ce qui n'est PAS disponible, ou pas comme prévu

1. **Le fichier « Natural Gas Futures » fourni au départ correspond au prix américain Henry Hub, pas au TTF européen.** Son cours d'août 2022 (8,79 $/MMBtu) est identique à la colonne *Natural gas, US* de la Pink Sheet, alors que le TTF valait 70,04 $/MMBtu. Il est donc écarté : le TTF vient de la Pink Sheet.
2. **Importations de gaz mensuelles : les partenaires sont des pays de transit, pas des pays d'origine.** En 2021, les flux mensuels de la Tchéquie totalisent 45 652 Mio m³ contre 8 719 en annuel, et la part russe y vaut 0 % contre 100 % en annuel. Le mensuel (`nrg_ti_gasm`) compte le gaz qui traverse la frontière, y compris en transit. L'annuel (`nrg_ti_gas`) attribue le gaz à son **origine**.
   → La **part de gaz russe en 2021** (H1) se calcule sur l'**annuel**. Le mensuel ne sert qu'à montrer la dynamique des flux.
3. **Même en annuel, l'origine russe est masquée pour certains pays.** L'Autriche déclare 100 % de « non spécifié » (confidentialité), et le Danemark, la Croatie et la Slovénie déclarent leurs voisins de transit. Leur part russe affichée (0 %) sous-estime la réalité.
4. **Consommation par poste** : la série est annuelle, et 2023-2024 manquent pour la plupart des pays.
5. **Salaires** : aucune série mensuelle. L'indice du coût de la main-d'œuvre (salaires, `D11`) est trimestriel et manque pour le Danemark et la Suède. Le salaire moyen en € (`nama_10_fte`) est annuel et manque pour les Pays-Bas.
6. **Aides publiques (Bruegel)** : la base s'arrête en **janvier 2023**. Les mesures de 2023-2024 ne sont pas comptées, donc les montants sont des **planchers**. Beaucoup de mesures n'ont ni date de début ni date de fin, et certains budgets sont des fourchettes en texte (ex. « 8.4 bn to 10 bn »).
7. **Soutien à l'Ukraine (Kiel)** : ce sont des **cumuls à date** (engagements et allocations), sans série mensuelle dans la feuille de synthèse. Seule l'aide **bilatérale** est attribuée aux pays, celle des institutions de l'UE est à part.
8. **Anomalies de source repérées en phase 2** et traitées sans rien inventer : le total mensuel des importations allemandes de mars 2024 (600 Mio m³, contre 7 139 pour la somme des partenaires) est listé dans le seed `ref_anomalies_connues` et exclu du test. Huit mesures Bruegel ont une date de fin antérieure à leur date de début (Croatie, Italie, Suède) : leur date de fin est mise à NULL et elles sont signalées (`dates_incoherentes`).
9. **HICP** : `prc_hicp_midx` n'est plus mis à jour depuis le 06/02/2026 (passage d'Eurostat à la COICOP 2018 en base 2025). Les données 2018-2025 restent complètes et stables, ce qui suffit pour notre fenêtre.

## 4. Prévu (UML) → Faisable avec ces données

| Table UML | Grain prévu | Grain réel | Décision proposée (**à valider**) |
|---|---|---|---|
| `PosteCOICOP.ponderation` | Une pondération par poste | Pays × année × poste | Garder dans `dim_poste_coicop` une pondération **UE-27 de référence (2021)**, et ajouter `fct_ponderation` (pays × année × poste) pour les contributions. |
| `Consommation` | Pays × mois × poste | Pays × **année** × poste, 2018-2022 complet | Grain annuel, rattaché à `Mois` par convention (`periode = AAAA-01`), avec une colonne `frequence = 'A'`. Elle ne sert qu'à la structure du panier (simulateur), pas à des séries mensuelles. |
| `ImportGaz` | Pays × mois × partenaire | Mensuel = transit ; annuel = origine | **Deux grains** : `fct_import_gaz` mensuelle (dynamique des flux), et la part russe 2021 calculée sur l'annuel par origine dans `mart_dependance_pays`. Les pays où l'origine est masquée (AT, DK, HR, SI) sont **signalés** : je propose de les exclure de H1 en analyse principale, avec une analyse de sensibilité. |
| `PIB` | Pays × mois | Pays × **trimestre** | Une ligne par trimestre, rattachée au **1er mois du trimestre** (`2022-Q1` → `2022-01`). Pour le ratio aides / PIB, on utilise le PIB annuel 2022. |
| `Salaire.salaire_moyen` | Pays × mois, en € | Indice trimestriel (25 pays) + niveau annuel en € (26 pays) | `salaire_moyen` = niveau annuel 2021 en €, projeté par l'**indice trimestriel**, rattaché au 1er mois du trimestre. Le salaire réel = salaire / HICP trimestriel moyen. Les pays sans indice (DK, SE) ou sans niveau (NL) sont signalés. |
| `AidePublique` | Mesures datées | Mesures 09/2021 → 01/2023, dates souvent absentes | Seed tiré du fichier Bruegel, avec les colonnes de l'UML et des drapeaux `cible` (ménages / entreprises, ciblé ou non). Les budgets en fourchette prennent la **borne basse**, et les dates manquantes restent `NULL` (le test `date_fin >= date_debut` ne porte que sur les lignes datées). On analyse le **total ménages** en % du PIB 2022. |
| `SoutienUkraine` | Pays × type | Pays × type (financier, humanitaire, militaire), cumul à date | Conforme à l'UML : `montant_meur` = allocations bilatérales, en M€. La version Kiel et sa date sont tracées dans `meta`. |
| `PrixGazMarche` | `prix_ttf`, `prix_brent` | USD/MMBtu, USD/bbl | Conversion en `prix_ttf_eur_mwh` et `prix_brent_eur_bbl` avec le change BCE. Les colonnes en dollars sont conservées pour la traçabilité. |
| `MixElectrique` | Pays × année × source | Conforme | Sources élémentaires seulement (hors agrégats Ember et hors importations nettes) : les parts somment à 100 % dans les 27 pays (contrôlé sur 2021). |

## 5. Pertinence : quelle table pour quelle hypothèse

| Hypothèse | Tables |
|---|---|
| H1 gaz russe → pic d'inflation énergie | ImportGaz (annuel, origine), IndicePrix (`NRG`) |
| H2 mix peu fossile → prix de l'électricité | MixElectrique, IndicePrix (`CP0451`) |
| H3 transmission TTF → postes | PrixGazMarche, IndicePrix (tous postes) |
| H4 aides → pic d'inflation et salaire réel | AidePublique, PIB, IndicePrix, Salaire |
| H5 soutien à l'Ukraine (contexte, descriptif) | SoutienUkraine, PIB, ImportGaz |
| Simulateur (panier) | IndicePrix, PosteCOICOP / `fct_ponderation`, Consommation, Salaire |

## 6. Fichiers fournis au départ (dans `data/raw/manual/`)

| Fichier | Statut |
|---|---|
| `aide_aux_consommateurs_par_pays.xlsx` | **Utilisé** (Bruegel, pas d'URL stable) |
| `energie_ALLetFR.csv` | Remplacé par le téléchargement Ember scripté (même format, avec la capacité en plus) |
| `nrg_ti_gas_linear (1).csv` | Remplacé par `nrg_ti_gas` scripté, en codes (le fichier fourni est en libellés français, encodage mixte) |
| `Index_prix_conso_FR.xlsx`, `Index_prix_conso_EU.xlsx`, `Eurostat-prc_hicp_midx-M.I05.CP00.EEA.xlsx` | Remplacés : ce sont des extraits de `prc_hicp_midx`, tous postes, base 2005. Le téléchargement scripté couvre aussi les postes. |
| `donnee_conso_insee.xlsx` | Non retenu : dépenses de consommation des ménages **en biens**, France seule (pas de services, pas de comparaison UE). Peut servir de contexte FR. |
| `Natural Gas Futures Historical Data.csv` | **Écarté** : Henry Hub (États-Unis), voir § 3. |

## 7. Reproduire

```bash
uv run python -m scripts.download_eurostat   # 10 jeux Eurostat -> data/raw/eurostat/
uv run python -m scripts.download_markets    # Pink Sheet + change BCE -> data/raw/markets/
uv run python -m scripts.download_others     # INSEE, Ember, Kiel -> data/raw/{insee,ember,kiel}/
uv run python -m scripts.check_manual        # vérifie le fichier Bruegel déposé à la main
```
