-- Salaire annuel moyen par équivalent temps plein, € (nama_10_fte)
select
    geo                as code_pays,
    period::int        as annee,
    value::double      as salaire_annuel_eur
from {{ interim('eurostat/nama_10_fte.csv') }}
