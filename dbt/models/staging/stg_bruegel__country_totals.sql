-- Totaux par pays calculés par Bruegel (lignes « TOTAL … » de chaque feuille), en M€
select
    nom_en,
    max(budget_meur) filter (where lower(mesure) like 'total hh and%')                    as total_menages_entreprises_meur,
    max(budget_meur) filter (where lower(mesure) = 'total hh only - total')               as total_menages_meur,
    max(budget_meur) filter (where lower(mesure) = 'total hh only - targeted income')     as menages_revenu_cible_meur,
    max(budget_meur) filter (where lower(mesure) = 'total hh only - untargeted income')   as menages_revenu_non_cible_meur,
    max(budget_meur) filter (where lower(mesure) = 'total hh only - targeted price')      as menages_prix_cible_meur,
    max(budget_meur) filter (where lower(mesure) = 'total hh only - untargeted price')    as menages_prix_non_cible_meur
from {{ ref('stg_bruegel__rows') }}
where est_ligne_total
group by nom_en
