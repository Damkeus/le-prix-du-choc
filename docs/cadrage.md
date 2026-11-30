# Prix à la consommation et guerre en Ukraine

> *Consumer Prices & the War in Ukraine*. Projet d'analyse de données Le Wagon, de l'idée à la Demo Day.

Ce document cadre le projet (il était le README initial ; le README du dépôt décrit maintenant le résultat). Il reprend la méthode du guide Le Wagon (« Guide du Projet, de l'Idée à la Demo Day ») et l'applique à notre sujet : **comment la guerre en Ukraine, déclenchée le 24 février 2022, s'est répercutée sur les prix payés par les consommateurs.**

---

## 1. Le sujet en une phrase

Mesurer, produit par produit et pays par pays, la manière dont les chocs nés de la guerre (énergie, céréales, engrais) se sont transmis aux prix à la consommation. Puis restituer ces résultats dans un dashboard qui raconte une histoire.

## 2. Problématique SMART

> **Entre janvier 2021 et décembre 2024, la dépendance énergétique des pays européens à la Russie (gaz importé, mix électrique) explique-t-elle l'ampleur et la durée de la hausse des prix à la consommation, et les aides publiques ont-elles protégé le pouvoir d'achat des ménages ?**

*Mise à jour : la question initiale (« quels postes ont le plus réagi, avec quel délai, la France s'en est-elle mieux sortie ? ») a été élargie à toute la chaîne dépendance → choc → prix → aides → pouvoir d'achat, suivant le modèle de données ([`uml.pdf`](uml.pdf)). Les sous-questions ci-dessous restent traitées (transmission, asymétrie, comparaison).*

| Critère | Comment on le respecte |
|---|---|
| **Spécifique** | Dépendance au gaz russe et mix électrique (2021) face au pic et à la durée de l'inflation, aux aides et au salaire réel |
| **Mesurable** | Corrélations de rang, délais de transmission en mois, contributions en points, aides en % du PIB, salaire réel |
| **Atteignable** | Uniquement des données publiques : Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel, Kiel Institute |
| **Réaliste** | Analyse descriptive et corrélationnelle sur l'UE-27 ; aucune prétention causale |
| **Temporellement défini** | Fenêtre 2021-01 → 2024-12, avec 2019-2020 comme période de référence |

Hypothèses : H1 gaz russe → pic d'inflation énergie ; H2 mix peu fossile → électricité moins chère ; H3 transmission TTF → postes ; H4 aides → pic et salaire réel ; H5 (contexte) soutien à l'Ukraine indépendant de la dépendance. Statuts et résultats : [`jury/DOSSIER_JURY.md`](jury/DOSSIER_JURY.md).

Sous-questions possibles (on en garde 2 ou 3 après le vote) :
- **Transmission :** combien de mois séparent un pic du blé ou du gaz sur les marchés d'un pic du prix en rayon ?
- **Asymétrie :** les prix à la consommation ont-ils baissé aussi vite que les matières premières (effet « fusée et plume ») ?
- **Comparaison :** la France, avec son bouclier tarifaire, face à l'Allemagne, l'Italie, l'Espagne et la Pologne.
- **Ménages :** quels profils de ménages (revenu, territoire) ont subi la plus forte inflation « ressentie » ?

## 3. Le pitch (5 min)

1. **Le problème (pourquoi ?)** : en 2022-2023, l'inflation a atteint en Europe des niveaux inédits depuis les années 1980. Les ménages l'ont surtout ressentie sur l'alimentation et l'énergie, deux marchés où la Russie et l'Ukraine pèsent lourd.
2. **Notre solution data (comment ?)** : relier les séries de matières premières aux séries de prix à la consommation, mesurer les délais et les amplitudes, puis comparer les pays.
3. **L'impact (quels bénéfices ?)** : comprendre ce qui a vraiment fait monter les prix, quelles politiques ont amorti le choc et quels signaux surveiller lors d'une prochaine crise.

## 4. Sources de données

*Mise à jour : les sources effectivement utilisées, leurs pièges et les écarts avec ce cadrage sont dans [`donnees.md`](donnees.md). Le modèle de données a recentré le projet sur l'énergie : FAO et prix des céréales ne sont pas utilisés ; Ember, Bruegel et le Kiel Institute ont été ajoutés.*

Toutes sont publiques. À vérifier en phase 1, avant de figer le sujet : la disponibilité des séries, leur fréquence et leur couverture.

| Source | Ce qu'on y prend | Fréquence |
|---|---|---|
| **INSEE**, IPC (base 2015) | Indice des prix à la consommation France, détail par poste (COICOP) | Mensuelle |
| **Eurostat**, IPCH / HICP (`prc_hicp_midx`, `prc_hicp_manr`) | Inflation harmonisée, comparable entre pays de l'UE | Mensuelle |
| **FAO**, Food Price Index | Prix mondiaux des céréales, huiles, produits laitiers, viande, sucre | Mensuelle |
| **Banque mondiale**, Commodity Prices (« Pink Sheet ») | Blé, maïs, huile de tournesol, engrais, gaz naturel Europe, pétrole | Mensuelle |
| **FRED / EIA** | Prix du Brent | Journalière → agrégée au mois |
| **BCE / Banque de France** | Taux directeurs, anticipations d'inflation (contexte) | Mensuelle |
| **ACLED / chronologie manuelle** | Dates clés du conflit (invasion, corridor céréalier, sanctions, fin de l'accord céréalier) | Événementielle |

Contrôles qualité à mener sur chaque source (étape 2 du guide) :
- **Complétude :** pas de mois manquants sur la fenêtre étudiée.
- **Cohérence :** même base d'indice, mêmes unités, devises converties (USD → EUR).
- **Exactitude :** croisement INSEE ↔ Eurostat pour la France.
- **Pertinence :** chaque série répond à une sous-question précise.

## 5. Architecture du projet

```
Sources publiques (INSEE, Eurostat, FAO, Banque mondiale, FRED)
        │  scripts d'extraction reproductibles
        ▼
Données brutes  ──►  Pipeline de traitement (nettoyage, harmonisation, mise en base mensuelle)
                              │
                              ▼
                     Modèles & analyses (EDA, corrélations décalées, comparaisons pays)
                              │
                              ▼
                     Produit final : dashboard interactif
```

Arborescence de départ proposée :

```
.
├── data/
│   ├── raw/          # fichiers téléchargés, jamais modifiés à la main
│   ├── interim/      # données nettoyées
│   └── processed/    # tables prêtes pour l'analyse et le dashboard
├── scripts/          # téléchargement et extraction
├── notebooks/        # EDA et analyses exploratoires
├── analysis/         # code d'analyse réutilisable
├── dashboard/        # produit final
├── docs/             # notes, sources, décisions
└── README.md
```

## 6. Déroulé du projet, en 4 phases

### Phase 1 : l'étincelle de l'idée (6 semaines)
| Étape | Livrable |
|---|---|
| 1. Recherche d'idées et thématiques | Sujet retenu : prix à la consommation × guerre en Ukraine |
| 2. Disponibilité et qualité des données | Inventaire des sources (§4) avec un premier téléchargement de chacune |
| 3. Problématique SMART et enrichissement | Problématique (§2) validée et données complémentaires identifiées. On itère jusqu'à un cadrage net |
| 4. Pitch | Présentation de 5 min : problème → solution data → impact |
| 5. Vote et formation des équipes | Équipe constituée, rôles répartis |

### Phase 2 : la structuration (début des semaines projet)
| Étape | Livrable |
|---|---|
| 6. Architecture et Kanban | Architecture (§5) en place. Kanban *À faire / En cours / Terminé* partagé |
| 7. Daily stand-up | Point quotidien de 10-15 min : ce que j'ai fait, ce que je vais faire, mes blocages |

### Phase 3 : l'exécution (semaines projet)
| Étape | Livrable |
|---|---|
| 8. Traitement et exploration (EDA) | Nettoyage (valeurs manquantes, doublons), transformation (rebasage, glissements annuels), premiers graphiques, corrélations. **Compter environ 80 % du temps ici.** |
| 9. Premier jet d'analyse (fin de semaine 1) | Première version : séries alignées avec les dates du conflit. Évaluation, retours, amélioration |
| 10. Techniques avancées *(si nécessaire)* | Corrélations décalées, régression, décomposition saisonnière, éventuellement un modèle de prévision ou un clustering de pays |
| 11. Affinage du dashboard | Visualisations claires et UX intuitive : le dashboard est la vitrine du travail |

### Phase 4 : la communication (semaines finales)
| Étape | Livrable |
|---|---|
| 12. Storytelling et répétitions | Récit en 4 temps : **Problème → Démarche → Découvertes clés → Recommandations** |
| 13. Répétition finale et Demo Day | Démo d'environ 10 min, chronométrée et répétée |

## 7. Pistes d'analyse

- **Frise des chocs :** les matières premières et l'IPC sur un même axe temporel, annotés des événements du conflit.
- **Contributions à l'inflation :** la part de l'énergie, de l'alimentation, des services et des produits manufacturés, mois par mois.
- **Délai de transmission :** corrélation entre la matière première à *t* et le poste de l'IPC à *t + k*, pour k = 0 à 12 mois.
- **Comparaison européenne :** l'IPCH de la France face à celui de ses voisins, mis en regard des mesures de soutien (bouclier tarifaire, remises carburant).
- **Effet « fusée et plume » :** vitesse de la hausse face à vitesse de la baisse.

⚠️ **Prudence méthodologique :** une corrélation ne prouve pas que la guerre a causé une hausse. D'autres facteurs pèsent en même temps : la reprise post-Covid, les tensions sur les chaînes logistiques, les politiques monétaires. Il faut les nommer à l'oral.

## 8. Critères d'une soutenance réussie

Par ordre d'importance, selon le guide :
1. **Clarté du storytelling** : raconter une histoire, pas aligner des chiffres.
2. **Qualité des visualisations** : chaque graphique répond à une question.
3. **Confiance et élocution.**
4. **Gestion des questions** : anticiper les objections (causalité, autres facteurs, choix des pays).

## 9. Après la Demo Day

Chaque analyse ouvre de nouvelles questions. Exemples de prolongements : mettre à jour les données en continu, étendre l'étude aux pays hors UE, croiser avec les salaires pour mesurer le pouvoir d'achat réel.

---

*Source de la méthode : Le Wagon, « Guide du Projet, de l'Idée à la Demo Day » (Prezi).*
