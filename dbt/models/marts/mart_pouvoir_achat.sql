-- Salaire réel trimestriel (H4) : salaire nominal déflaté par le HICP d'ensemble.
-- L'indice des salaires n'est pas désaisonnalisé : chaque trimestre est comparé au MÊME trimestre de 2021
-- (sinon le 4e trimestre, chargé en primes, paraît mécaniquement plus haut).
with hicp_q as (
    select
        i.code_pays,
        m.annee || '-' || lpad(((m.trimestre - 1) * 3 + 1)::varchar, 2, '0') as periode,
        avg(i.indice) as hicp_trimestre
    from {{ ref('fct_indice_prix') }} as i
    inner join {{ ref('dim_mois') }} as m using (periode)
    where i.code_coicop = 'CP00'
    group by all
),

joined as (
    select
        s.code_pays,
        s.periode,
        s.trimestre,
        s.indice_salaire,
        s.salaire_moyen,
        h.hicp_trimestre,
        avg(s.indice_salaire) filter (where left(s.periode, 4) = '2021') over w as salaire_moyen_2021,
        avg(h.hicp_trimestre) filter (where left(s.periode, 4) = '2021') over w as hicp_moyen_2021
    from {{ ref('fct_salaire') }} as s
    inner join hicp_q as h using (code_pays, periode)
    window w as (partition by s.code_pays, right(s.trimestre, 1))
)

select
    code_pays,
    periode,
    trimestre,
    salaire_moyen                                                       as salaire_nominal_eur_mois,
    salaire_moyen / (hicp_trimestre / hicp_moyen_2021)                  as salaire_reel_eur_mois_prix_2021,
    100 * indice_salaire / salaire_moyen_2021                           as indice_salaire_nominal_2021,
    100 * hicp_trimestre / hicp_moyen_2021                              as indice_prix_2021,
    100 * (indice_salaire / salaire_moyen_2021) / (hicp_trimestre / hicp_moyen_2021) as indice_salaire_reel_2021,
    100 * (indice_salaire / salaire_moyen_2021) / (hicp_trimestre / hicp_moyen_2021) - 100
                                                                        as ecart_salaire_reel_2021_pct
from joined
