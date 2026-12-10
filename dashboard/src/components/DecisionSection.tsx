import { ArrowRight, Calculator, GitCompareArrows, Hourglass, Scale } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SERIES } from "../data/scenarios";
import { formatSigned } from "../lib/format";

const eff = (id: string) => (SERIES.find((s) => s.id === id) as (typeof SERIES)[number]).effect;

interface Card {
  Icon: LucideIcon;
  step: string;
  title: string;
  finding: string;
  habit: string;
}

/** Conclusion du récit : de l'enquête de la rédaction à des réflexes de consommateur, tous adossés à un chiffre du site. */
export function DecisionSection() {
  const ttf = eff("ttf");
  const oils = eff("huiles");
  const sugar = eff("sucre");
  const dairy = eff("laitiers");
  const cards: Card[] = [
    {
      Icon: Scale, step: "Comprendre", title: "Séparer le choc du bruit",
      finding: `En 2022, le gaz a coûté en moyenne ${ttf.plateau} % de plus que dans notre scénario « sans guerre » (plateau), soit environ ${Math.round(1 + ttf.plateau / 100)} fois plus. Sur l'alimentation, l'effet est faible et très variable selon le produit.`,
      habit: "Devant une hausse, demandez : est-ce un vrai choc, ou la tendance habituelle ? Un gros écart avec le scénario « sans guerre » est un signal ; un petit, souvent non.",
    },
    {
      Icon: GitCompareArrows, step: "Comparer", title: "Regarder produit par produit",
      finding: `L'indice alimentaire global masque tout : les huiles (${formatSigned(oils.trend, 0, "%")}) et le sucre (${formatSigned(sugar.trend, 0, "%")}) sont retombés sous leur tendance, les produits laitiers (${formatSigned(dairy.plateau, 0, "%")}) sont restés au-dessus.`,
      habit: "Votre panier n'est pas « l'alimentation ». Repérez les postes qui ont reculé pour arbitrer, plutôt que de subir la moyenne.",
    },
    {
      Icon: Hourglass, step: "Anticiper", title: "Compter le décalage",
      finding: "Le gaz de marché met des mois à atteindre la facture, et plus longtemps encore à en redescendre (cliquet, asymétrie « fusée et plume »). Selon le pays, tarif indexé, contrat annuel ou bouclier.",
      habit: "Avant de changer de contrat ou de fournisseur, regardez où vous vous situez dans ce décalage. Un prix de marché qui baisse n'est pas encore votre prix.",
    },
    {
      Icon: Calculator, step: "Agir", title: "Mesurer sa propre inflation",
      finding: "L'inflation officielle est une moyenne. Selon la part de l'énergie, de l'alimentation et des services dans votre budget, la vôtre diffère, parfois de plusieurs points.",
      habit: "Composez votre panier dans le simulateur : vous saurez sur quel poste agir en premier, et ce qu'il reste de votre salaire.",
    },
  ];
  return (
    <div>
      <div className="card-ember p-6">
        <p className="font-mono text-[11px] uppercase tracking-wider text-ember">Le mot de la rédaction</p>
        <p className="mt-3 font-serif text-2xl leading-snug text-ink sm:text-[1.7rem]">
          Nous sommes une équipe de journalistes-analystes. Notre travail n'est pas de prédire les prix, mais de vous rendre lisible
          ce qui s'est passé, pour que la prochaine hausse ne vous prenne pas par surprise.
        </p>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-dim">
          Un consommateur informé consomme plus intelligemment, et donc souvent moins cher. Voici ce que 27 pays, quatre ans de données et
          deux scénarios « sans guerre » nous permettent d'affirmer, et les quatre réflexes qui en découlent.
        </p>
      </div>

      <ol className="mt-6 grid gap-4 sm:grid-cols-2">
        {cards.map((c, i) => (
          <li key={c.title} className="card flex flex-col p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-ember/12 text-ember-bright ring-1 ring-ember/25"><c.Icon size={20} aria-hidden /></span>
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{i + 1} · {c.step}</p>
            </div>
            <h3 className="mt-3 font-serif text-xl">{c.title}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-soft">{c.finding}</p>
            <p className="mt-3 border-t border-line pt-3 text-[13px] leading-relaxed text-dim">
              <span className="text-ember-bright">Le réflexe · </span>{c.habit}
            </p>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface/60 p-5">
        <p className="max-w-xl text-[13px] leading-relaxed text-muted">
          Ces repères sont de l'information, pas du conseil financier : les scénarios « sans guerre » sont des estimations avec une marge
          d'erreur (voir le scoreur), et corrélation ne vaut pas causalité.
        </p>
        <a href="#simulateur" className="inline-flex items-center gap-2 rounded-full bg-ember px-5 py-2.5 text-[13px] font-medium text-night-deep transition-transform hover:scale-[1.03]">
          Retour au simulateur <ArrowRight size={14} aria-hidden />
        </a>
      </div>
    </div>
  );
}
