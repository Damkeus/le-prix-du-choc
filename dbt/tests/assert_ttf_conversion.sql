-- PrixGazMarche : la conversion $/MMBtu -> €/MWh est réversible (aucune unité perdue en route)
select periode
from {{ ref('fct_prix_gaz_marche') }}
where abs(prix_ttf_eur_mwh * {{ var('mwh_per_mmbtu') }} * usd_par_eur - prix_ttf_usd_mmbtu) > 1e-9
   or prix_ttf_eur_mwh <= 0 or prix_brent_eur_bbl <= 0
