-- Aides publiques face à l'inflation, par pays (H4). Montants Bruegel = PLANCHERS (base arrêtée en 01/2023).
with totals as (
    select p.code_pays, t.*
    from {{ ref('stg_bruegel__country_totals') }} as t
    inner join {{ ref('dim_pays') }} as p on p.nom_en = t.nom_en
),

measures as (
    select
        code_pays,
        count(*)                                                   as nb_mesures,
        sum(budget_meur) filter (where compte_dans_total and cible in ('menages', 'menages_et_entreprises'))
                                                                   as somme_mesures_menages_meur
    from {{ ref('fct_aide_publique') }}
    group by code_pays
),

gdp as (
    select code_pays, valeur_meur as pib_2022_meur
    from {{ ref('stg_eurostat__gdp_annual') }}
    where annee = 2022
)

select
    d.code_pays,
    d.nom,
    d.pays_focus,
    t.total_menages_meur                                           as aides_menages_meur,
    t.total_menages_entreprises_meur                               as aides_totales_meur,
    t.menages_prix_cible_meur + t.menages_prix_non_cible_meur      as aides_menages_prix_meur,
    t.menages_revenu_cible_meur + t.menages_revenu_non_cible_meur  as aides_menages_revenu_meur,
    m.nb_mesures,
    m.somme_mesures_menages_meur,
    g.pib_2022_meur,
    100 * t.total_menages_meur / g.pib_2022_meur                   as aides_menages_pct_pib,
    100 * t.total_menages_entreprises_meur / g.pib_2022_meur       as aides_totales_pct_pib,
    dp.pic_inflation_totale_pct,
    dp.pic_inflation_energie_pct,
    dp.inflation_cumulee_2021_2024_pct
from {{ ref('dim_pays') }} as d
left join totals as t using (code_pays)
left join measures as m using (code_pays)
left join gdp as g using (code_pays)
left join {{ ref('mart_dependance_pays') }} as dp using (code_pays)
where not d.est_agregat
