-- Ajout au modèle UML : pondérations HICP pays × année × poste, en ‰ (cf. docs/donnees.md § 4)
select code_pays, annee, code_coicop, ponderation_pm
from {{ ref('stg_eurostat__hicp_weights') }}
where code_pays in (select code_pays from {{ ref('dim_pays') }})
  and code_coicop in (select code_coicop from {{ ref('dim_poste_coicop') }})
