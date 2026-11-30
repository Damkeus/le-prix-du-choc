-- Fait PIB (UML). Grain réel TRIMESTRIEL : rattaché au 1er mois du trimestre (2022-Q1 -> 2022-01).
select
    code_pays,
    annee || '-' || lpad(((numero_trimestre - 1) * 3 + 1)::varchar, 2, '0') as periode,
    trimestre,
    valeur_meur
from {{ ref('stg_eurostat__gdp_quarterly') }}
where code_pays in (select code_pays from {{ ref('dim_pays') }} where not est_agregat)
  and annee between {{ var("series_start")[:4] }} and {{ var("window_end")[:4] }}
