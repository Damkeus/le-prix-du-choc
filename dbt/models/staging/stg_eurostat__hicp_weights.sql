-- Pondérations HICP en pour mille, pays × année × poste (prc_hicp_inw)
select
    geo                as code_pays,
    period::int        as annee,
    coicop             as code_coicop,
    value::double      as ponderation_pm
from {{ interim('eurostat/prc_hicp_inw.csv') }}
where period::int between {{ var("series_start")[:4] }} and {{ var("window_end")[:4] }}
