# Le prix du choc : dossier de conception

> **Projet de fin de bootcamp data (Le Wagon)** · Dylan Prochette
> Guerre en Ukraine, énergie et prix à la consommation en Europe, 2021-2024 · Site : <https://le-prix-du-choc.pages.dev> · Vidéo : [`prix-du-choc-pitch.mp4`](prix-du-choc-pitch.mp4) (53 s, voix off)

Ce dossier explique **ce qui a été construit, pourquoi chaque choix a été fait, et ce qu'il ne faut pas en conclure**. Il est écrit pour être défendu à l'oral : chaque section se termine par l'argument à retenir. Tous les chiffres viennent du contrat `data/exports/energy_prices.json`, généré le 30 novembre 2026.

---

## 1. Problématique

**Entre janvier 2021 et décembre 2024, la dépendance énergétique des pays européens à la Russie (gaz importé, mix électrique) explique-t-elle l'ampleur et la durée de la hausse des prix à la consommation, et les aides publiques ont-elles protégé le pouvoir d'achat des ménages ?**

### Pourquoi cette question

En 2022, l'inflation a atteint en Europe des niveaux inédits depuis les années 1980 : **10,6 % dans la zone euro en octobre 2022**. Le prix du gaz européen (TTF) a culminé à **236 €/MWh en août 2022**, soit **19,5 fois** sa moyenne 2019-2020. L'intuition commune est simple : plus un pays dépendait du gaz russe, plus il a souffert. Le projet la met à l'épreuve, sur toute la chaîne : dépendance → choc de marché → prix en rayon → aides publiques → pouvoir d'achat.

Fenêtre 2021-01 → 2024-12, référence 2019-2020. Les comparaisons portent sur l'**UE-27** ; le récit se concentre sur la France, l'Allemagne, l'Italie, l'Espagne et la Pologne, cinq profils contrastés (nucléaire, gaz russe, charbon, marché indexé).

### Hypothèses de départ et statut

| | Hypothèse | Statut |
|---|---|---|
| H1 | Plus la part de gaz russe (2021) est forte, plus le pic d'inflation énergie est élevé | ❌ **Non concluante** pour le pic énergie (ρ = −0,07). Liens avec l'inflation totale et la durée, mais confondus par l'Europe centrale et orientale, voir §5 |
| H2 | Un mix électrique peu fossile amortit la hausse du prix de l'électricité au détail | ❌ **Non concluante** (ρ = 0,19, p = 0,35), voir §5 |
| H3 | Le TTF se transmet à l'énergie en 0-3 mois, puis à l'alimentation et aux services plus tard | ◐ **Partielle** : l'ordre est respecté, mais l'énergie réagit en 4-5 mois en zone euro, voir §6 |
| H4 | Les aides réduisent le pic, mais n'empêchent pas une baisse du salaire réel | ◐ **Partielle** : aucun lien aides ↔ pic (ρ = −0,01) ; salaire réel en baisse dans 24 pays sur 25, voir §9 |
| H5 | Le soutien à l'Ukraine (% du PIB) n'est pas lié à la dépendance (contexte, descriptif) | ✅ **Soutenue** : ρ = 0,14, p = 0,54, voir §9 |

### Indicateurs

| Indicateur | Statut |
|---|---|
| Part du gaz russe dans les importations 2021 (par origine) | ✅ 22 pays testables |
| Pic et durée de l'inflation (totale, énergie, électricité) | ✅ 27 pays |
| Délai de transmission k* par poste et par pays | ✅ zone euro + 5 pays |
| Contributions des grands postes à l'inflation | ✅ 27 pays + UE + zone euro, mois par mois |
| Aides aux ménages en % du PIB | ✅ planchers (base Bruegel arrêtée en janvier 2023) |
| Salaire réel | ✅ 25 pays (pas d'indice pour le Danemark ni la Suède) |

> **À retenir :** la question est ambitieuse et mesurable ; la réponse des données est « en partie, non », et le projet la présente telle quelle.

---

## 2. Les données : ce qui existe vraiment

### Sources

Neuf familles de sources publiques, toutes téléchargées par script avec un contrôle du format (détail dans [`docs/donnees.md`](../donnees.md)) : Eurostat (HICP, pondérations, importations de gaz, PIB, salaires, consommation), Banque mondiale (Pink Sheet : TTF et Brent), BCE (change), INSEE (IPC), Ember (production électrique), Bruegel (aides publiques), Kiel Institute (soutien à l'Ukraine).

### Ce qui a été vérifié avant de choisir la méthode

- **Le fichier de « gaz » fourni au départ était le prix américain Henry Hub**, pas le TTF européen (8,79 $/MMBtu en août 2022, contre 70,04 $ pour le TTF). Il a été écarté.
- **Les importations mensuelles de gaz comptent le pays frontière, pas le pays d'origine** : la Tchéquie y affiche 0 % de gaz russe, contre 100 % dans l'annuel par origine. La dépendance se mesure donc sur l'annuel.
- **L'origine du gaz est masquée** pour l'Autriche (100 % « non spécifié »), le Danemark, la Croatie et la Slovénie : exclus du test H1, analyse de sensibilité à part.
- **Les prix HICP sont complets** : 0 mois manquant sur 2021-2024, 27 pays × 21 postes.
- **Les aides Bruegel s'arrêtent en janvier 2023** : ce sont des montants planchers.

### Conséquence : la méthode a été adaptée aux données

| Prévu (UML) | Faisable avec ces données |
|---|---|
| `ImportGaz` mensuel par partenaire | Mensuel = frontière (dynamique des flux) ; part russe calculée sur l'**annuel par origine** |
| `PIB`, `Salaire` mensuels | **Trimestriels**, rattachés au 1er mois du trimestre |
| `Consommation` mensuelle | **Annuelle** (2018-2022 complète), pour la structure du panier seulement |
| `PosteCOICOP.ponderation` unique | Pondération UE de référence + table `fct_ponderation` pays × année × poste |
| `PrixGazMarche` en dollars | Converti en €/MWh et €/baril avec le change BCE du mois |

> **À retenir :** j'ai vérifié les données *avant* de promettre une méthode. Sans ces contrôles, le nuage de points de H1 aurait été faux (Tchéquie « non dépendante »).

---

## 3. Architecture et modèle de données

![Architecture du pipeline](architecture.png)

```
Sources publiques (Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel, Kiel)
   │  scripts/download_*.py         téléchargement reproductible, contrôle du format
   ▼
data/raw/  (non versionné)
   │  scripts/extract_*.py          tables longues, aucune règle métier
   ▼
data/interim/*.csv
   │  dbt + DuckDB                  seeds → 17 staging → 15 core (UML) → 7 marts, 98 tests
   ▼
data/warehouse.duckdb
   │  analysis/ + scripts/export_energy_prices.py
   ▼
data/exports/energy_prices.json     ◄── CONTRAT (schéma v1)
   │                                   │
   ▼                                   ▼
simulator/ (Python)            dashboard/ (React + TS)
   └── parité exacte sur 9 cas de référence ──┘
```

### Le modèle de données

Le modèle en étoile de [`uml.pdf`](../uml.pdf), tenu à jour dans [`modele_donnees.md`](../modele_donnees.md), est implémenté tel quel dans la couche `core/` : 4 dimensions (Pays, Mois, PosteCOICOP, SourceElec) et 9 faits, plus deux ajouts documentés (`fct_ponderation`, `fct_import_gaz_origine`).

![Modèle de données (UML)](modele_donnees.png)

### Choix et justifications

| Choix | Pourquoi | Alternative écartée |
|---|---|---|
| **Modèle en étoile** (UML) | Un fait par phénomène, des dimensions partagées : chaque clé étrangère devient un test `relationships` | Une grande table plate : doublons et jointures implicites |
| **ELT** : Python extrait, dbt transforme | Toute la logique métier est en SQL versionné et testé | Tout en pandas : rien n'est testé de façon déclarative |
| **DuckDB** | Base analytique en un fichier, zéro serveur, lit les CSV directement | PostgreSQL : surdimensionné |
| **Seeds** pour pays, postes, sources, événements, anomalies | Données de référence lisibles et sourcées | Des `CASE WHEN` dispersés |
| **Contrat JSON statique** | Dashboard, vidéo et dossier lisent la même source, sans DuckDB | Une API serveur : inutile pour des données mensuelles |
| **Deux implémentations du simulateur** | Python pour l'analyse, TypeScript pour un résultat instantané dans le navigateur | Appeler Python depuis le site : il faudrait un serveur |

### Tests

- **98 tests dbt** : clés primaires, clés composites, toutes les relations de l'UML, et 9 tests métier :
  - les 4 grands postes (énergie, alimentation, biens, services) pèsent 1 000 ‰ dans chaque pays et chaque année ;
  - les parts du mix électrique somment à 100 % et correspondent à la production publiée ;
  - **la somme des contributions égale l'inflation publiée**, aux arrondis près (écart maximal 0,13 point) ;
  - aucun mois manquant sur la fenêtre ;
  - **cohérence entre deux publications** : IPC INSEE et HICP Eurostat pour la France, écart borné (de +0,12 à +1,05 point, même mois de pic) ;
  - importations : somme des partenaires = total (une anomalie Eurostat connue, listée dans un seed) ;
  - dates et montants des aides cohérents ; conversion du TTF réversible.
- **46 tests Python** (pytest) : contrôles de format, extraction, statistiques sur données synthétiques, simulateur, contrat.
- **25 tests TypeScript** (vitest) : parité exacte avec Python, validation, arrondi.

> **À retenir :** la donnée est traitée comme du code. Le modèle de l'UML est testé clé par clé, et les tests métier vérifient la cohérence avec les publications officielles.

---

## 4. Méthode statistique

### 4.1 Liens entre pays (H1, H2, H4, H5)

- **ρ de Spearman** : un lien de rang, robuste aux valeurs extrêmes, adapté à 22-27 points.
- **Droite des moindres carrés** pour lire la pente, et **pays atypiques** nommés (résidus standardisés).
- **Seuil de 5 %** pour parler d'un lien ; « non concluante » sinon.
- **Contrôle d'un facteur confondant** : le test est refait à l'intérieur de la seule zone euro.

### 4.2 Transmission (H3)

Corrélation entre le glissement annuel (en log) du TTF au mois t et celui de chaque poste au mois t + k, pour k = 0 à 12, avec la réponse observée sur 2021-2024. k* est le décalage qui maximise la corrélation. Les variations mensuelles servent de contrôle de robustesse. Un **test ADF** rappelle que ces séries sont très persistantes (p = 0,54 pour le TTF) : la lecture reste descriptive.

### 4.3 Contributions exactes

L'indice HICP est chaîné chaque décembre. La contribution de chaque grand poste se décompose donc **exactement** en deux morceaux, avant et après le décembre de référence, avec les pondérations de l'année et de l'année précédente. Résultat : la somme des quatre postes retombe sur l'inflation publiée, testé dans dbt.

### 4.4 Salaire réel

Indice des salaires (non désaisonnalisé) déflaté par le HICP. Chaque trimestre est comparé au **même trimestre de 2021**. Sans ce choix, le 4e trimestre, chargé en primes, paraît mécaniquement plus haut : l'Allemagne aurait affiché +0,1 % de salaire réel fin 2022 au lieu de −4,6 %.

### 4.5 « Fusée et plume »

Sur les moyennes mobiles sur 12 mois (les indices ne sont pas désaisonnalisés) : hausse jusqu'au pic, puis part de cette hausse effacée ensuite.

> **À retenir :** chaque méthode est simple, explicable et choisie pour la taille de l'échantillon ; aucune ne prétend prouver une causalité.

---

## 5. Dépendance et choc (H1, H2)

### H1 : gaz russe → pic d'inflation énergie

| Test (22 pays) | ρ | p | Lecture |
|---|---|---|---|
| Gaz russe → pic énergie | −0,07 | 0,77 | **pas de lien** |
| Gaz russe → pic d'inflation totale | 0,54 | 0,010 | lien positif |
| Gaz russe → inflation cumulée 2021-2024 | 0,49 | 0,020 | lien positif |
| Gaz russe → durée au-dessus de 5 % | 0,58 | 0,005 | lien positif |
| **Zone euro seule** : gaz russe → durée | 0,27 | 0,32 | **le lien disparaît** |

Le prix de détail de l'énergie ne suit pas l'origine du gaz : il suit la façon dont il est facturé (§6). Les pays les plus dépendants ont bien eu une inflation **plus forte et plus longue**, mais ce sont surtout des pays d'Europe centrale et orientale, souvent hors zone euro (politique monétaire, dynamique salariale). Dans la zone euro seule, le lien n'est plus significatif : la dépendance n'est probablement pas la seule cause.

Pays atypiques : les **Pays-Bas** (pic énergie très au-dessus de la droite), **Malte** (très en dessous, prix régulés), l'**Estonie**.

### H2 : mix peu fossile → prix de l'électricité

ρ = 0,19, p = 0,35 sur 27 pays : **non concluante**. Exemple parlant : la France (8,9 % d'électricité fossile) et l'Espagne (32,7 %) ont des pics très différents, mais pour une raison de **formation des prix** (bouclier contre tarif indexé), pas de mix.

### Les cinq pays du récit

| Pays | Gaz russe 2021 | Électricité fossile 2021 | Pic énergie | Pic total | Inflation cumulée 2021-2024 | Plus long épisode > 5 % |
|---|---|---|---|---|---|---|
| France | 23,7 % | 8,9 % | 33,8 % | 7,3 % (février 2023) | 16,9 % | 19 mois |
| Allemagne | 65,4 % | 47,9 % | 44,2 % | 11,6 % (octobre 2022) | 23,6 % | 22 mois |
| Italie | 40,0 % | 59,3 % | 71,7 % | 12,6 % (octobre 2022) | 19,2 % | 21 mois |
| Espagne | 8,7 % | 32,7 % | 60,3 % | 10,7 % (juillet 2022) | 19,4 % | 17 mois |
| Pologne | 56,6 % | 82,9 % | 38,8 % | 17,2 % (février 2023) | 37,4 % | 28 mois |

> **À retenir :** même choc, inflations différentes. La dépendance au gaz russe accompagne une inflation plus longue, mais n'explique pas le pic de l'énergie ; c'est la formation des prix qui fait la différence.

---

## 6. Transmission et contributions (H3)

### Délais de transmission (k*, en mois)

| Zone | Gaz | Électricité | Énergie | Alimentation |
|---|---|---|---|---|
| Zone euro | 4 | 5 | 4 | 12 ou plus |
| Espagne | – | **0** (ρ 0,87) | 0 | 12 ou plus |
| Italie | – | 5 | 5 | 12 ou plus |
| Allemagne | – | **11** | 6 | 12 ou plus |
| France | – | lien rompu (ρ max −0,10) | 4 | 12 ou plus |
| Pologne | – | lien faible (ρ max 0,10) | 6 | 12 ou plus |

Lecture : en **Espagne**, le tarif réglementé est indexé sur le marché de gros, l'électricité suit le TTF **le mois même**. En **Allemagne**, les contrats sont annuels : 11 mois. En **France**, le bouclier tarifaire **rompt le lien** ; la hausse arrive plus tard, lissée (la vidéo le montre : fin 2024, l'électricité française est au-dessus de l'espagnole). L'alimentation culmine au moins 12 mois après le TTF, comme prévu par H3.

### Contributions à l'inflation

Le dashboard décompose, mois par mois et pour chaque pays, l'inflation en quatre contributions : énergie, alimentation, biens industriels, services. Dans la zone euro, l'énergie porte d'abord la hausse en 2022, puis l'alimentation et les services prennent le relais en 2023, quand l'énergie redevient négative.

### « Fusée et plume »

| Série (zone euro) | Hausse jusqu'au pic | Part de la hausse effacée |
|---|---|---|
| Gaz, marché (TTF) | +1 175 % | **81 %** |
| Gaz au détail | +83 % | 26 % |
| Électricité au détail | +54 % | 19 % |
| Énergie | +59 % | 18 % |
| Alimentation | +26 % | **0 % (cliquet)** |
| Services | +14 % | 0 % (cliquet) |

> **À retenir :** l'ordre de transmission est celui attendu (énergie, puis alimentation et services), mais le délai dépend du pays ; et les prix montent en fusée sans redescendre.

---

## 7. Restitution : dashboard et simulateur

### Contenu, dans l'ordre du récit

Problème → Démarche → Découvertes → Recommandations :
1. Héros : la question et trois chiffres du choc, animés depuis leur valeur de référence.
2. **La dépendance** : le flux du gaz russe (Three.js) et le classement UE-27 gaz russe / électricité fossile.
3. **Le choc** : TTF et Brent rebasés, échelle logarithmique, 12 événements du conflit annotés et sourcés.
4. **La transmission** : carte de chaleur des corrélations décalées (k* entouré) et « fusée et plume ».
5. **Ce qui a fait l'inflation** : contributions empilées, avec un sélecteur de pays.
6. **Dépendance → inflation ?** : le nuage UE-27, cinq relations testables, ρ et statut affichés.
7. **Les aides et le pouvoir d'achat** : aides en % du PIB, salaire réel trimestriel.
8. **Profils de pays** : la galerie des 5 profils.
9. **Contexte** : le soutien à l'Ukraine, en présentation neutre.
10. **Simulateur** et **Méthode et limites** (avec le modèle en étoile).

### Choix de design

- **Nuit profonde et braise** (`#080810`, accent `#f4a259`) : la braise est la couleur de l'énergie, donc du sujet. Même structure de tokens et même typographie qu'Orium Lab (Playfair Display, Plus Jakarta Sans, JetBrains Mono).
- **Une couleur ET une icône par poste** : carburant, électricité, gaz, alimentation, services, biens, énergie. La palette a été **validée par script** : séparation pour les daltonismes protan et deutan, séparation en vision normale, contraste sur le fond. L'ordre des séries est choisi pour qu'alimentation (vert) et électricité (ambre) ne se touchent jamais.
- **Écarts** : rouge au-dessus, vert en dessous, toujours avec une flèche et un signe.
- **Mise en page éditoriale** : en-têtes collants à gauche, contenu à droite.

### Le fil directeur : le voyage d'une molécule de gaz

Une **scène Three.js unique**, fixée derrière toute la page, change de forme à chaque chapitre ; un shader mélange six formes précalculées :

| Chapitre | Forme du gaz | Donnée qui la pilote |
|---|---|---|
| La question | une sphère calme | — |
| La dépendance | un flux d'est en ouest | — |
| Le choc | le gaz chauffe du bleu à la braise | **le vrai TTF du mois affiché** dans le scrollytelling |
| Transmission, contributions | quatre bandes, une par grand poste | couleurs de l'énergie, l'alimentation, les biens, les services |
| Dépendance → inflation | la carte des 27 pays en particules | centres géographiques des pays |
| Aides, contexte | le gaz refroidit, se ternit | — |
| Profils | cinq amas | taille de chaque profil k-means |
| Méthode, coulisses | une grille | — |

Autour : un **rail** à gauche (un fil qui se remplit au défilement, un nœud par chapitre), un **scrollytelling du choc** (le graphique reste épinglé, chaque cran de défilement avance d'un mois, les événements du conflit apparaissent à leur date), des titres révélés mot à mot et des contenus dévoilés par rideau (GSAP ScrollTrigger), un bandeau des chiffres clés, un curseur lumineux (souris seulement), des cartes qui s'inclinent sous le pointeur, et le **flux du gaz russe** (deuxième scène Three.js) dans « La dépendance », posé sur une carte de l'Europe (contours Natural Earth 1:50 m, projetés hors navigateur avec la même projection que la scène 3D) où chaque pays de l'UE est coloré selon sa part de gaz russe de l'année affichée et les pays à origine masquée sont hachurés. L'intensité du fond baisse derrière les graphiques denses : la lecture passe avant l'effet.

### Sous le capot

La dernière section montre le chemin de chaque chiffre (pipeline animé), la pile technique réelle (logos simple-icons) et **onze méthodes**, chacune avec une mini-animation construite sur les vraies données, son rôle, son emplacement dans le code et son résultat : k-means, silhouette, algorithme hongrois, régression linéaire, Spearman, corrélations décalées, test ADF, contributions exactes, panier de Laspeyres, moyenne mobile, arrondi « à la Python ». Une carte « Écartés, et pourquoi » explique l'absence de forêt aléatoire, de réseaux de neurones et de régression multiple causale : 27 pays ne permettent pas de les valider.

### Le simulateur

L'utilisateur choisit son pays et son budget (6 postes), ou un profil type (« simulé »), et éventuellement son salaire. Il obtient son inflation ressentie mois par mois, son pic, l'écart avec l'inflation officielle, la hausse cumulée de ses prix depuis 2021, son pouvoir d'achat, et le même panier dans un autre pays. Exemple de référence : un ménage rural chauffé au gaz en France a un pic d'inflation ressentie de 11,8 % (juin 2022), contre 7,3 % officiellement.

### Performance et accessibilité

- **JS initial : 91 Ko gzip.** GSAP, Recharts, Three.js (130 Ko) et la section « Sous le capot » sont chargés à la demande ; le fond 3D n'est monté qu'une fois le navigateur inactif, se met en pause quand l'onglet est masqué et limite la densité de pixels.
- **CSP de production** (Cloudflare Pages, `dashboard/public/_headers` ; même politique dans `vercel.json`) vérifiée sur le site en ligne : aucune violation ; en-têtes HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- `prefers-reduced-motion` respecté (une image fixe par chapitre, pas de scrollytelling épinglé, pas de curseur), `aria-live` sur le résultat du simulateur, `role="alert"` sur les erreurs, focus visible, tous les champs libellés, tableaux équivalents pour les lecteurs d'écran, **aucun débordement à 375 px** (mesuré dans un vrai viewport de 375 px).

> **À retenir :** chaque animation porte une donnée ou une transition du récit (le gaz chauffe avec le vrai TTF, se range en postes, en pays, en profils) ; et le site reste léger et lisible.

---

## 8. La vidéo (53 s, voix off)

Réalisée avec **Remotion** (vidéo en React, image par image, déterministe), elle lit **le même contrat JSON**. La voix off est générée avec **ElevenLabs** (voix française grave et cinématique), et chaque élément apparaît **au mot près** : le minutage vient d'une transcription automatique, versionnée avec l'audio. Les sous-titres sont tirés de cette transcription.

| Temps | Scène | Ce que dit la voix |
|---|---|---|
| 0-11 s | La date, puis la question mot à mot | « 24 février 2022… notre dépendance au gaz russe a-t-elle fait nos prix ? » |
| 11-19 s | 10 flammes : 41 % → 9 % | La part russe du gaz importé, 2021 → 2023 |
| 19-26 s | Le TTF se trace, 236 €/MWh, ×19,5 | « Près de vingt fois son prix d'avant la crise » |
| 26-33 s | L'inflation, la Pologne, l'Italie, la France | Les pics, nommés au moment où ils s'affichent |
| 33-43 s | Électricité : Espagne contre France | « Même choc, deux factures » ; le bouclier lisse et repousse |
| 43-48 s | Le pipeline | Données publiques, modèle testé, simulateur |
| 48-53 s | Titre et appel | « Et votre panier ? » |

Le contrôle qualité est fait sur **des images extraites du MP4 rendu**. Il a révélé des étiquettes qui se chevauchaient, et surtout un risque de contresens dans la scène France/Espagne, corrigé par une phrase explicite.

> **À retenir :** la vidéo n'invente rien : chaque chiffre vient de l'export, et chaque animation est calée sur la phrase qui l'annonce.

---

## 9. Aides, pouvoir d'achat, profils de pays et simulateur (H4, H5)

### H4 : les aides ont-elles amorti le choc ?

- Aides aux ménages de **0,2 à 4,6 % du PIB 2022** (planchers Bruegel). France 3,3 %, Allemagne 3,4 %, Italie 2,8 %, Espagne 1,9 %, Pologne 1,9 %.
- Aides ↔ pic d'inflation énergie : **ρ = −0,01, p = 0,96**. Même en isolant les aides qui portent sur les **prix** (boucliers, baisses de taxes) : ρ = −0,02. **Pas de lien visible.**
- Explications possibles, sans pouvoir trancher : les pays les plus touchés ont aussi dépensé le plus (causalité inverse), et un montant budgétaire ne dit rien de la date ni du ciblage.
- **Salaire réel** : passé sous son niveau de 2021 dans **24 pays sur 25**. Pire trimestre : Italie −12,4 %, Allemagne −7,8 %, Espagne −6,3 %, France −4,4 %, Pologne −4,3 %. Fin 2024 : Italie encore −5,7 %, France −1,9 %, Pologne +11,8 % (rattrapage salarial).

### Profils de pays (k-means)

- **Variables** : gaz russe 2021, électricité fossile 2021, aides aux ménages (% du PIB), pic d'inflation, pire écart de salaire réel ; standardisées.
- **Choix de k** : silhouette pour k = 2 à 6 : 0,20 / 0,22 / 0,25 / **0,28** / 0,30. **Règle écrite** : le plus grand k entre 3 et 5 dont la silhouette est à 0,02 du maximum, soit **k = 5**. k = 6 a une silhouette un peu plus haute, mais il isole un groupe de 2 pays seulement (tailles 2, 3, 3, 3, 5, 6, contre 3, 3, 5, 5, 6 pour k = 5).
- **Ajustement sur 22 pays** aux données complètes ; l'Autriche, le Danemark, la Croatie, la Suède et la Slovénie sont **rattachés** au profil le plus proche sur les variables disponibles, et signalés.
- **Noms tirés des centroïdes** par une affectation optimale (algorithme hongrois) entre clusters et règles écrites : le nom suit les données, pas nos attentes.

| Profil | Pays | Signature (centroïde) |
|---|---|---|
| Gaz russe, salaires en recul | CZ, EE, LT, LV, SK | gaz russe 63 %, pic 20,8 %, salaire réel −12,9 % |
| Gaz russe, salaires qui suivent | BG, HU, RO | gaz russe 84 %, pic 18,8 %, salaire réel −1,7 % |
| Électricité fossile sous bouclier | DE, EL, IT, MT, NL, PT | aides 3,8 % du PIB, électricité fossile 59 % |
| Électricité fossile, peu d'aides | CY, IE, PL | électricité fossile 77 %, aides 1,1 % du PIB |
| Électricité bas carbone | AT, BE, DK, ES, FI, FR, HR, LU, SE, SI | électricité fossile 20 %, pic 10,1 % |

C'est une **lecture structurée** de 27 pays, pas une découverte statistique.

### H5 : le soutien à l'Ukraine (contexte)

Soutien bilatéral alloué, en % du PIB 2021 (Kiel Institute) ↔ part du gaz russe : **ρ = 0,14, p = 0,54**, pas de lien. Ce volet est **descriptif** : il décrit et cite la source, sans lecture politique.

### Le simulateur

`simulator.basket.simulate` (Python) et `simulateBasket` (TypeScript) donnent des résultats **identiques au centime** sur les 9 cas de référence générés par Python. Pour y arriver, la version TypeScript reproduit l'arrondi de Python (au demi pair, sur la valeur décimale exacte) : `Math.round` aurait divergé sur certains nombres.

> **À retenir :** les aides n'expliquent pas les écarts de pic, et le salaire réel a reculé presque partout ; les profils donnent une lecture en familles de pays, honnêtement étiquetée.

---

## 10. Limites et biais

1. **Corrélation n'est pas causalité.** Facteurs concurrents : reprise post-Covid, chaînes logistiques, politique monétaire de la BCE, change EUR/USD, sécheresse 2022 (hydroélectricité et nucléaire).
2. **27 points** : les liens entre pays sont fragiles et sensibles à quelques pays.
3. **Facteur confondant géographique** : les pays les plus dépendants sont aussi d'Europe centrale et orientale.
4. **Origine du gaz masquée** pour 4 pays, exclus de H1.
5. **Aides Bruegel arrêtées en janvier 2023** : planchers, budgets annoncés et non dépenses réalisées.
6. **Salaires** : indice du coût salarial, pas de salaires mensuels ; absent pour le Danemark et la Suède.
7. **Corrélations décalées** sur des séries persistantes : lecture descriptive.
8. **Profils types du simulateur** : hypothèses écrites, étiquetées « simulé » ; seul le panier moyen du pays vient des pondérations publiques.

> **À retenir :** chaque limite est écrite sur le site, dans le dossier et dans le code ; aucune n'est cachée derrière un graphique.

---

## 11. Questions probables du jury

**« Vous prouvez que la guerre a causé l'inflation ? »**
Non, et je ne le prétends pas. Je mesure des liens et des délais. Le contrôle zone euro montre même qu'un lien qui semblait fort (dépendance ↔ durée) s'affaiblit quand on retire un facteur géographique.

**« Et les autres facteurs ? »**
Je les nomme partout : reprise post-Covid, logistique, BCE, change, sécheresse 2022. Le TTF avait d'ailleurs commencé à monter dès l'automne 2021, avant l'invasion.

**« Pourquoi l'UE-27 et pas seulement 5 pays ? »**
Cinq points ne permettent aucune corrélation. Les 27 pays servent aux tests et au clustering ; les 5 pays servent au récit.

**« Vos hypothèses ne sont pas confirmées : c'est un échec ? »**
Non. C'est le résultat. La réponse « c'est la formation des prix plus que l'origine du gaz » est plus utile qu'une confirmation forcée.

**« Pourquoi un modèle en étoile et dbt ? »**
Pour la traçabilité et les tests : chaque relation de l'UML est testée, les règles métier sont en SQL versionné, la cohérence avec l'INSEE est vérifiée. Une commande reconstruit tout.

**« Pourquoi deux implémentations du simulateur ? »**
Le site doit répondre instantanément, sans serveur ; l'analyse se fait en Python. Le risque de divergence est couvert par des cas de référence, vérifiés à l'identique.

**« Pourquoi k = 5 ? »**
Règle écrite avant de regarder les noms : le plus grand k entre 3 et 5 dont la silhouette est à 0,02 du maximum. k = 6 isolerait un groupe de 2 pays seulement.

**« Le volet Ukraine n'est-il pas politique ? »**
Il est descriptif : une source reconnue (Kiel Institute), un ratio au PIB, un test, aucun commentaire de valeur.

**« Qu'est-ce qui vous a surpris ? »**
Que l'électricité espagnole suive le TTF le mois même quand la française est déconnectée ; et que l'alimentation et les services n'aient rien effacé de leur hausse.

> **À retenir :** les réponses s'appuient toutes sur un chiffre de l'export ou sur une limite déjà écrite ; aucune ne demande de défendre une causalité.

---

## 12. Reproductibilité

Voir le [README](../../README.md) : une suite de commandes `uv run …`, des sources publiques au site.

| Élément | Où |
|---|---|
| Données sources | téléchargées par script, non versionnées (`data/raw/`) |
| Fichier Bruegel | déposé à la main, vérifié par `scripts/check_manual.py` |
| Export (contrat) | `data/exports/energy_prices.json`, versionné |
| Dashboard | `dashboard/` (React), site statique |
| Vidéo | `video/` (Remotion), rendu dans `docs/jury/prix-du-choc-pitch.mp4` |
| Figures du dossier | `scripts/render_jury_figures.mjs` ; `scripts/render_uml.mjs` pour le diagramme du modèle (site et dossier) |
| Ce dossier en Word | `scripts/build_dossier_docx.js` |

> **À retenir :** tout le projet se reconstruit depuis les sources publiques, et chaque chiffre affiché remonte à une ligne de code testée.
