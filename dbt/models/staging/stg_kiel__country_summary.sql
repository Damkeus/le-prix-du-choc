-- Kiel Ukraine Support Tracker : allocations bilatérales cumulées par donateur et par type, en € milliards
select
    country                                        as nom_en,
    case column_label
        when 'Financial allocations'    then 'financier'
        when 'Humanitarian allocations' then 'humanitaire'
        when 'Military allocations'     then 'militaire'
    end                                            as type_aide,
    value::double * 1000                           as montant_meur
from {{ interim('kiel/country_summary.csv') }}
where unit = '€ billion'
  and column_label in ('Financial allocations', 'Humanitarian allocations', 'Military allocations')
