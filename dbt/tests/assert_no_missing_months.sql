-- Aucun mois manquant sur la fenêtre pour les séries mensuelles :
-- prix HICP (chaque couple pays × poste publié), prix de marché, importations de gaz (pays ayant du gaz).
with fenetre as (
    select periode from {{ ref('dim_mois') }} where dans_fenetre
),

hicp as (
    select 'fct_indice_prix' as serie, code_pays || ' ' || code_coicop as cle, count(*) as n
    from {{ ref('fct_indice_prix') }}
    where periode in (select periode from fenetre)
    group by code_pays, code_coicop
),

marche as (
    select 'fct_prix_gaz_marche', 'TTF+Brent', count(*)
    from {{ ref('fct_prix_gaz_marche') }}
    where periode in (select periode from fenetre)
),

gaz as (
    select 'fct_import_gaz', i.code_pays, count(*)
    from {{ ref('fct_import_gaz') }} as i
    where i.partenaire = 'TOTAL' and i.periode in (select periode from fenetre)
      and i.code_pays in (select code_pays from {{ ref('mart_dependance_pays') }} where gaz_total_2021_mm3 > 0)
    group by i.code_pays
)

select * from (select * from hicp union all select * from marche union all select * from gaz)
where n <> (select count(*) from fenetre)
