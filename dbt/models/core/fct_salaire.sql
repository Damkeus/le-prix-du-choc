-- Fait Salaire (UML). Grain réel TRIMESTRIEL, rattaché au 1er mois du trimestre.
-- salaire_moyen (€ bruts par mois, ETP) = salaire annuel 2021 (nama_10_fte) / 12,
-- projeté par l'indice trimestriel des salaires (lc_lci_r2_q) rapporté à sa moyenne 2021.
-- NULL si l'une des deux sources manque (NL : pas de niveau ; DK, SE : pas d'indice).
with idx as (
    select
        *,
        avg(indice_salaire) filter (where annee = 2021) over (partition by code_pays) as indice_moyen_2021
    from {{ ref('stg_eurostat__labour_cost_index') }}
    where code_pays in (select code_pays from {{ ref('dim_pays') }} where not est_agregat)
      and annee between {{ var("series_start")[:4] }} and {{ var("window_end")[:4] }}
)

select
    i.code_pays,
    i.annee || '-' || lpad(((i.numero_trimestre - 1) * 3 + 1)::varchar, 2, '0') as periode,
    i.trimestre,
    i.indice_salaire,
    w.salaire_annuel_eur / 12 * i.indice_salaire / i.indice_moyen_2021        as salaire_moyen
from idx as i
left join {{ ref('stg_eurostat__wages_fte') }} as w on w.code_pays = i.code_pays and w.annee = 2021
