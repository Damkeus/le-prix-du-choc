-- Cohérence entre deux publications (équivalent du test Focus 371 d'Orium Lab) :
-- le glissement annuel de l'IPC INSEE et celui du HICP Eurostat pour la France restent proches.
-- L'écart est structurel (le HICP pèse plus l'énergie et l'alimentation, couvre moins la santé) mais BORNÉ.
with ipc as (
    select periode, indice_ipc, lag(indice_ipc, 12) over (order by periode) as ipc_12
    from {{ ref('stg_insee__cpi') }}
),

hicp as (
    select periode, taux_annuel from {{ ref('fct_indice_prix') }}
    where code_pays = 'FR' and code_coicop = 'CP00'
)

select h.periode, h.taux_annuel as hicp_pct, 100 * (i.indice_ipc / i.ipc_12 - 1) as ipc_pct
from hicp as h
inner join ipc as i using (periode)
where h.periode between '{{ var("window_start") }}' and '{{ var("window_end") }}'
  and abs(h.taux_annuel - 100 * (i.indice_ipc / i.ipc_12 - 1)) > {{ var('insee_hicp_max_gap_pp') }}
