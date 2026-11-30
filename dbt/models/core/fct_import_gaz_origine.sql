-- Complément de ImportGaz : importations annuelles par pays d'ORIGINE (nrg_ti_gas), Mio m³.
-- Source de la part de gaz russe (H1). Voir docs/donnees.md § 3.
select code_pays, annee, partenaire, volume_mm3
from {{ ref('stg_eurostat__gas_imports_annual') }}
where code_pays in (select code_pays from {{ ref('dim_pays') }} where not est_agregat)
  and annee between {{ var("series_start")[:4] }} and {{ var("window_end")[:4] }}
