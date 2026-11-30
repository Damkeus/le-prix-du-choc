-- Fait IndicePrix (UML) : pays × mois × poste. indice (2015 = 100) et taux_annuel (%) publiés.
select
    i.code_pays,
    i.periode,
    i.code_coicop,
    i.indice,
    r.taux_annuel
from {{ ref('stg_eurostat__hicp_index') }} as i
left join {{ ref('stg_eurostat__hicp_rate') }} as r using (code_pays, periode, code_coicop)
where i.code_pays in (select code_pays from {{ ref('dim_pays') }})
  and i.code_coicop in (select code_coicop from {{ ref('dim_poste_coicop') }})
