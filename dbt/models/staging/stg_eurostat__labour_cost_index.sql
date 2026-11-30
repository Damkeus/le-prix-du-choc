-- Indice trimestriel des salaires (coût de la main-d'œuvre, composante salaires D11), 2020 = 100,
-- secteurs B-S, non désaisonnalisé (lc_lci_r2_q)
select
    geo                     as code_pays,
    period                  as trimestre,
    left(period, 4)::int    as annee,
    right(period, 1)::int   as numero_trimestre,
    value::double           as indice_salaire
from {{ interim('eurostat/lc_lci_r2_q.csv') }}
