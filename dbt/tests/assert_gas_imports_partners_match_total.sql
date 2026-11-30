-- Importations de gaz : la somme des partenaires est cohérente avec le total publié.
-- Annuel (origine) : tolérance stricte ; mensuel (frontière) : tolérance plus large, anomalies connues exclues.
with annuel as (
    select 'annuel' as grain, code_pays, annee::varchar as periode,
        max(volume_mm3) filter (where partenaire = 'TOTAL') as total,
        sum(volume_mm3) filter (where partenaire <> 'TOTAL') as somme
    from {{ ref('fct_import_gaz_origine') }}
    group by code_pays, annee
),

mensuel as (
    select 'mensuel' as grain, code_pays, periode,
        max(volume_mm3) filter (where partenaire = 'TOTAL') as total,
        sum(volume_mm3) filter (where partenaire <> 'TOTAL') as somme
    from {{ ref('fct_import_gaz') }}
    group by code_pays, periode
)

select a.*
from annuel as a
where a.total > 0 and abs(a.somme - a.total) / a.total > {{ var('imports_annual_tolerance_rel') }}
union all
select m.grain, m.code_pays, m.periode, m.total, m.somme
from mensuel as m
left join {{ ref('ref_anomalies_connues') }} as k
    on k.table_source = 'nrg_ti_gasm' and k.code_pays = m.code_pays and k.periode = m.periode
where m.total > 0 and k.code_pays is null
  and abs(m.somme - m.total) / m.total > {{ var('imports_monthly_tolerance_rel') }}
