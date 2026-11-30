-- Une ligne par pays de l'UE-27 : dépendance énergétique en 2021 et ampleur / durée du choc d'inflation.
with gaz as (
    select
        code_pays,
        max(volume_mm3) filter (where partenaire = 'RU')    as gaz_russe_2021_mm3,
        max(volume_mm3) filter (where partenaire = 'TOTAL') as gaz_total_2021_mm3
    from {{ ref('fct_import_gaz_origine') }}
    where annee = 2021
    group by code_pays
),

mix as (
    select
        m.code_pays,
        sum(m.part_pct) filter (where s.fossile)     as part_fossile_2021_pct,
        sum(m.part_pct) filter (where s.code_source = 'GAS')     as part_gaz_elec_2021_pct,
        sum(m.part_pct) filter (where s.code_source = 'NUCLEAR') as part_nucleaire_2021_pct,
        sum(m.part_pct) filter (where s.renouvelable) as part_renouvelable_2021_pct
    from {{ ref('fct_mix_electrique') }} as m
    inner join {{ ref('dim_source_elec') }} as s using (code_source)
    where m.annee = 2021
    group by m.code_pays
),

window_rates as (
    select p.*
    from {{ ref('mart_panel_prix') }} as p
    where p.dans_fenetre and p.code_coicop in ('CP00', 'NRG', 'CP0451')
),

peaks as (
    select
        code_pays,
        max(taux_annuel) filter (where code_coicop = 'CP00')                    as pic_inflation_totale_pct,
        arg_max(periode, taux_annuel) filter (where code_coicop = 'CP00')       as date_pic_totale,
        max(taux_annuel) filter (where code_coicop = 'NRG')                     as pic_inflation_energie_pct,
        arg_max(periode, taux_annuel) filter (where code_coicop = 'NRG')        as date_pic_energie,
        max(taux_annuel) filter (where code_coicop = 'CP0451')                  as pic_inflation_electricite_pct,
        max(indice) filter (where code_coicop = 'CP00' and periode = '{{ var("window_end") }}')
            as indice_fin
    from window_rates
    group by code_pays
),

start_level as (
    select code_pays, indice as indice_debut
    from {{ ref('fct_indice_prix') }}
    where code_coicop = 'CP00' and periode = '2020-12'
),

duration as (
    -- Plus long épisode CONTINU d'inflation d'ensemble strictement au-dessus de 5 %, en mois (0 si aucun).
    -- « Gaps and islands » : pour des mois consécutifs, numéro_de_mois − rang est constant ; il identifie l'épisode.
    select
        a.code_pays,
        coalesce(max(e.nb_mois), 0)::int as duree_au_dessus_5pct_mois
    from (select distinct code_pays from window_rates) as a
    left join (
        select code_pays, ilot, count(*) as nb_mois
        from (
            select
                code_pays,
                left(periode, 4)::int * 12 + right(periode, 2)::int
                    - row_number() over (partition by code_pays order by periode) as ilot
            from window_rates
            where code_coicop = 'CP00' and taux_annuel > 5
        )
        group by code_pays, ilot
    ) as e using (code_pays)
    group by a.code_pays
)

select
    d.code_pays,
    d.nom,
    d.zone_euro,
    d.pays_focus,
    d.origine_gaz_masquee,
    100 * g.gaz_russe_2021_mm3 / nullif(g.gaz_total_2021_mm3, 0)   as part_gaz_russe_2021_pct,
    g.gaz_total_2021_mm3,
    x.part_fossile_2021_pct,
    x.part_gaz_elec_2021_pct,
    x.part_nucleaire_2021_pct,
    x.part_renouvelable_2021_pct,
    p.pic_inflation_totale_pct,
    p.date_pic_totale,
    p.pic_inflation_energie_pct,
    p.date_pic_energie,
    p.pic_inflation_electricite_pct,
    100 * (p.indice_fin / s.indice_debut - 1)                       as inflation_cumulee_2021_2024_pct,
    u.duree_au_dessus_5pct_mois
from {{ ref('dim_pays') }} as d
left join gaz as g using (code_pays)
left join mix as x using (code_pays)
left join peaks as p using (code_pays)
left join start_level as s using (code_pays)
left join duration as u using (code_pays)
where not d.est_agregat
