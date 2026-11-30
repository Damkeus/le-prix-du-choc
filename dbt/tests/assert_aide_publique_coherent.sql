-- AidePublique : date_fin >= date_debut (lignes datées) et budgets positifs ou nuls
select id_mesure, budget_meur, date_debut, date_fin
from {{ ref('fct_aide_publique') }}
where date_fin < date_debut or budget_meur < 0
