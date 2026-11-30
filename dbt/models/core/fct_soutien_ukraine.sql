-- Fait SoutienUkraine (UML) : allocations BILATÉRALES cumulées par pays donateur et par type, M€.
-- Kiel Institute, Ukraine Support Tracker (version tracée dans l'export). Volet descriptif (H5).
select p.code_pays, k.type_aide, k.montant_meur
from {{ ref('stg_kiel__country_summary') }} as k
inner join {{ ref('dim_pays') }} as p on p.nom_en = k.nom_en
