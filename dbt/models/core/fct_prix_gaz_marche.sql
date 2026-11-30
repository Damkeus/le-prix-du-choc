-- Fait PrixGazMarche (UML) : prix mondiaux convertis en euros avec le change BCE du mois.
-- TTF : $/MMBtu -> €/MWh (1 MMBtu = 0,293071 MWh) ; Brent : $/bbl -> €/bbl.
select
    p.periode,
    p.prix_ttf_usd_mmbtu / {{ var("mwh_per_mmbtu") }} / fx.usd_par_eur   as prix_ttf_eur_mwh,
    p.prix_brent_usd_bbl / fx.usd_par_eur                                 as prix_brent_eur_bbl,
    p.prix_ttf_usd_mmbtu,
    p.prix_brent_usd_bbl,
    p.prix_henry_hub_usd_mmbtu,
    fx.usd_par_eur
from {{ ref('stg_markets__pink_sheet') }} as p
inner join {{ ref('stg_markets__ecb_fx') }} as fx using (periode)
