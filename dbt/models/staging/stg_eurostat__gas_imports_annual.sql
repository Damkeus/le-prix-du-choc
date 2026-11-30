-- Importations de gaz naturel, Mio m³, ANNUELLES par pays d'ORIGINE (nrg_ti_gas)
select
    geo                as code_pays,
    period::int        as annee,
    partner            as partenaire,
    value::double      as volume_mm3
from {{ interim('eurostat/nrg_ti_gas.csv') }}
