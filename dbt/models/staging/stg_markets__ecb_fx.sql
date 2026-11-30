-- Taux de change de référence BCE : dollars pour 1 euro, moyenne mensuelle
select
    period                  as periode,
    usd_per_eur::double     as usd_par_eur
from {{ interim('markets/ecb_fx.csv') }}
where period >= '{{ var("series_start") }}' and period <= '{{ var("window_end") }}'
