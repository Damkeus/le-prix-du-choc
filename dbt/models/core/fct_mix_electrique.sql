-- Fait MixElectrique (UML) : pays × année × source. part_pct recalculée = generation / total.
with gen as (
    select
        p.code_pays,
        g.annee,
        s.code_source,
        g.generation_twh,
        g.part_publiee_pct
    from {{ ref('stg_ember__generation') }} as g
    inner join {{ ref('dim_pays') }} as p on p.iso3 = g.iso3
    inner join {{ ref('dim_source_elec') }} as s on s.source_ember = g.source_ember
)

select
    *,
    100 * generation_twh / nullif(sum(generation_twh) over (partition by code_pays, annee), 0) as part_pct
from gen
