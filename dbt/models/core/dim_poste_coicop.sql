-- Dimension PosteCOICOP (UML). ponderation : pondération UE-27 de référence (2021), en ‰.
-- Les pondérations par pays et par année sont dans fct_ponderation.
select
    p.code_coicop,
    p.libelle,
    p.niveau,
    p.ordre,
    w.ponderation_pm as ponderation
from {{ ref('ref_poste_coicop') }} as p
left join {{ ref('stg_eurostat__hicp_weights') }} as w
    on w.code_coicop = p.code_coicop and w.code_pays = 'EU27_2020' and w.annee = 2021
