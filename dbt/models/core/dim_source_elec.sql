-- Dimension SourceElec (UML) : sources élémentaires de production d'électricité (Ember)
select code_source, source_ember, libelle, renouvelable, fossile, bas_carbone
from {{ ref('ref_source_elec') }}
