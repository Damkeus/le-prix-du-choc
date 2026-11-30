-- Marchés de l'énergie en euros, rebasés sur la période de référence (2019-2020 = 100),
-- annotés des événements du conflit survenus dans le mois.
with events as (
    select
        strftime(date_evenement, '%Y-%m')                         as periode,
        string_agg(code_evenement, ' | ' order by date_evenement) as codes_evenements,
        string_agg(libelle, ' | ' order by date_evenement)        as evenements
    from {{ ref('ref_conflict_events') }}
    group by 1
),

prices as (
    select p.*, m.dans_reference, m.dans_fenetre
    from {{ ref('fct_prix_gaz_marche') }} as p
    inner join {{ ref('dim_mois') }} as m using (periode)
)

select
    p.periode,
    p.dans_fenetre,
    p.prix_ttf_eur_mwh,
    p.prix_brent_eur_bbl,
    p.usd_par_eur,
    100 * p.prix_ttf_eur_mwh / avg(p.prix_ttf_eur_mwh) filter (where p.dans_reference) over ()
        as ttf_base_ref,
    100 * p.prix_brent_eur_bbl / avg(p.prix_brent_eur_bbl) filter (where p.dans_reference) over ()
        as brent_base_ref,
    e.codes_evenements,
    e.evenements
from prices as p
left join events as e using (periode)
