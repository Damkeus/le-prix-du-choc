-- Prix mondiaux mensuels (Banque mondiale, Pink Sheet), en dollars
select
    period                                                                      as periode,
    max(value::double) filter (where series = 'Natural gas, Europe')            as prix_ttf_usd_mmbtu,
    max(value::double) filter (where series = 'Crude oil, Brent')               as prix_brent_usd_bbl,
    max(value::double) filter (where series = 'Natural gas, US')                as prix_henry_hub_usd_mmbtu
from {{ interim('markets/pink_sheet.csv') }}
where period >= '{{ var("series_start") }}' and period <= '{{ var("window_end") }}'
group by period
