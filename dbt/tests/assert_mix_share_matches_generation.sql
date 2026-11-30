-- part_pct (= generation_twh / total) correspond à la part publiée par Ember
select code_pays, annee, code_source, part_pct, part_publiee_pct
from {{ ref('fct_mix_electrique') }}
where abs(part_pct - part_publiee_pct) > {{ var('mix_share_tolerance_pct') }}
