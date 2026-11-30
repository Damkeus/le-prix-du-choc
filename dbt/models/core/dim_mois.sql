-- Dimension Mois (UML) : date spine mensuelle de series_start à window_end
with spine as (
    select unnest(generate_series(
        strptime('{{ var("series_start") }}', '%Y-%m')::date,
        strptime('{{ var("window_end") }}', '%Y-%m')::date,
        interval 1 month
    ))::date as premier_jour
)

select
    strftime(premier_jour, '%Y-%m')                                     as periode,
    year(premier_jour)                                                  as annee,
    month(premier_jour)                                                 as mois,
    quarter(premier_jour)                                               as trimestre,
    premier_jour,
    strftime(premier_jour, '%Y-%m') between '{{ var("window_start") }}' and '{{ var("window_end") }}'
                                                                        as dans_fenetre,
    strftime(premier_jour, '%Y-%m') between '{{ var("reference_start") }}' and '{{ var("reference_end") }}'
                                                                        as dans_reference
from spine
