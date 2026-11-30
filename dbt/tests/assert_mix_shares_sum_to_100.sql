-- MixElectrique.part_pct somme à 100 % par pays et par année (sources élémentaires, hors importations nettes)
select code_pays, annee, sum(part_pct) as somme_pct
from {{ ref('fct_mix_electrique') }}
group by code_pays, annee
having abs(sum(part_pct) - 100) > {{ var('mix_tolerance_pct') }}
