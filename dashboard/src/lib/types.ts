/** Types du contrat data/exports/energy_prices.json (schema_version 1, cf. docs/integration.md). */

export interface Association {
  n: number;
  spearman_rho: number;
  spearman_p: number;
  slope: number;
  intercept: number;
  r2: number;
}

export interface Pays {
  code_pays: string;
  nom: string;
  zone_euro: boolean;
  est_agregat: boolean;
  origine_gaz_masquee: boolean;
  pays_focus: boolean;
  lat: number | null;
  lon: number | null;
}

export interface Poste {
  code_coicop: string;
  libelle: string;
  niveau: string;
  ponderation: number;
}

export interface Evenement {
  date: string;
  code_evenement: string;
  libelle: string;
  categorie: string;
  source: string;
}

export interface MarchePoint {
  periode: string;
  prix_ttf_eur_mwh: number;
  prix_brent_eur_bbl: number;
  usd_par_eur: number;
  ttf_base_ref: number;
  brent_base_ref: number;
  evenements: string | null;
}

export interface MixPoint {
  code_pays: string;
  code_source: string;
  generation_twh: number;
  part_pct: number;
}

export interface FluxGaz {
  annees: number[];
  unite: string;
  pays: Record<string, { russie_mm3: number[]; total_mm3: number[] }>;
  ue27: { russie_mm3: number[]; total_mm3: number[]; part_russie_pct: (number | null)[] };
  avertissement: string;
}

export interface PanelPrix {
  periodes: string[];
  series: Record<string, Record<string, { taux_annuel: (number | null)[]; indice_base_ref: (number | null)[] }>>;
}

export interface Contributions {
  periodes: string[];
  postes: string[];
  series: Record<string, Record<string, number[]>>;
}

export interface DependancePoint {
  code_pays: string;
  nom: string;
  zone_euro: boolean;
  pays_focus: boolean;
  origine_gaz_masquee: boolean;
  part_gaz_russe_2021_pct: number | null;
  part_fossile_2021_pct: number;
  part_gaz_elec_2021_pct: number;
  part_nucleaire_2021_pct: number;
  part_renouvelable_2021_pct: number;
  pic_inflation_totale_pct: number;
  date_pic_totale: string;
  pic_inflation_energie_pct: number;
  date_pic_energie: string;
  pic_inflation_electricite_pct: number;
  inflation_cumulee_2021_2024_pct: number;
  duree_au_dessus_5pct_mois: number;
}

export interface Atypique {
  code_pays: string;
  residu_std: number;
  au_dessus: boolean;
}

export interface Hypothese {
  hypothese: string;
  statut: string;
  principal: Association;
  atypiques: Atypique[];
}

export interface Dependance {
  h1: Hypothese & {
    exclus: string[];
    sensibilite_tous_pays: Association;
    issues_secondaires: Record<string, Association>;
    issues_secondaires_zone_euro: Record<string, Association>;
  };
  h2: Hypothese & { fossile_vs_pic_energie: Association };
  points: DependancePoint[];
}

export interface TransmissionSerie {
  zone: string;
  code_coicop: string;
  correlations: (number | null)[];
  k_star: number | null;
  corr_k_star: number | null;
  k_star_au_bord: boolean;
  robustesse_mensuelle: { correlations: (number | null)[]; k_star: number | null; corr_k_star: number | null };
  adf_p_poste: number;
}

export interface Transmission {
  hypothese: string;
  methode: string;
  max_lag: number;
  adf_p_ttf: number;
  series: TransmissionSerie[];
  k_star_zone_euro: Record<string, number | null>;
  statut: string;
}

export interface AsymetrieSerie {
  zone: string;
  code_coicop: string;
  date_pic: string;
  hausse_pct: number;
  part_hausse_effacee_pct: number | null;
  cliquet: boolean;
}

export interface AidesPays {
  code_pays: string;
  nom: string;
  pays_focus: boolean;
  aides_menages_meur: number | null;
  aides_menages_pct_pib: number | null;
  aides_menages_prix_pct_pib: number | null;
  pic_inflation_totale_pct: number;
  pic_inflation_energie_pct: number;
  creux_salaire_reel_pct: number | null;
  trimestre_creux: string | null;
  salaire_reel_fin_2024_pct: number | null;
}

export interface Aides {
  hypothese: string;
  avertissement: string;
  aides_vs_pic_energie: Association;
  aides_vs_pic_total: Association;
  aides_prix_vs_pic_energie: Association;
  aides_vs_creux_salaire_reel: Association;
  pays_avec_baisse_salaire_reel: number;
  pays_couverts_salaire: number;
  statut: string;
  pays: AidesPays[];
  salaire_reel_trimestriel_focus: { code_pays: string; periode: string; trimestre: string; indice_salaire_reel_2021: number }[];
}

export interface Profil {
  key: string;
  nom: string;
  description: string;
  label: string;
  pays: string[];
  taille: number;
  centroide: Record<string, number>;
}

export interface Profils {
  variables: string[];
  balayage_k: { k: number; inertie: number; silhouette: number }[];
  k: number;
  regle_k: string;
  n_ajustement: number;
  profils: Profil[];
  pays: ({ code_pays: string; nom: string; profil: string; rattache: boolean } & Record<string, unknown>)[];
  avertissement: string;
}

export interface SoutienUkraine {
  hypothese: string;
  cadre: string;
  association: Association;
  statut: string;
  pays: { code_pays: string; nom: string; total_meur: number; total_pct_pib_2021: number; part_gaz_russe_2021_pct: number | null; origine_gaz_masquee: boolean }[];
  par_type: { code_pays: string; type_aide: string; montant_meur: number; montant_pct_pib_2021: number }[];
}

/* ------------------------------------------------------------------ simulateur */
export type BasketKey = "alimentation" | "electricite" | "gaz" | "carburant" | "services" | "biens";
export type Basket = Partial<Record<BasketKey, number>>;

export interface SimCountry {
  nom: string;
  indices: Record<string, number[]>;
  inflation_officielle: number[];
  salaire_indice_annuel: Record<string, number> | null;
  panier_moyen: Record<BasketKey, number>;
  substitution_gaz: string | null;
}

export interface HouseholdProfile {
  key: string;
  nom: string;
  label: string;
  hypothese: string;
  panier: Basket;
}

export interface SimulatorSection {
  periodes: string[];
  base: string;
  composantes: { key: BasketKey; code_coicop: string }[];
  profils_types: HouseholdProfile[];
  pays: Record<string, SimCountry>;
}

export interface SimPayload {
  pays: string;
  panier?: Basket;
  profil?: string;
  salaire_mensuel_eur?: number;
  pays_comparaison?: string;
}

export interface SimRow {
  periode: string;
  inflation_ressentie_pct: number;
  inflation_officielle_pct: number;
  ecart_pp: number;
  hausse_cumulee_pct: number;
}

export interface PurchasingPower {
  salaire_2021_eur: number;
  salaire_nominal_fin_eur: number;
  salaire_reel_fin_eur_2021: number;
  ecart_reel_fin_pct: number;
  pire_mois: string;
  ecart_reel_pire_pct: number;
  serie: { periode: string; salaire_nominal_eur: number; salaire_reel_eur_2021: number }[];
}

export interface SimResult {
  pays: string;
  panier: Record<BasketKey, number>;
  serie: SimRow[];
  pic: { periode: string; inflation_ressentie_pct: number };
  ecart_moyen_pp: number;
  hausse_cumulee_pct: number;
  pouvoir_achat?: PurchasingPower | null;
  pouvoir_achat_indisponible?: string;
  comparaison?: {
    pays: string;
    pic: { periode: string; inflation_ressentie_pct: number };
    hausse_cumulee_pct: number;
    ecart_hausse_cumulee_pp: number;
  };
}

export interface KeyMessages {
  chiffres_cles: {
    pic_ttf_eur_mwh: number;
    pic_ttf_periode: string;
    ttf_reference_eur_mwh: number;
    multiplicateur_ttf: number;
    pic_inflation_zone_euro_pct: number;
    pic_inflation_zone_euro_periode: string;
  };
  [key: string]: unknown;
}

export interface EnergyPrices {
  meta: { schema_version: number; genere_le: string; titre: string; sources: Record<string, string>; avertissement: string };
  pays: Pays[];
  postes: Poste[];
  evenements: Evenement[];
  marche_energie: MarchePoint[];
  mix_electrique_2021: MixPoint[];
  flux_gaz_russe: FluxGaz;
  panel_prix: PanelPrix;
  contributions: Contributions;
  dependance: Dependance;
  transmission: Transmission;
  asymetrie: { question: string; methode: string; series: AsymetrieSerie[] };
  aides: Aides;
  profils: Profils;
  soutien_ukraine: SoutienUkraine;
  simulateur: SimulatorSection;
  reference_cases: { payload: SimPayload; attendu: SimResult }[];
  a_retenir: KeyMessages & Record<string, string | KeyMessages["chiffres_cles"]>;
}
