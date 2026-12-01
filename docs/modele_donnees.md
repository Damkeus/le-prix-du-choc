# Modèle de données

Source de vérité : le diagramme ci-dessous (version à jour de [`uml.pdf`](uml.pdf)). `pnpm uml` le rend en SVG pour le site (`dashboard/public/uml.svg`, lien « UML complet ») et en PNG pour le dossier jury. Modèle en étoile : 4 dimensions (Pays, Mois, PosteCOICOP, SourceElec) et 9 tables de faits. Dans dbt, il vit dans la couche `core/` (`dim_*`, `fct_*`). Les noms d'attributs sont ceux de l'UML.

```mermaid
erDiagram
  Pays ||--o{ IndicePrix : ""
  Pays ||--o{ Consommation : ""
  Pays ||--o{ ImportGaz : ""
  Pays ||--o{ MixElectrique : ""
  Pays ||--o{ AidePublique : ""
  Pays ||--o{ SoutienUkraine : ""
  Pays ||--o{ PIB : ""
  Pays ||--o{ Salaire : ""
  Mois ||--o{ IndicePrix : ""
  Mois ||--o{ Consommation : ""
  Mois ||--o{ ImportGaz : ""
  Mois ||--o{ PIB : ""
  Mois ||--o{ Salaire : ""
  Mois ||--o{ PrixGazMarche : ""
  PosteCOICOP ||--o{ IndicePrix : ""
  PosteCOICOP ||--o{ Consommation : ""
  SourceElec ||--o{ MixElectrique : ""

  Pays { string code_pays PK
         string nom
         bool zone_euro }
  Mois { string periode PK
         int annee
         int mois }
  PosteCOICOP { string code_coicop PK
                string libelle
                float ponderation }
  SourceElec { string code_source PK
               string libelle
               bool renouvelable }
  IndicePrix { string code_pays FK
               string periode FK
               string code_coicop FK
               float indice
               float taux_annuel }
  Consommation { string code_pays FK
                 string periode FK
                 string code_coicop FK
                 float volume_meur }
  ImportGaz { string code_pays FK
              string periode FK
              string partenaire
              float volume_mm3 }
  MixElectrique { string code_pays FK
                  int annee
                  string code_source FK
                  float generation_twh
                  float part_pct }
  AidePublique { string code_pays FK
                 string mesure
                 float budget_meur
                 string cible
                 date date_debut
                 date date_fin }
  SoutienUkraine { string code_pays FK
                   string type_aide
                   float montant_meur }
  PIB { string code_pays FK
        string periode FK
        float valeur_meur }
  Salaire { string code_pays FK
            string periode FK
            float salaire_moyen }
  PrixGazMarche { string periode FK
                  float prix_ttf
                  float prix_brent }
```

## Une ligne par table

Les grains marqués ⚠️ diffèrent de l'UML. Ils sont détaillés et justifiés dans [`donnees.md`](donnees.md), § 4, et restent **à valider**.

| Table dbt | Entité UML | Grain | Source | Unité | Période |
|---|---|---|---|---|---|
| `dim_pays` | Pays | 1 ligne par pays (UE-27, plus les agrégats UE et ZE signalés) | seed `ref_pays` | — | — |
| `dim_mois` | Mois | 1 ligne par mois (date spine) | générée | — | 2018-01 → 2024-12 |
| `dim_poste_coicop` | PosteCOICOP | 1 ligne par poste (21) | seed `ref_poste_coicop` + `prc_hicp_inw` (UE-27, 2021) | ‰ | 2021 |
| `dim_source_elec` | SourceElec | 1 ligne par source Ember élémentaire | seed `ref_source_elec` | — | — |
| `fct_indice_prix` | IndicePrix | pays × mois × poste | `prc_hicp_midx`, `prc_hicp_manr` | indice 2015 = 100 ; % | 2018-01 → 2024-12 |
| `fct_ponderation` ⚠️ (ajout) | — | pays × année × poste | `prc_hicp_inw` | ‰ | 2018 → 2024 |
| `fct_consommation` ⚠️ | Consommation | pays × **année** × poste (`periode = AAAA-01`) | `nama_10_co3_p3` | M€ | 2018 → 2022 (2023-24 partiel) |
| `fct_import_gaz` ⚠️ | ImportGaz | pays × mois × partenaire (**frontière**) ; part russe calculée sur l'annuel (**origine**) | `nrg_ti_gasm`, `nrg_ti_gas` | Mio m³ | 2018-01 → 2024-12 |
| `fct_mix_electrique` | MixElectrique | pays × année × source | Ember | TWh ; % | 2018 → 2024 |
| `fct_aide_publique` ⚠️ | AidePublique | 1 ligne par mesure | Bruegel (seed) | M€ | 09/2021 → 01/2023 |
| `fct_soutien_ukraine` | SoutienUkraine | pays × type d'aide | Kiel, version 31 | M€ | cumul depuis 01/2022 |
| `fct_pib` ⚠️ | PIB | pays × **trimestre** (`periode` = 1er mois) | `namq_10_gdp` | M€ courants | 2018-Q1 → 2024-Q4 |
| `fct_salaire` ⚠️ | Salaire | pays × **trimestre** (`periode` = 1er mois) | `nama_10_fte` (niveau 2021) × `lc_lci_r2_q` (indice) | € par an et par ETP | 2018-Q1 → 2024-Q4 |
| `fct_prix_gaz_marche` | PrixGazMarche | mois | Pink Sheet + change BCE | €/MWh ; €/bbl (et $ d'origine) | 2018-01 → 2024-12 |

## Tests issus du modèle

- Chaque clé primaire : `unique` + `not_null`.
- Chaque clé composite de fait : test d'unicité sur la combinaison (ex. `code_pays, periode, code_coicop`).
- Chaque clé étrangère de l'UML : test `relationships` vers sa dimension.
- Tests métier : voir le dossier jury, § 3, et `dbt/tests/`.
