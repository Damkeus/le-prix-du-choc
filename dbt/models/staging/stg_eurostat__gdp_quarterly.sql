-- PIB trimestriel, M€ courants, non désaisonnalisé (namq_10_gdp)
select
    geo                                    as code_pays,
    period                                 as trimestre,
    left(period, 4)::int                   as annee,
    right(period, 1)::int                  as numero_trimestre,
    value::double                          as valeur_meur
from {{ interim('eurostat/namq_10_gdp.csv') }}
