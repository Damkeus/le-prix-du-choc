-- La somme des contributions des 4 grands postes égale le glissement annuel publié (aux arrondis près),
-- sur toute la fenêtre et pour chaque pays et agrégat.
select code_pays, periode, sum(contribution_pp) as somme_contributions, any_value(taux_annuel_ensemble) as publie
from {{ ref('mart_contributions') }}
where periode between '{{ var("window_start") }}' and '{{ var("window_end") }}'
group by code_pays, periode
having count(*) <> 4
    or abs(sum(contribution_pp) - any_value(taux_annuel_ensemble)) > {{ var('contribution_tolerance_pp') }}
