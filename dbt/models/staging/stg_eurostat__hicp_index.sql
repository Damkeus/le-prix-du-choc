-- IndicePrix.indice : HICP mensuel, indice 2015 = 100 (prc_hicp_midx)
select
    geo                as code_pays,
    period             as periode,
    coicop             as code_coicop,
    value::double      as indice,
    nullif(flag, '')   as statut
from {{ interim('eurostat/prc_hicp_midx.csv') }}
where period >= '{{ var("series_start") }}' and period <= '{{ var("window_end") }}'
