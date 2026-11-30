-- Production d'électricité annuelle par source (Ember), pays de l'UE, sources élémentaires seulement
-- (hors agrégats Ember et hors importations nettes, pour que les parts somment à 100 %)
select
    "ISO 3 code"                        as iso3,
    "Year"::int                         as annee,
    "Electricity source"                as source_ember,
    "Generation (TWh)"::double          as generation_twh,
    "Share of generation (%)"::double   as part_publiee_pct
from {{ interim('ember/generation.csv') }}
where "Area type" = 'Country or economy'
  and "EU member" = 'True'
  and "Is aggregated source" = 'False'
  and "Electricity source" <> 'Net imports'
  and "Year"::int between {{ var("series_start")[:4] }} and {{ var("window_end")[:4] }}
