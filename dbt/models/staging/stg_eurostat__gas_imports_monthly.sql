-- Importations de gaz naturel, Mio m³, MENSUELLES (nrg_ti_gasm).
-- Attention : le partenaire est le pays frontière (transit inclus), pas le pays d'origine.
select
    geo                as code_pays,
    period             as periode,
    partner            as partenaire,
    value::double      as volume_mm3
from {{ interim('eurostat/nrg_ti_gasm.csv') }}
where period >= '{{ var("series_start") }}' and period <= '{{ var("window_end") }}'
