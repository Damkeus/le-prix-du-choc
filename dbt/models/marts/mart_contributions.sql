-- Contribution de chaque grand poste (FOOD, NRG, IGD_NNRG, SERV) au glissement annuel de l'ensemble.
-- Décomposition EXACTE d'un indice chaîné chaque décembre (méthode HICP), pour le mois t de l'année y :
--   I(t) - I(t-12) = I(dec y-1) · Σ w_y (I_i(t)/I_i(dec y-1) - 1)
--                  + I(dec y-2) · Σ w_{y-1} (I_i(dec y-1)/I_i(dec y-2) - I_i(t-12)/I_i(dec y-2))
-- contribution_i = 100 × (terme du poste i) / I(t-12), en points de pourcentage.
{% set components = ['FOOD', 'NRG', 'IGD_NNRG', 'SERV'] %}
with idx as (
    select i.code_pays, i.code_coicop, i.periode, m.annee, m.mois, m.premier_jour, i.indice, i.taux_annuel
    from {{ ref('fct_indice_prix') }} as i
    inner join {{ ref('dim_mois') }} as m using (periode)
    where i.code_coicop in ('CP00', {% for c in components %}'{{ c }}'{% if not loop.last %}, {% endif %}{% endfor %})
),

dec as (
    select code_pays, code_coicop, annee, indice as indice_dec from idx where mois = 12
),

-- Pour chaque (pays, poste, mois t) : I(t), I(t-12), I(dec y-1), I(dec y-2)
levels as (
    select
        t.code_pays, t.code_coicop, t.periode, t.annee, t.taux_annuel,
        t.indice   as i_t,
        l.indice   as i_t12,
        d1.indice_dec as i_dec1,
        d2.indice_dec as i_dec2
    from idx as t
    inner join idx as l
        on l.code_pays = t.code_pays and l.code_coicop = t.code_coicop
       and l.premier_jour = t.premier_jour - interval 12 month
    inner join dec as d1 on d1.code_pays = t.code_pays and d1.code_coicop = t.code_coicop and d1.annee = t.annee - 1
    inner join dec as d2 on d2.code_pays = t.code_pays and d2.code_coicop = t.code_coicop and d2.annee = t.annee - 2
),

components as (
    select
        c.code_pays, c.periode, c.annee, c.code_coicop,
        w1.ponderation_pm / 1000 as w_y,
        w0.ponderation_pm / 1000 as w_y1,
        c.i_t, c.i_t12, c.i_dec1, c.i_dec2,
        a.i_t12  as a_t12,
        a.i_dec1 as a_dec1,
        a.i_dec2 as a_dec2,
        a.taux_annuel as taux_annuel_ensemble
    from levels as c
    inner join levels as a on a.code_pays = c.code_pays and a.periode = c.periode and a.code_coicop = 'CP00'
    inner join {{ ref('fct_ponderation') }} as w1
        on w1.code_pays = c.code_pays and w1.code_coicop = c.code_coicop and w1.annee = c.annee
    inner join {{ ref('fct_ponderation') }} as w0
        on w0.code_pays = c.code_pays and w0.code_coicop = c.code_coicop and w0.annee = c.annee - 1
    where c.code_coicop <> 'CP00'
)

select
    code_pays,
    periode,
    code_coicop,
    w_y * 1000 as ponderation_pm,
    100 * (
        a_dec1 * w_y * (i_t / i_dec1 - 1)
        + a_dec2 * w_y1 * (i_dec1 / i_dec2 - i_t12 / i_dec2)
    ) / a_t12 as contribution_pp,
    taux_annuel_ensemble
from components
