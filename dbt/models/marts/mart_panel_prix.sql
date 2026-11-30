-- Panel pays × poste × mois : indice rebasé sur la période de référence (moyenne 2019-2020 = 100)
-- et glissement annuel publié.
with base as (
    select i.*, m.annee, m.mois, m.dans_fenetre, m.dans_reference
    from {{ ref('fct_indice_prix') }} as i
    inner join {{ ref('dim_mois') }} as m using (periode)
)

select
    code_pays,
    code_coicop,
    periode,
    annee,
    mois,
    dans_fenetre,
    indice,
    100 * indice / avg(indice) filter (where dans_reference) over (partition by code_pays, code_coicop)
        as indice_base_ref,
    taux_annuel
from base
