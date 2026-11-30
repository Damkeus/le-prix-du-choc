-- Contexte (H5), volet DESCRIPTIF : soutien bilatéral à l'Ukraine par type, en M€ et en % du PIB 2021,
-- mis en regard de la dépendance au gaz russe. Aucun jugement : on décrit et on cite Kiel.
with gdp as (
    select code_pays, valeur_meur as pib_2021_meur
    from {{ ref('stg_eurostat__gdp_annual') }}
    where annee = 2021
)

select
    s.code_pays,
    d.nom,
    s.type_aide,
    s.montant_meur,
    100 * s.montant_meur / g.pib_2021_meur                         as montant_pct_pib_2021,
    sum(s.montant_meur) over (partition by s.code_pays)            as total_meur,
    100 * sum(s.montant_meur) over (partition by s.code_pays) / g.pib_2021_meur
                                                                   as total_pct_pib_2021,
    dp.part_gaz_russe_2021_pct,
    dp.origine_gaz_masquee
from {{ ref('fct_soutien_ukraine') }} as s
inner join {{ ref('dim_pays') }} as d using (code_pays)
left join gdp as g using (code_pays)
left join {{ ref('mart_dependance_pays') }} as dp using (code_pays)
