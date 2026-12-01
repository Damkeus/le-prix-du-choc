# Le prix du choc : guerre en Ukraine, énergie et prix à la consommation

> **Entre janvier 2021 et décembre 2024, la dépendance énergétique des pays européens à la Russie explique-t-elle l'ampleur et la durée de la hausse des prix à la consommation, et les aides publiques ont-elles protégé le pouvoir d'achat des ménages ?**

Projet de fin de bootcamp data (Le Wagon). Données publiques uniquement, UE-27, cinq pays au cœur du récit : France, Allemagne, Italie, Espagne, Pologne.

- **Site** : <https://le-prix-du-choc.pages.dev> (Cloudflare Pages, déployé à chaque push sur `main`)
- **Dossier jury** (choix, méthode, résultats, limites) : [`docs/jury/DOSSIER_JURY.md`](docs/jury/DOSSIER_JURY.md)
- **Dossier jury en Word** : [`docs/jury/Dossier_Jury_Le_Prix_Du_Choc.docx`](docs/jury/Dossier_Jury_Le_Prix_Du_Choc.docx) (généré par `scripts/build_dossier_docx.js`)
- **Guide de présentation** (chaque élément du projet, en images, avec ce qu'il faut dire) : [`docs/jury/GUIDE_PRESENTATION.md`](docs/jury/GUIDE_PRESENTATION.md) · [version Word](docs/jury/Guide_Presentation_Le_Prix_Du_Choc.docx)
- **Vidéo 53 s avec voix off** : [`docs/jury/prix-du-choc-pitch.mp4`](docs/jury/prix-du-choc-pitch.mp4)
- **Contrat d'intégration** : [`docs/integration.md`](docs/integration.md)
- **Cadrage Le Wagon** : [`docs/cadrage.md`](docs/cadrage.md) · **Plan des slides** : [`docs/jury/plan_slides.md`](docs/jury/plan_slides.md)

## Ce que disent les données

- Le gaz européen (TTF) a culminé à **236 €/MWh** en août 2022, **19,5 fois** sa moyenne 2019-2020 ; l'inflation de la zone euro a atteint **10,6 %**.
- La part de gaz russe en 2021 **n'explique pas le pic d'inflation de l'énergie** (ρ = −0,07). Elle accompagne une inflation plus forte et plus longue, mais ce lien disparaît dans la seule zone euro.
- **La formation des prix fait la différence** : l'électricité espagnole suit le marché le mois même, l'allemande avec 11 mois de décalage, la française est déconnectée par le bouclier (hausse lissée et repoussée).
- **Fusée et plume** : le TTF a effacé 81 % de sa hausse, l'énergie au détail 18 %, l'alimentation et les services rien.
- Les aides (0,2 à 4,6 % du PIB) ne sont pas liées au pic ; **le salaire réel a reculé dans 24 pays sur 25**.

## Données

Eurostat (HICP, pondérations, importations de gaz par origine, PIB, salaires), Banque mondiale (Pink Sheet : TTF, Brent), BCE (change), INSEE (IPC), Ember (production électrique), Bruegel (aides, déposé à la main), Kiel Institute (soutien à l'Ukraine). Inventaire, pièges et écarts avec le modèle UML : [`docs/donnees.md`](docs/donnees.md) et [`docs/modele_donnees.md`](docs/modele_donnees.md).

## Méthode (résumé)

1. **Vérifier avant de promettre** : TTF ≠ Henry Hub, importations mensuelles comptées au transit, origine masquée pour 4 pays. La méthode suit les données.
2. **Modèle en étoile** (UML : 4 dimensions, 9 faits) dans dbt + DuckDB, 98 tests dont 9 tests métier (pondérations, contributions = inflation publiée, IPC INSEE ≈ HICP Eurostat).
3. **Liens entre pays** : ρ de Spearman, droite simple, pays atypiques, contrôle zone euro ; **transmission** par corrélations décalées (k = 0 à 12) avec test ADF.
4. **Contributions exactes** de l'énergie, de l'alimentation, des biens et des services ; **salaire réel** au même trimestre de 2021 ; **5 profils de pays** par k-means à règle écrite.
5. **Un contrat JSON unique** lu par le dashboard, la vidéo et le dossier ; simulateur en Python et TypeScript, identiques au centime sur les cas de référence.

## Structure

```
scripts/      téléchargement, extraction, export JSON, figures et dossier Word
dbt/          seeds, staging, core (modèle UML), marts, 98 tests (DuckDB)
analysis/     dépendance, transmission, asymétrie, aides, profils, Ukraine
simulator/    simulateur de panier (contrat Python) et profils types
tests/        pytest
data/exports/ energy_prices.json : le contrat statique (versionné)
dashboard/    React 19 + Vite + Tailwind 4, Recharts, GSAP, Three.js
video/        Remotion : vidéo 53 s, voix off ElevenLabs calée au mot près
docs/         cadrage, données, modèle, intégration, dossier jury
```

## Relancer de zéro

Prérequis : Python 3.12, [uv](https://docs.astral.sh/uv/), Node 22 ou plus, pnpm, Chrome (figures et diagramme du modèle de données). Déposer le fichier Bruegel dans `data/raw/manual/` (voir `scripts/check_manual.py`).

```bash
uv sync                                                # environnement Python
uv run python -m scripts.download_eurostat             # 10 jeux Eurostat -> data/raw/eurostat/
uv run python -m scripts.download_markets              # Pink Sheet + change BCE
uv run python -m scripts.download_others               # INSEE, Ember, Kiel
uv run python -m scripts.check_manual                  # vérifie le fichier Bruegel
uv run python -m scripts.extract_eurostat && uv run python -m scripts.extract_markets && uv run python -m scripts.extract_others
cd dbt && uv run dbt build --profiles-dir . && cd ..   # staging + core + marts + 98 tests
uv run python -m scripts.export_energy_prices          # -> data/exports/ et dashboard/public/data/
uv run pytest -q                                       # 46 tests Python
```

Dashboard :

```bash
cd dashboard && pnpm install && pnpm test && pnpm dev  # 25 tests vitest (parité Python <-> TypeScript)
```

Vidéo (le dossier `node_modules` est un lien vers une installation Remotion existante ; voir `video/package.json`) :

```bash
cd video && npx remotion render src/index.ts PrixDuChocPitch out/prix-du-choc-pitch.mp4
```

Documentation dbt (modèles, colonnes, tests et graphe de lignage jusqu'au site) :

```bash
cd dbt && uv run dbt docs generate && uv run dbt docs serve
```

Dossier jury (figures puis Word) :

```bash
pnpm install && pnpm figures && pnpm uml && pnpm dossier
pnpm --dir dashboard build && pnpm captures && pnpm guide   # captures du site et guide de présentation
```

## Limites

Corrélation n'est pas causalité : reprise post-Covid, chaînes logistiques, politique monétaire de la BCE, change EUR/USD et sécheresse 2022 jouent en même temps. 27 pays, c'est peu ; le lien dépendance ↔ durée est confondu par l'Europe centrale et orientale. Les aides Bruegel s'arrêtent en janvier 2023 (planchers). Les profils types du simulateur sont des hypothèses écrites, étiquetées « simulé ». Le détail est dans le dossier jury, §10.
