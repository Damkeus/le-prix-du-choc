-- Dimension Pays (UML) : UE-27, plus les agrégats UE-27 et zone euro (est_agregat = true).
-- lat, lon : centre géographique approximatif (degrés), pour placer les pays sur la carte du dashboard.
-- zone_euro : appartenance en 2024 (20 membres, Croatie incluse depuis le 1er janvier 2023).
select code_pays, nom, nom_en, iso3, zone_euro, est_agregat, origine_gaz_masquee, pays_focus, lat, lon
from {{ ref('ref_pays') }}
