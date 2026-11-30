-- Fait ImportGaz (UML) : pays × mois × partenaire, Mio m³.
-- Le partenaire est le pays FRONTIÈRE (transit inclus) : ne pas en tirer une part par origine.
select code_pays, periode, partenaire, volume_mm3
from {{ ref('stg_eurostat__gas_imports_monthly') }}
where code_pays in (select code_pays from {{ ref('dim_pays') }} where not est_agregat)
