# Le prix du choc : guide de présentation

> **Pour présenter le projet, élément par élément, avec un visuel pour chacun.**
> Site : <https://le-prix-du-choc.pages.dev> · Dossier de conception : [`DOSSIER_JURY.md`](DOSSIER_JURY.md) · Vidéo : [`prix-du-choc-pitch.mp4`](prix-du-choc-pitch.mp4)

Ce guide complète le dossier jury. Le dossier **justifie** chaque choix ; ce guide aide à **l'expliquer à voix haute**. Pour chaque élément : ce que c'est, comment le dire simplement, ce qu'il faut montrer, la phrase à retenir et la question qui risque de tomber. Toutes les captures viennent du site réel, et tous les chiffres viennent de l'export `data/exports/energy_prices.json`.

---

## 1. Comment utiliser ce guide

### Trois niveaux de présentation

| Niveau | Durée | Contenu |
|---|---|---|
| Le pitch | 30 s | La question, la réponse, une preuve (ci-dessous) |
| La démo | 5 min | Le déroulé minuté du § 1, puis le site en direct |
| Les questions | libre | Les §§ 5 à 7 pour la technique, le § 14 pour les questions pièges |

### Le pitch en 30 secondes

> **À dire :** « En 2022, le prix du gaz européen a été multiplié par près de vingt. On pense spontanément que les pays les plus dépendants du gaz russe ont le plus souffert. J'ai testé cette idée sur les 27 pays de l'UE, de 2021 à 2024, avec des données publiques. Résultat : la dépendance accompagne une inflation plus longue, mais elle n'explique pas le pic de l'énergie. Ce qui fait la différence, c'est la façon dont l'énergie est facturée : un tarif indexé sur le marché en Espagne, un bouclier en France. »

### Déroulé conseillé pour une démo de 5 minutes

| Temps | Ce que je montre | Section du site | Ce que je dis en une phrase |
|---|---|---|---|
| 0:00 | La vidéo (53 s) | — | Elle pose le sujet ; tous ses chiffres viennent du même export que le site |
| 1:00 | Le héros et ses trois chiffres | 00 · La question | Le choc en trois nombres |
| 1:20 | La carte, bouton « Lecture 2019 → 2024 » | 01 · La dépendance | Le flux russe se tarit sous nos yeux |
| 1:50 | Le TTF qui se trace au défilement | 02 · Le choc | Les événements du conflit apparaissent à leur date |
| 2:20 | La carte de chaleur, onglets Espagne puis France | 03 · La transmission | Même choc, deux délais : 0 mois contre un lien rompu |
| 2:50 | Le nuage de points, onglet H1 | 05 · Dépendance → inflation ? | L'hypothèse de départ n'est pas confirmée, et c'est le résultat |
| 3:20 | Les aides, puis le salaire réel France | 06 · Aides | Pas de lien aides ↔ pic ; salaire réel en baisse presque partout |
| 3:50 | Le simulateur, profil « Ménage rural chauffé au gaz » | 09 · Et votre panier ? | L'inflation officielle est une moyenne |
| 4:20 | « Sous le capot » | 11 · Sous le capot | Le chemin de chaque chiffre et les méthodes |
| 4:45 | « Méthode et limites », lien « UML complet » | 10 · Méthode | Ce qu'il ne faut pas conclure |

> **Conseil :** ouvrir le site avant de commencer, faire défiler une fois jusqu'en bas (tout se charge), puis remonter.

---

## 2. Le projet en une image

![Section 00 · La question : la question et les trois chiffres du choc](guide/site-intro.png)

- **La question :** entre 2021 et 2024, la dépendance énergétique des pays européens à la Russie explique-t-elle l'ampleur et la durée de la hausse des prix, et les aides publiques ont-elles protégé le pouvoir d'achat ?
- **Les trois chiffres du choc :** le gaz européen (TTF) culmine à **236 €/MWh en août 2022**, soit **19,5 fois** sa moyenne 2019-2020 (12,1 €/MWh) ; l'inflation de la zone euro atteint **10,6 % en octobre 2022**.
- **La réponse courte, en trois points :**
  - la dépendance au gaz russe **n'explique pas le pic** de l'inflation de l'énergie (ρ = −0,07) ;
  - elle accompagne une inflation **plus forte et plus longue**, mais surtout en Europe centrale et orientale ; dans la seule zone euro, le lien disparaît ;
  - les aides publiques n'expliquent pas les écarts de pic (ρ = −0,01), et le salaire réel est passé sous son niveau de 2021 dans **24 pays sur 25**.

> **À dire :** « Ma question est simple, ma réponse est nuancée : ce n'est pas d'où vient le gaz qui a fait la facture, c'est comment on la calcule. »

---

## 3. La chaîne complète, de la source au site

![Architecture : des sources publiques au site, à la vidéo et au dossier](architecture.png)

### Comment l'expliquer

Une chaîne de montage en six postes. Chaque poste a une entrée, une sortie et un contrôle ; aucun chiffre ne saute une étape.

| Étape | Ce qui se passe | Outil | Contrôle |
|---|---|---|---|
| 1. Sources | Téléchargement des fichiers publics (Eurostat, Banque mondiale, BCE, INSEE, Ember, Bruegel, Kiel) | `scripts/download_*.py` | format vérifié à l'arrivée (une page d'erreur déguisée est refusée) |
| 2. Extraction | Mise à plat en tables longues (une ligne = un pays, un mois, une valeur) | `scripts/extract_*.py`, pandas | tests pytest |
| 3. Transformation | Nettoyage, modèle en étoile, indicateurs | dbt + DuckDB | 98 tests dbt |
| 4. Analyses | Statistiques, délais, profils de pays | `analysis/`, SciPy, statsmodels, scikit-learn | tests sur données synthétiques |
| 5. Contrat | Un seul fichier JSON avec tout ce que le site affiche | `scripts/export_energy_prices.py` | schéma versionné, cas de référence |
| 6. Restitution | Site, vidéo, dossier | React, Remotion, docx | parité Python ↔ TypeScript, CSP testée |

> **À dire :** « Le site ne calcule presque rien : il lit un fichier produit et testé en amont. C'est ce qui me permet de dire que chaque chiffre affiché remonte à une source publique. »

> **Si on me demande « pourquoi un JSON et pas une API ? » :** les données sont mensuelles et figées ; un fichier statique suffit, ne coûte rien à héberger et ne peut pas tomber en panne.

---

## 4. Les données

### Les sources, et ce que chacune apporte

| Source | Ce qu'elle donne | Où on le voit |
|---|---|---|
| Eurostat, HICP | Indices de prix par pays, par mois, par poste (27 pays × 21 postes) | Transmission, contributions, simulateur |
| Eurostat, pondérations | Le poids de chaque poste dans le panier | Contributions, simulateur |
| Eurostat, importations de gaz | Mensuel par pays frontière, annuel par pays d'origine | La dépendance |
| Eurostat, PIB, salaires | PIB trimestriel, indice du coût salarial | Aides en % du PIB, salaire réel |
| Banque mondiale (Pink Sheet) | Prix du TTF et du Brent, en dollars | Le choc |
| BCE | Taux de change, pour convertir en euros | Le choc |
| INSEE | IPC français | Test de cohérence avec Eurostat |
| Ember | Production électrique par source | Électricité fossile |
| Bruegel | Aides publiques aux ménages | Les aides |
| Kiel Institute | Soutien bilatéral à l'Ukraine | Le contexte |

### Les trois pièges évités

1. **Le mauvais gaz.** Le fichier « gaz » fourni au départ était le prix américain (Henry Hub), pas l'européen (TTF) : 8,79 $ contre 70,04 $ le MMBtu en août 2022. Il a été écarté.
2. **Le pays frontière.** Les importations mensuelles comptent le pays par lequel le gaz entre, pas celui d'où il vient : la Tchéquie y affichait 0 % de gaz russe, contre 100 % dans l'annuel par origine. La dépendance se mesure donc sur l'annuel.
3. **L'origine masquée.** L'Autriche, le Danemark, la Croatie et la Slovénie ne déclarent pas l'origine de leur gaz : ils sont exclus du test H1 et hachurés sur la carte.

> **À dire :** « J'ai vérifié les données avant de choisir la méthode. Sans ça, la Tchéquie serait apparue comme non dépendante, et le nuage de points aurait été faux. »

---

## 5. Le modèle de données (UML)

![Modèle de données : 4 dimensions en haut, 9 tables de faits en bas](modele_donnees.png)

### Comment le lire

- **En haut, les 4 dimensions** : ce qui sert à décrire. `Pays` (code, nom, zone euro), `Mois` (période, année, mois), `PosteCOICOP` (le poste de dépense : alimentation, électricité…), `SourceElec` (charbon, gaz, nucléaire…).
- **En bas, les 9 tables de faits** : ce qui se mesure. Par exemple, `IndicePrix` contient un indice **pour un pays, un mois et un poste**.
- **PK** (clé primaire) identifie une ligne ; **FK** (clé étrangère) pointe vers une dimension.
- **Les liens** se lisent ainsi : un pays a zéro, une ou plusieurs lignes d'indice ; chaque ligne d'indice a exactement un pays.

### Pourquoi une étoile

- Une table par phénomène, des dimensions partagées : on croise facilement l'inflation, les importations et les aides d'un même pays et d'un même mois.
- Chaque lien du schéma devient un **test automatique** : aucune ligne de fait ne peut pointer vers un pays ou un mois qui n'existe pas.

### Là où la réalité diffère du schéma (et c'est documenté)

| Prévu | Réel | Pourquoi |
|---|---|---|
| PIB et salaires mensuels | trimestriels | Eurostat ne publie pas de mensuel |
| Consommation mensuelle | annuelle | idem ; elle ne sert qu'à la structure du panier |
| Importations par partenaire | frontière (mensuel) et origine (annuel) | voir le piège n° 2 |
| Prix du gaz en dollars | converti en €/MWh | change BCE du mois |

> **À montrer :** sur le site, section « Méthode et limites », le lien **« UML complet »** ouvre ce diagramme en grand. Il est généré à partir de `docs/modele_donnees.md` par `pnpm uml` : le site, GitHub et ce guide affichent le même schéma.

---

## 6. dbt et les tests : la donnée traitée comme du code

### Comment l'expliquer

dbt est un outil qui transforme des tables avec du SQL versionné, en couches successives, et qui teste chaque étape. DuckDB est la base de données : un simple fichier, sans serveur.

| Couche | Rôle | Nombre |
|---|---|---|
| Seeds | Données de référence écrites à la main et sourcées : pays, postes, sources d'électricité, événements du conflit, anomalies connues | 5 |
| Staging | Une vue propre par fichier source : types, noms de colonnes, unités | 17 modèles |
| Core | Le modèle en étoile de l'UML (`dim_*`, `fct_*`) | 15 modèles |
| Marts | Les tables prêtes pour l'analyse : dépendance, panel de prix, contributions, aides, pouvoir d'achat, marché, Ukraine | 7 modèles |

### Les tests qui comptent à l'oral

- **98 tests dbt** : chaque clé, chaque lien de l'UML, et 9 tests métier.
- **La somme des contributions égale l'inflation publiée** (écart maximal 0,13 point, dû aux arrondis d'Eurostat).
- **L'INSEE et Eurostat racontent la même histoire pour la France** : écart borné, même mois de pic.
- **Les quatre grands postes pèsent 1 000 ‰** dans chaque pays et chaque année.
- Plus **46 tests Python** et **25 tests TypeScript**.

> **À dire :** « Une commande, `dbt build`, reconstruit tout l'entrepôt et lance les 98 tests. Si une source change de format, ça casse tout de suite, pas pendant la soutenance. »

### Montrer les modèles : la documentation dbt

Si on te demande « montre tes modèles », ouvre la documentation générée par dbt. Elle décrit chaque table, chaque colonne et chaque test, et contient le **graphe de lignage** : de chaque source jusqu'au site.

```
cd dbt
uv run dbt docs generate
uv run dbt docs serve          # ouvre http://localhost:8080
```

Sans terminal le jour J : `uv run dbt docs generate --static` produit un seul fichier, `dbt/target/static_index.html`, qui s'ouvre dans le navigateur.

| À montrer | Où cliquer | Ce que ça prouve |
|---|---|---|
| La page d'accueil | *Overview* | La question et le chemin d'un chiffre, couche par couche |
| Un modèle, par exemple `mart_contributions` | barre de recherche | Sa description, ses colonnes, son SQL (*Source*, *Compiled*) et ses tests |
| **Le graphe complet** | exposure *Site · Le prix du choc*, bouton en bas à droite, puis plein écran | Les seeds et les sources à gauche, staging, core, marts, puis le site à droite |
| Les tests métier | *Project* → `energie_prix` → `tests` | Chaque test est décrit en une phrase |

> **Astuce :** dans le graphe, le champ `--select` accepte `+exposure:site_le_prix_du_choc` : tout ce dont dépend le site, et rien d'autre.

Les **exposures** sont les consommateurs déclarés de l'entrepôt : le site, le simulateur et la vidéo. Elles apparaissent au bout du graphe, ce qui permet de répondre à « à quoi sert cette table ? » en un clic.

---

## 7. Les méthodes, une par une

Chaque carte vient de la section « Sous le capot » du site. L'animation de chaque carte est construite sur les vraies données.

### 7.1 Corrélation de Spearman

![Carte « Corrélation de Spearman »](guide/algo-05.png)

- **En une phrase :** mesure si deux variables montent ensemble, en comparant des **classements** plutôt que des valeurs.
- **Pourquoi elle :** avec 22 à 27 pays, une seule valeur extrême peut fausser une corrélation classique ; les rangs y résistent.
- **Comment lire ρ :** de −1 (l'un monte, l'autre descend) à +1 (ils montent ensemble) ; près de 0, pas de lien. La **p-value** dit si le lien pourrait être dû au hasard : au-dessus de 5 %, on dit « non concluant ».
- **Résultat :** gaz russe ↔ pic de l'énergie : ρ = −0,07, p = 0,77, pas de lien.

### 7.2 Régression linéaire (OLS)

![Carte « Régression linéaire (OLS) »](guide/algo-04.png)

- **En une phrase :** trace la droite qui passe au plus près des points, pour lire une pente.
- **Pourquoi :** elle sert à **visualiser** la tendance et à repérer les **pays atypiques**, ceux qui sont loin de la droite (Pays-Bas, Malte, Estonie).
- **Piège :** la droite n'est pas un modèle causal ; le test de lien, c'est Spearman.

### 7.3 Corrélations décalées

![Carte « Corrélations décalées »](guide/algo-06.png)

- **En une phrase :** on compare le prix du gaz d'un mois avec les prix en rayon 0, 1, 2… 12 mois plus tard, et on garde le décalage où le lien est le plus fort (k*).
- **Résultat :** en zone euro, l'énergie suit le TTF avec 4 mois de décalage, l'électricité 5, l'alimentation 12 mois ou plus. En Espagne, l'électricité suit **le mois même** ; en France, le lien est rompu par le bouclier.

### 7.4 Test de Dickey-Fuller (ADF)

![Carte « Test de Dickey-Fuller (ADF) »](guide/algo-07.png)

- **En une phrase :** vérifie si une série « revient vers sa moyenne » ou dérive durablement.
- **Pourquoi :** deux séries qui dérivent en même temps peuvent paraître liées sans l'être. Le TTF dérive (p = 0,54) : la lecture des corrélations décalées reste donc **descriptive**.

> **À dire :** « J'ai fait le test qui aurait pu invalider ma propre méthode, et j'en ai tiré la conséquence : je décris des délais, je ne prouve pas de causalité. »

### 7.5 Contributions exactes

![Carte « Contributions exactes »](guide/algo-08.png)

- **En une phrase :** l'inflation d'un mois se découpe en quatre morceaux (énergie, alimentation, biens, services) dont la somme retombe exactement sur le chiffre publié.
- **La difficulté :** l'indice européen est « chaîné » chaque décembre, avec des poids qui changent chaque année. La décomposition tient compte des deux années. C'est testé dans dbt.

### 7.6 Moyenne mobile sur 12 mois (« fusée et plume »)

![Carte « Moyenne mobile sur 12 mois »](guide/algo-10.png)

- **En une phrase :** on lisse chaque série sur 12 mois pour effacer les saisons (soldes, chauffage), puis on mesure la part de la hausse qui a été effacée après le pic.
- **Résultat (zone euro) :** le TTF a effacé 81 % de sa hausse, l'énergie au détail 18 %, l'alimentation et les services **0 %** : les prix montent en fusée et redescendent en plume, voire pas du tout (effet cliquet).

### 7.7 k-means

![Carte « k-means »](guide/algo-01.png)

- **En une phrase :** regroupe les pays qui se ressemblent sur cinq variables (gaz russe, électricité fossile, aides, pic d'inflation, salaire réel), mises à la même échelle.
- **Résultat :** 5 profils de pays (§ 8, chapitre 07).
- **Piège :** avec 27 pays, c'est une **lecture structurée**, pas une découverte.

### 7.8 Silhouette et coude

![Carte « Silhouette et coude »](guide/algo-02.png)

- **En une phrase :** la silhouette note si chaque pays est bien dans son groupe (proche des siens, loin des autres).
- **Le choix de k = 5 :** règle écrite **avant** de regarder les résultats : le plus grand k entre 3 et 5 dont la silhouette est à 0,02 du maximum. k = 6 a une silhouette un peu plus haute, mais il isole un groupe de seulement 2 pays.

### 7.9 Algorithme hongrois

![Carte « Algorithme hongrois »](guide/algo-03.png)

- **En une phrase :** donne un nom à chaque groupe en associant de façon optimale les groupes et des règles écrites (« gaz russe élevé », « électricité fossile »…).
- **Pourquoi :** le nom suit les données, pas nos attentes ; on ne choisit pas les étiquettes à la main.

### 7.10 Panier fixe (Laspeyres)

![Carte « Panier fixe (Laspeyres) »](guide/algo-09.png)

- **En une phrase :** l'inflation d'un panier, c'est la moyenne des hausses de prix de chaque poste, pondérée par la part de ce poste dans votre budget.
- **Exemple pour l'oral :** si vous dépensez 10 % en gaz et que le gaz augmente de 50 %, cette ligne ajoute 5 points à votre inflation.
- **Où :** le simulateur (§ 9).

### 7.11 Arrondi « à la Python »

![Carte « Arrondi à la Python »](guide/algo-11.png)

- **En une phrase :** Python arrondit les « 5 » au chiffre pair (2,675 → 2,67), JavaScript non. Le site reproduit l'arrondi de Python.
- **Pourquoi c'est important :** le simulateur existe en Python (analyse) et en TypeScript (site). Sans ce détail, les deux versions divergeraient sur certains centimes. Résultat : **identiques sur les 9 cas de référence**.

### 7.12 Ce qui a été écarté, et pourquoi

![Carte « Écartés, et pourquoi »](guide/algo-ecartes.png)

- **Forêt aléatoire :** des centaines d'arbres pour 27 pays, le modèle apprendrait le bruit.
- **Réseaux de neurones :** faits pour des milliers d'exemples ; ici 48 mois et 27 pays.
- **Régression multiple causale :** il faudrait contrôler la BCE, le change, la logistique, la sécheresse : plus de variables que de pays.

> **À dire :** « J'ai choisi les méthodes les plus simples qui répondent à la question avec 27 pays. Une méthode plus sophistiquée aurait donné une fausse impression de précision. »

---

## 8. Le site, chapitre par chapitre

### Le fil directeur : le voyage d'une molécule de gaz

Une seule scène 3D (Three.js), fixée derrière toute la page, change de forme à chaque chapitre : une sphère calme (la question), un flux d'est en ouest (la dépendance), un gaz qui chauffe du bleu à la braise **au rythme du vrai prix du TTF** (le choc), quatre bandes de couleur, une par grand poste (transmission), 27 points placés sur la carte (dépendance → inflation), un gaz qui refroidit (aides), cinq amas, un par profil (profils), une grille (méthode). Son intensité baisse derrière les graphiques denses : la lecture passe avant l'effet.

> **À dire :** « Les animations ne sont pas décoratives : chacune porte une donnée ou une transition du récit. »

### 01 · La dépendance

![Section 01 · La dépendance : carte du gaz russe et classement UE-27](guide/site-dependance.png)

- **Ce qu'on voit :** une carte de l'Europe ; chaque pays est coloré selon sa part de gaz russe de l'année choisie, et des particules partent de Russie vers chaque pays. En dessous, le classement des 27 pays : gaz russe (bleu) et électricité d'origine fossile (ambre).
- **À montrer en direct :** le bouton **« Lecture 2019 → 2024 »** : le flux se tarit année après année.
- **Chiffre clé :** en 2021, **40,9 %** du gaz importé par l'UE venait de Russie (153,2 Md m³).
- **Détail à savoir expliquer :** les pays hachurés et marqués « ? » ne déclarent pas l'origine de leur gaz.

### 02 · Le choc

![Section 02 · Le choc : le TTF tracé mois par mois, événements du conflit](guide/site-choc.png)

- **Ce qu'on voit :** le prix du gaz européen (TTF) en échelle logarithmique, avec le pétrole (Brent) en pointillés ; chaque cran de défilement avance d'un mois, et les événements du conflit apparaissent à leur date.
- **Chiffre clé :** 236 €/MWh en août 2022 (×19,5) ; encore 45 €/MWh fin 2024 (×3,7).
- **À dire :** « Le prix monte dès l'automne 2021, avant l'invasion : la guerre amplifie un choc déjà en cours. »
- **Pourquoi l'échelle logarithmique :** elle montre les variations en pourcentage ; sans elle, 2019-2020 serait une ligne plate.

### 03 · La transmission

![Section 03 · La transmission : délais de transmission et « fusée et plume »](guide/site-transmission.png)

- **Ce qu'on voit :** une carte de chaleur : en ligne, les postes ; en colonne, le décalage en mois. Plus la case est orange, plus le lien est fort ; la case entourée est le meilleur décalage (k*). En dessous, la part de la hausse effacée après le pic.
- **À montrer en direct :** l'onglet **Espagne** (électricité : 0 mois), puis **France** (lien rompu par le bouclier).
- **À dire :** « Même choc de marché, deux mécanismes de facture : l'un transmet tout de suite, l'autre lisse et repousse. »

### 04 · Ce qui a fait l'inflation

![Section 04 · Les contributions des quatre grands postes à l'inflation](guide/site-contributions.png)

- **Ce qu'on voit :** chaque barre est un mois, découpée en énergie (orange), alimentation (vert), biens (rose) et services (violet) ; la ligne blanche est l'inflation publiée.
- **La lecture :** en 2022, l'énergie porte la hausse ; en 2023, elle devient négative, et l'alimentation puis les services prennent le relais.
- **À montrer :** le sélecteur de pays.

### 05 · Dépendance → inflation ?

![Section 05 · Le test des hypothèses sur les pays de l'UE](guide/site-nuage.png)

- **Ce qu'on voit :** un point par pays ; en braise, les 5 pays du récit. Les onglets changent la relation testée ; ρ, p et le statut sont affichés.
- **Les résultats à connaître :**

| Relation (22 pays) | ρ | p | Lecture |
|---|---|---|---|
| Gaz russe → pic énergie | −0,07 | 0,77 | pas de lien |
| Gaz russe → pic d'inflation totale | 0,54 | 0,010 | lien positif |
| Gaz russe → durée au-dessus de 5 % | 0,58 | 0,005 | lien positif |
| Idem, **zone euro seule** | 0,27 | 0,32 | le lien disparaît |
| Électricité fossile → prix de l'électricité (27 pays) | 0,19 | 0,35 | pas de lien |

> **À dire :** « Mon hypothèse de départ n'est pas confirmée. Ce n'est pas un échec : c'est le résultat, et il est plus utile qu'une confirmation forcée. »

### 06 · Les aides et le pouvoir d'achat

![Section 06 · Aides aux ménages en % du PIB et salaire réel](guide/site-aides.png)

- **Ce qu'on voit :** les aides aux ménages de chaque pays en % du PIB 2022 (de 0,2 % pour la Hongrie à 4,6 % pour Malte), puis le salaire réel trimestre par trimestre, comparé au même trimestre de 2021.
- **Chiffres clés :** aides ↔ pic de l'énergie : ρ = −0,01 (pas de lien). France : pire écart du salaire réel −4,4 % (2e trimestre 2023), encore −1,9 % fin 2024.
- **Pourquoi « même trimestre de 2021 » :** les salaires du 4e trimestre contiennent les primes ; sans cette précaution, l'Allemagne aurait semblé gagner du pouvoir d'achat fin 2022.
- **Limite à dire avant qu'on la pose :** les montants Bruegel s'arrêtent en janvier 2023, ce sont des planchers.

### 07 · Profils de pays

![Section 07 · Les cinq profils de pays issus du k-means](guide/site-profils.png)

- **Ce qu'on voit :** cinq familles de pays, chacune avec sa « signature » (les valeurs moyennes du groupe) ; l'astérisque marque les pays rattachés faute de données complètes ; à droite, la silhouette pour chaque k.
- **À dire :** « Ces profils sont une façon de lire 27 pays en cinq familles ; je ne les présente pas comme une loi. »

### 08 · Le soutien à l'Ukraine

![Section 08 · Le soutien bilatéral à l'Ukraine, en % du PIB](guide/site-contexte.png)

- **Ce qu'on voit :** le soutien bilatéral alloué par chaque pays de l'UE, en % de son PIB (source : Kiel Institute).
- **Résultat :** aucun lien avec la dépendance au gaz russe (ρ = 0,14, p = 0,54).
- **Posture à tenir :** ce volet est **descriptif et neutre** : une source reconnue, un ratio, un test, aucun commentaire de valeur.

### 09 · Et votre panier ? (le simulateur)

![Section 09 · Le simulateur : votre inflation ressentie](guide/site-simulateur.png)

Voir le § 9.

### 10 · Méthode et limites

![Section 10 · Méthode, modèle en étoile et limites](guide/site-methode.png)

- **Ce qu'on voit :** les tables du modèle (bordure en pointillés : grain réel différent de l'UML), le lien **« UML complet »**, et la liste des limites.
- **À dire :** « Chaque limite est écrite sur le site, pas seulement dans le dossier. »

### 11 · Sous le capot

![Section 11 · Sous le capot : le chemin des chiffres et la pile technique](guide/site-coulisses.png)

- **Ce qu'on voit :** le chemin de chaque chiffre en six étapes, toutes les technologies regroupées par usage, puis les onze méthodes (§ 7).

---

## 9. Le simulateur en détail

### Ce qu'il fait

L'utilisateur choisit son pays et répartit son budget entre six postes (carburant, électricité, gaz, alimentation, services, biens), ou part d'un profil type. Il peut ajouter son salaire de 2021. Le site calcule :

- son **inflation ressentie**, mois par mois, comparée à l'inflation officielle ;
- son **pic** et l'**écart moyen** avec l'officiel ;
- la **hausse cumulée** de ses prix depuis janvier 2021 ;
- son **pouvoir d'achat** fin 2024, si le salaire est renseigné ;
- **le même panier dans un autre pays**.

### Les exemples à citer

- **Panier moyen français :** pic de 7,2 % (avril 2023), hausse cumulée de +16,3 % fin 2024. Le même panier en Allemagne : pic de 9,5 % (octobre 2022), hausse de 22,4 %.
- **Ménage rural chauffé au gaz en France :** pic ressenti de **11,8 %** (juin 2022), contre 7,3 % pour l'inflation officielle.

### Comment il garantit ses chiffres

- Les pondérations du panier moyen viennent d'Eurostat (pondérations 2021 du pays) ; les profils types sont des hypothèses écrites, étiquetées « simulé ».
- Le calcul existe deux fois : en Python pour l'analyse, en TypeScript pour un résultat instantané dans le navigateur, sans serveur. Les deux donnent **le même résultat, au centime, sur 9 cas de référence**, vérifiés par des tests.

> **À dire :** « L'inflation officielle est une moyenne ; personne ne consomme exactement le panier moyen. Le simulateur montre l'écart pour votre propre budget. »

---

## 10. La vidéo

![Image clé de la vidéo : même choc, deux factures (Espagne et France)](frame-deux-factures.png)

### Comment elle est faite

- **Remotion** : la vidéo est écrite en React et rendue image par image ; elle lit **le même fichier JSON** que le site.
- **ElevenLabs** : voix off française, grave et cinématique. Une transcription automatique donne l'heure de chaque mot, et chaque élément apparaît **au mot près**.
- **Contrôle qualité** : sur des images extraites du MP4 rendu (planche ci-dessous). Il a corrigé des étiquettes qui se chevauchaient et un risque de contresens dans la scène France/Espagne.

![Planche de contrôle qualité : images extraites de la vidéo rendue](guide/video-planche.png)

| Temps | Scène |
|---|---|
| 0-11 s | La date du 24 février 2022, puis la question |
| 11-19 s | Dix flammes : la part russe du gaz importé passe de 41 % à 9 % (2021 → 2023) |
| 19-26 s | Le TTF se trace : 236 €/MWh, ×19,5 |
| 26-33 s | Les pics d'inflation : Pologne, Italie, France |
| 33-43 s | Électricité, Espagne contre France : « même choc, deux factures » |
| 43-48 s | Le pipeline |
| 48-53 s | Titre, adresse du site, « Et votre panier ? » |

---

## 11. Mise en ligne et sécurité

### Comment le site est publié

- Le code est sur GitHub (dépôt privé). **Cloudflare Pages** reconstruit et publie le site **à chaque push sur `main`** : commande `pnpm build`, dossier `dashboard`, sortie `dist`.
- Le site est **statique** : des fichiers HTML, JS, CSS et un JSON. Rien à exécuter côté serveur, donc rien à attaquer côté serveur.
- La configuration Vercel (`vercel.json`) est conservée : le site peut changer d'hébergeur sans modification du code.

### La sécurité, expliquée simplement

- **CSP (Content Security Policy)** : une liste blanche envoyée par le serveur. Le navigateur refuse tout script ou ressource qui ne vient pas du site lui-même (sauf les polices Google). Vérifiée sur le site en ligne : aucune violation.
- **HSTS** force le HTTPS, **X-Frame-Options** empêche d'afficher le site dans un cadre piégé, **Permissions-Policy** coupe caméra, micro et géolocalisation.
- **Aucun secret dans le dépôt** : seulement un `.env.example`.

### Performance et accessibilité

- **91 Ko de JavaScript** au chargement (compressé). Three.js, GSAP, les graphiques et « Sous le capot » sont chargés seulement quand on en a besoin.
- Le fond 3D se met en pause quand l'onglet est masqué.
- **Mouvement réduit respecté** : si le système le demande, les animations sont remplacées par des images fixes (c'est d'ailleurs ce mode qui a servi aux captures de ce guide).
- Champs libellés, focus visible, tableaux équivalents pour les lecteurs d'écran, aucun débordement sur un écran de téléphone (375 px).

---

## 12. Les technologies, et pourquoi elles

| Technologie | Rôle | Pourquoi elle |
|---|---|---|
| Python 3.12, uv | Scripts, analyses ; environnement reproductible | Standard de la data ; uv installe tout en une commande |
| pandas | Mise en forme des fichiers sources | Lecture et remodelage de tableaux |
| DuckDB | Base analytique | Un fichier, aucun serveur, lit les CSV directement |
| dbt | Transformation et tests | SQL versionné, testé, documenté |
| SciPy, statsmodels | Spearman, régression, test ADF | Méthodes statistiques éprouvées |
| scikit-learn | k-means, silhouette | La référence pour l'apprentissage automatique classique |
| pytest, Ruff | Tests Python, qualité du code | Filets de sécurité |
| React 19, TypeScript | Le site | Composants réutilisables, types vérifiés |
| Vite | Construction du site | Rapide, découpe le code en morceaux chargés à la demande |
| Tailwind CSS 4 | Le style | Une palette et des tailles définies une fois (tokens) |
| Recharts | Graphiques | Graphiques interactifs en React |
| Three.js | Scènes 3D | Le fil directeur et le flux du gaz |
| GSAP | Animations au défilement | Fiable, précis, chargé à la demande |
| Vitest | Tests TypeScript | Parité avec Python |
| Remotion | La vidéo | Une vidéo écrite en React, pilotée par les données |
| ElevenLabs | Voix off et transcription | Voix naturelle, minutage au mot |
| Cloudflare Pages, GitHub | Publication | Déploiement automatique, gratuit pour un site statique |
| Claude Code | Binôme de développement | Accélère l'écriture ; les chiffres restent vérifiés par les tests |

![Sous le capot : toutes les technologies, regroupées par usage](guide/site-coulisses.png)

---

## 13. Antisèche : les chiffres à connaître

| Chiffre | Valeur | Où |
|---|---|---|
| Pic du TTF | 236 €/MWh (août 2022), ×19,5 par rapport à 2019-2020 | 02 · Le choc |
| Pic d'inflation, zone euro | 10,6 % (octobre 2022) | 00 · La question |
| Part russe du gaz importé par l'UE | 40,9 % en 2021 ; 9 % en 2023 | 01 · La dépendance |
| Délai TTF → énergie, zone euro | 4 mois (électricité 5, alimentation 12 ou plus) | 03 · La transmission |
| Espagne, électricité | suit le TTF le mois même | 03 · La transmission |
| Hausse effacée après le pic | TTF 81 %, énergie 18 %, alimentation et services 0 % | 03 · La transmission |
| H1 (gaz russe → pic énergie) | ρ = −0,07, p = 0,77 : pas de lien | 05 · Dépendance → inflation ? |
| Gaz russe → durée > 5 % | ρ = 0,58, p = 0,005 ; zone euro seule : ρ = 0,27, p = 0,32 | 05 |
| Aides aux ménages | 0,2 à 4,6 % du PIB ; ↔ pic : ρ = −0,01 | 06 · Aides |
| Salaire réel | sous son niveau de 2021 dans 24 pays sur 25 | 06 · Aides |
| Profils | k = 5 (silhouette), 22 pays ajustés, 5 rattachés | 07 · Profils |
| Soutien à l'Ukraine ↔ gaz russe | ρ = 0,14, p = 0,54 : pas de lien | 08 · Contexte |
| Ménage rural au gaz, France | pic ressenti 11,8 % contre 7,3 % officiel | 09 · Simulateur |
| Tests | 98 dbt, 46 Python, 25 TypeScript | 10 · Méthode |
| Poids du site | 91 Ko de JS au chargement | 11 · Sous le capot |

### Les cinq pays du récit

| Pays | Gaz russe 2021 | Électricité fossile 2021 | Pic énergie | Pic total | Plus long épisode > 5 % |
|---|---|---|---|---|---|
| France | 23,7 % | 8,9 % | 33,8 % | 7,3 % (février 2023) | 19 mois |
| Allemagne | 65,4 % | 47,9 % | 44,2 % | 11,6 % (octobre 2022) | 22 mois |
| Italie | 40,0 % | 59,3 % | 71,7 % | 12,6 % (octobre 2022) | 21 mois |
| Espagne | 8,7 % | 32,7 % | 60,3 % | 10,7 % (juillet 2022) | 17 mois |
| Pologne | 56,6 % | 82,9 % | 38,8 % | 17,2 % (février 2023) | 28 mois |

---

## 14. Questions pièges, version technique

Les questions sur le fond (causalité, autres facteurs, k = 5, volet Ukraine…) sont traitées au § 11 du dossier jury. Celles-ci portent sur la réalisation.

**« Comment garantir qu'aucun chiffre n'est inventé ? »**
Tous les chiffres affichés, sur le site comme dans la vidéo, sont lus dans un seul fichier généré par le pipeline. Les messages « À retenir » sont eux-mêmes générés à partir des résultats : aucun résultat n'est recopié à la main dans le site.

**« Pourquoi un site statique, sans base de données en ligne ? »**
Les données sont mensuelles et figées sur 2021-2024. Un fichier suffit : chargement rapide, hébergement gratuit, aucune panne de serveur possible, et moins de surface d'attaque.

**« La 3D, ce n'est pas un gadget ? »**
Elle porte le récit : le gaz chauffe avec le vrai prix du TTF, se range en postes, en pays, en profils. Elle est chargée en dernier, s'efface derrière les graphiques, et devient une image fixe si l'utilisateur demande moins de mouvement.

**« Pourquoi deux simulateurs, Python et TypeScript ? »**
Python pour l'analyse, TypeScript pour un résultat instantané sans serveur. Le risque d'écart est couvert par des cas de référence identiques au centime, y compris l'arrondi.

**« Que se passe-t-il si Eurostat révise ses données ? »**
On relance le pipeline : les scripts retéléchargent, dbt reconstruit et reteste, l'export est régénéré, le site se redéploie au push.

**« Pourquoi Cloudflare et pas Vercel ? »**
Le site est statique : n'importe quel hébergeur convient. La configuration Vercel est conservée dans le dépôt ; Cloudflare Pages publie à chaque push, avec les mêmes en-têtes de sécurité.

**« Quel a été le rôle de l'IA ? »**
Claude Code a servi de binôme de développement. La question, les choix de méthode et la validation des résultats passent par les tests et par la relecture ; l'outil accélère l'écriture, il ne remplace pas les contrôles.

**« Si vous aviez plus de temps ? »**
Les aides réellement dépensées (et non annoncées), au-delà de janvier 2023 ; des données de consommation mensuelles ; une comparaison avec des pays hors UE.

---

## 15. Glossaire

| Terme | En clair |
|---|---|
| HICP | Indice des prix à la consommation harmonisé : l'inflation calculée de la même façon dans tous les pays de l'UE |
| TTF | Le prix de référence du gaz en Europe (place de marché néerlandaise), en €/MWh |
| Brent | Le prix de référence du pétrole, ici en euros par baril |
| COICOP | La nomenclature des postes de dépense (alimentation, électricité, gaz…) |
| Glissement annuel | La variation d'un prix par rapport au même mois de l'année précédente |
| Pondération | Le poids d'un poste dans le panier moyen, en pour mille (‰) |
| ρ de Spearman | Un lien entre deux classements, de −1 à +1 |
| p-value | La probabilité d'observer un tel lien par hasard ; sous 5 %, on parle de lien |
| k* | Le décalage, en mois, où le lien entre le TTF et un poste est le plus fort |
| Centroïde | Le « pays moyen » d'un groupe du k-means |
| Silhouette | Une note de 0 à 1 qui dit si les groupes sont bien séparés |
| Salaire réel | Le salaire corrigé de l'inflation : ce qu'il permet vraiment d'acheter |
| Modèle en étoile | Des tables de mesures (faits) reliées à des tables de description (dimensions) |
| Clé primaire, clé étrangère | L'identifiant d'une ligne ; le lien vers la ligne d'une autre table |
| Contrat JSON | Le fichier unique que lisent le site et la vidéo |
| CSP | La liste blanche des ressources que le navigateur a le droit de charger |
