-- Consommation finale des ménages par fonction COICOP, M€ courants, ANNUELLE (nama_10_co3_p3)
select
    geo                as code_pays,
    period::int        as annee,
    case coicop when 'TOTAL' then 'CP00' else coicop end as code_coicop,
    value::double      as volume_meur,
    nullif(flag, '')   as statut
from {{ interim('eurostat/nama_10_co3_p3.csv') }}
