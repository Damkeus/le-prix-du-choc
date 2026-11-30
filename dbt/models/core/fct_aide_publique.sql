-- Fait AidePublique (UML) : une ligne par mesure Bruegel (hors lignes de synthèse « TOTAL »).
-- Nettoyage documenté : une date de fin antérieure à la date de début (erreur de saisie de la source)
-- est mise à NULL et signalée par dates_incoherentes ; budget en fourchette -> borne basse.
with rows as (
    select r.*, p.code_pays
    from {{ ref('stg_bruegel__rows') }} as r
    inner join {{ ref('dim_pays') }} as p on p.nom_en = r.nom_en
    where not r.est_ligne_total
)

select
    code_pays || '-' || lpad(ligne::varchar, 3, '0')                     as id_mesure,
    code_pays,
    mesure,
    budget_meur,
    case
        when hh = 'yes' and firms = 'yes' then 'menages_et_entreprises'
        when hh = 'yes' then 'menages'
        when firms = 'yes' then 'entreprises'
        when utilities = 'yes' then 'energeticiens'
        else 'non_precise'
    end                                                                    as cible,
    targeted = 'yes'                                                       as est_ciblee,
    case when price = 'yes' then 'prix' when income = 'yes' then 'revenu' else 'autre' end
                                                                           as instrument,
    not hors_comptage                                                      as compte_dans_total,
    date_debut,
    case when date_fin >= date_debut or date_debut is null then date_fin end as date_fin,
    date_fin < date_debut                                                  as dates_incoherentes,
    source_1                                                               as source
from rows
