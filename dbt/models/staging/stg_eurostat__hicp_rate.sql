-- IndicePrix.taux_annuel : glissement annuel publié, en % (prc_hicp_manr)
select
    geo                as code_pays,
    period             as periode,
    coicop             as code_coicop,
    value::double      as taux_annuel,
    nullif(flag, '')   as statut
from {{ interim('eurostat/prc_hicp_manr.csv') }}
where period >= '{{ var("series_start") }}' and period <= '{{ var("window_end") }}'
