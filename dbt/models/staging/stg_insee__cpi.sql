-- IPC INSEE, base 2015, ensemble des ménages, France, ensemble (idbank 001759970)
select
    'FR'               as code_pays,
    period             as periode,
    value::double      as indice_ipc
from {{ interim('insee/ipc_fr.csv') }}
where idbank = '001759970'
  and period >= '{{ var("series_start") }}' and period <= '{{ var("window_end") }}'
