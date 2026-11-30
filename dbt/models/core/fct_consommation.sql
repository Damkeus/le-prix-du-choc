-- Fait Consommation (UML). Grain réel ANNUEL : rattaché au mois de janvier par convention
-- (periode = AAAA-01, frequence = 'A'). Voir docs/donnees.md § 4.
select
    c.code_pays,
    c.annee || '-01'   as periode,
    c.annee,
    'A'                as frequence,
    c.code_coicop,
    c.volume_meur
from {{ ref('stg_eurostat__consumption') }} as c
where c.code_pays in (select code_pays from {{ ref('dim_pays') }} where not est_agregat)
  and c.code_coicop in (select code_coicop from {{ ref('dim_poste_coicop') }})
  and c.annee || '-01' in (select periode from {{ ref('dim_mois') }})
