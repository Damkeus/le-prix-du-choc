{% docs __overview__ %}
# Le prix du choc · entrepôt dbt

**Question :** entre 2021 et 2024, la dépendance énergétique des pays européens à la Russie explique-t-elle l'ampleur et
la durée de la hausse des prix à la consommation, et les aides publiques ont-elles protégé le pouvoir d'achat ?

Site : [le-prix-du-choc.pages.dev](https://le-prix-du-choc.pages.dev)

## Le chemin d'un chiffre

| Étape | Où | Rôle |
|---|---|---|
| Sources publiques | `scripts/download_*.py` | Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel, Kiel |
| Tables longues | `scripts/extract_*.py` → `data/interim/` | une ligne = un pays, une période, une valeur |
| **seeds** (schéma `ref`) | `dbt/seeds/` | référentiels écrits à la main et sourcés |
| **staging** (vues) | `models/staging/` | une vue par source : types, noms, unités d'origine |
| **core** (tables) | `models/core/` | le modèle en étoile de l'UML : 4 dimensions (`dim_*`), des faits (`fct_*`) |
| **marts** (tables) | `models/marts/` | une table par question : dépendance, contributions, aides, pouvoir d'achat… |
| Analyses et export | `analysis/`, `scripts/export_energy_prices.py` | statistiques, puis le contrat JSON lu par le site et la vidéo |

## Comment lire cette documentation

- **Le graphe de lignage** (bouton en bas à droite) montre, pour chaque table, d'où elle vient et qui la lit, jusqu'aux
  *exposures* : le site, le simulateur et la vidéo.
- Chaque modèle affiche sa description, ses colonnes, son SQL (onglets *Source* et *Compiled*) et ses tests.
- **Tests :** chaque clé primaire (`unique`, `not_null`), chaque clé composite (`unique_combination`), chaque lien de
  l'UML (`relationships`), et 9 tests métier, dont : la somme des contributions égale l'inflation publiée, et
  l'IPC INSEE reste cohérent avec le HICP Eurostat pour la France.

## Reconstruire

```
cd dbt
uv run dbt build                      # tout l'entrepôt et tous les tests
uv run dbt docs generate --static     # cette documentation, en un seul fichier HTML
```
{% enddocs %}
