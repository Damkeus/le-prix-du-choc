-- Base Bruegel des réponses budgétaires à la crise énergétique (09/2021 → 01/2023) : lignes typées.
-- Une feuille par pays ; les lignes « TOTAL … » sont des synthèses calculées par Bruegel.
with src as (
    select * from {{ interim('bruegel/measures.csv') }}
),

typed as (
    select
        sheet                                                   as nom_en,
        line::int                                               as ligne,
        trim(regexp_replace(measure, '\s+', ' ', 'g'))          as mesure,
        lower(hh)                                               as hh,
        lower(firms)                                            as firms,
        lower(targeted)                                         as targeted,
        lower(price)                                            as price,
        lower(income)                                           as income,
        lower(utilities)                                        as utilities,
        budget_raw,
        -- Budgets en texte : « 8.4 bn to 10 bn » -> borne basse en M€ ; « total 2,600 but … » -> 2600
        coalesce(
            try_cast(budget_raw as double),
            try_cast(regexp_extract(budget_raw, '^([0-9.]+) bn to', 1) as double) * 1000,
            try_cast(replace(regexp_extract(budget_raw, '^total ([0-9,]+)', 1), ',', '') as double)
        )                                                       as budget_meur,
        coalesce(
            try_strptime(start_raw, '%d/%m/%Y'), try_strptime(start_raw, '%d-%m-%Y'),
            try_strptime(start_raw, '%Y-%m')
        )::date                                                 as date_debut,
        coalesce(
            try_strptime(end_raw, '%d/%m/%Y'), try_strptime(end_raw, '%d-%m-%Y'),
            try_strptime(end_raw, '%Y-%m')
        )::date                                                 as date_fin,
        nullif(source_1, '')                                    as source_1
    from src
    where coalesce(measure, '') <> ''
)

select
    *,
    regexp_matches(mesure, '^(TOTAL HH|TOTAL UTILITIES|TOTAL HH AND)', 'i')
        or lower(mesure) = 'total utilities'                    as est_ligne_total,
    hh in ('not included', 'included below')                    as hors_comptage
from typed
