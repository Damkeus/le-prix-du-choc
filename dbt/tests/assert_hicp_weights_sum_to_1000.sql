-- Les 4 agrégats spéciaux (FOOD, NRG, IGD_NNRG, SERV) partitionnent l'indice : pondérations = 1000 ‰
select code_pays, annee, sum(ponderation_pm) as somme_pm
from {{ ref('fct_ponderation') }}
where code_coicop in ('FOOD', 'NRG', 'IGD_NNRG', 'SERV')
group by code_pays, annee
having abs(sum(ponderation_pm) - 1000) > {{ var('weights_tolerance_permille') }}
