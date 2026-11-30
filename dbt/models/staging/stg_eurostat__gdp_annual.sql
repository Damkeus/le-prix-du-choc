-- PIB annuel, M€ courants (nama_10_gdp) : dénominateur des ratios en % du PIB
select
    geo                as code_pays,
    period::int        as annee,
    value::double      as valeur_meur
from {{ interim('eurostat/nama_10_gdp.csv') }}
