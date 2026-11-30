{# Lecture d'une table longue de data/interim/ (toutes colonnes en texte : le typage est fait en staging) #}
{% macro interim(relative_path) -%}
    read_csv('{{ var("interim_path") }}/{{ relative_path }}', header = true, all_varchar = true)
{%- endmacro %}
