# Plan des slides (environ 15)

Récit en quatre temps, comme le guide Le Wagon : **Problème → Démarche → Découvertes clés → Recommandations**. Une idée par slide, un chiffre ou un visuel du dashboard par slide, tous tirés de l'export.

| # | Temps | Titre de la slide | Contenu | Visuel |
|---|---|---|---|---|
| 1 | Ouverture | Le prix du choc | Titre, question, nom, logo Le Wagon | Image clé de la vidéo (Espagne / France) |
| 2 | Problème | 24 février 2022 | 236 €/MWh, ×19,5 ; inflation zone euro 10,6 % | Héros du dashboard (compteurs) |
| 3 | Problème | La question | Problématique SMART, fenêtre 2021-2024, UE-27, 5 pays du récit | Texte seul |
| 4 | Problème | Nos hypothèses | H1 à H5 en une ligne chacune | Tableau sobre, statuts masqués (révélés plus tard) |
| 5 | Démarche | Vérifier avant de promettre | TTF ≠ Henry Hub ; gaz mensuel = transit ; origine masquée | Avant / après sur la Tchéquie (0 % → 100 %) |
| 6 | Démarche | Le pipeline | Sources → Python → dbt (UML) → JSON → dashboard ; 98 + 46 + 25 tests | `architecture.png` |
| 7 | Démarche | Le modèle de données | Étoile : 4 dimensions, 9 faits ; tests de relations et tests métier | `modele_donnees.png` (zoom sur le cœur) |
| 8 | Découvertes | La dépendance s'effondre | Part russe UE : 40,9 % (2021) → 9,3 % (2023) | Flux Three.js, capture 2021 et 2023 |
| 9 | Découvertes | H1 : pas de lien avec le pic énergie | ρ = −0,07 ; lien avec la durée (0,58) qui disparaît en zone euro (0,27) | Nuage UE-27 |
| 10 | Découvertes | Même choc, deux factures | Espagne k = 0 ; Allemagne 11 mois ; France lien rompu | Carte de chaleur + courbes Espagne / France |
| 11 | Découvertes | Fusée et plume | TTF −81 % ; énergie −18 % ; alimentation et services 0 % | Barres « part effacée » |
| 12 | Découvertes | Les aides et le salaire réel | Aides 0,2 à 4,6 % du PIB, sans lien avec le pic ; salaire réel en baisse dans 24 pays sur 25 | Barres des aides + courbe France |
| 13 | Découvertes | Cinq familles de pays | Profils k-means, règle de k, pays rattachés | Galerie des profils |
| 14 | Recommandations | Et votre panier ? | Démo du simulateur en direct (un ménage rural chauffé au gaz en France) | Simulateur |
| 15 | Recommandations | Ce qu'on retient, ce qu'on ne peut pas dire | 3 messages ; limites (causalité, 27 pays, aides planchers) ; pistes | Texte, lien vers le site |

**Annexes (questions du jury)** : contexte Ukraine (H5, présentation neutre), contributions détaillées, méthode des contributions exactes, parité Python ↔ TypeScript.

**Minutage indicatif (10 min)** : slides 1-4 en 2 min, 5-7 en 2 min, 8-13 en 4 min, 14-15 en 2 min (dont la démo).
