// Formes des données échangées avec l'API. Si un champ change côté backend, on corrige ici.
export type Role = "DG" | "SERVICE_FINANCIER" | "SERVICE_COMMERCIAL" | "ADMIN";

export interface ReponseConnexion { token: string; role: Role; nom: string; }

export interface Session {
  token: string;
  role: Role;
  nom: string;
  login: string;
  expiration: number;   // date d'expiration du jeton, en millisecondes
}

export type StatutExercice = "EN_PREPARATION" | "SOUMIS" | "VALIDE" | "REJETE" | "CLOTURE";

export interface Exercice {
  id: number;
  annee: number;
  dateDebut: string | null;
  dateFin: string | null;
  statut: StatutExercice;
  motifRejet?: string | null;
}

export interface Utilisateur {
  id: number;
  nom: string;
  login: string;
  role: Role;
  compteVerrouille: boolean;
  nombreTentativesEchouees: number;
}

export type RoleTiers = "CREANCIER" | "DEBITEUR" | "LES_DEUX";

export interface Tiers {
  id: number;
  raisonSocialeOuNom: string;
  contact?: string | null;
  adresse?: string | null;
  compteBancaire?: string | null;
  role: RoleTiers;
}

export type StatutEngagement = "ENGAGE" | "LIQUIDE" | "ANNULE";
export type StatutMandat = "EMIS" | "SIGNE" | "ANNULE";

export interface EngagementDepense {
  id: number;
  montantEngage: number;
  dateEngagement: string;
  statut: StatutEngagement;
  ligneBudgetaire: LigneBudgetaire;
  tiers: Tiers;
}

export interface Liquidation {
  id: number;
  montantLiquide: number;
  datePreparation: string;
  engagementDepense: EngagementDepense;
}

export interface Mandat {
  id: number;
  montant: number;
  dateEmission: string;
  statut: StatutMandat;
  liquidation?: Liquidation;
  ligneBudgetaire?: LigneBudgetaire;
  tiers?: Tiers;
  objet?: string | null;
  signataire?: { nom: string } | null;
  bordereauMandat?: { id: number } | null;
}

export interface BordereauMandat { id: number; dateEmission: string; }

export interface AnnulationMandat {
  id: number;
  libelle: string;
  motif: string;
  date: string;
  mandat: Mandat;
}

export type StatutTitre =
  "EDITE" | "ENREGISTRE" | "PARTIELLEMENT_RECOUVRE" | "SOLDE" | "ANNULE" | "REDUIT";
export type ModePaiement = "VIREMENT" | "CHEQUE" | "ESPECES";

export interface TitreRecette {
  id: number;
  numTitre: string;
  dateEdition: string;
  montantInitial: number;      // montant exigible : il baisse si une réduction est accordée
  montantRegle: number;
  soldeRestant: number;        // calculé par le serveur
  statut: StatutTitre;
  ligneBudgetaire?: LigneBudgetaire;
  tiers?: Tiers;
  editeur?: { nom: string } | null;
  verificateur?: { nom: string } | null;
  bordereauTitreRecette?: { id: number } | null;
}

export interface Encaissement {
  id: number;
  date: string;
  libelle?: string | null;
  montant: number;
  modePaiement: ModePaiement;
  titreRecette: TitreRecette;
}

export interface AnnulationTitre { id: number; motif: string; date: string; titreRecette: TitreRecette; }

export interface ReductionTitre {
  id: number;
  motif: string;
  montantReduction: number;
  date: string;
  titreRecette: TitreRecette;
}

export interface BordereauTitre { id: number; dateEmission: string; }

// ----- États (jour 12) -----
export interface LigneEtatDepense {
  libelleLigne: string;
  montantPrevisionnel: number;
  montantConsomme: number;
  montantDisponible: number;
  tauxExecution: number;
}

export interface LigneEtatRecette {
  codeComplet: string;
  libelleLigne: string;
  montantPrevisionnel: number;
  montantExigible: number;
  montantRecouvre: number;
  resteARecouvrer: number;
  tauxRecouvrement: number;
}

// ----- Nomenclature budgétaire (jour 4) -----
export interface Paragraphe { id: number; code: string; libelle: string; }
export interface Article { id: number; code: string; libelle: string; paragraphes: Paragraphe[]; }
export interface Chapitre { id: number; code: string; libelle: string; articles: Article[]; }
export interface Titre { id: number; code: string; libelle: string; chapitres: Chapitre[]; }

export type SensLigne = "DEPENSE" | "RECETTE";

export interface LigneBudgetaire {
  id: number;
  libelle: string;
  montantPrevisionnel: number;
  montantConsomme: number;
  montantDisponible: number;   // calculé par le serveur, jamais par le frontend
  codeComplet: string;         // forme T.C.A.P, calculée par le serveur
  sens: SensLigne;
  exercice?: { id: number; annee: number };
}

// ----- Budget modificatif (jour 5) -----
export type SensAjustement = "AUGMENTATION" | "DIMINUTION";

export interface Impact {
  id: number;
  montantAjustement: number;
  sens: SensAjustement;
  ligneBudgetaire: LigneBudgetaire;
}

export interface BudgetModificatif {
  id: number;
  date: string;
  motif: string;
  statut: string;
  motifRejet?: string | null;
  exercice?: { id: number; annee: number };
  validateur?: { nom: string } | null;
  impacts: Impact[];
}

// ----- Paiements (jour 13) -----
export interface Paiement {
  id: number;
  datePaiement: string;
  montant: number;
  modePaiement: ModePaiement;
  reference?: string | null;
  mandat: Mandat;
  operateur?: { nom: string } | null;
}

// ----- Journal des opérations (jour 15) -----
export interface JournalOperation {
  id: number;
  dateHeure: string;
  login: string;
  role?: string | null;
  action: string;          // code de l'opération, par exemple MANDAT_SIGNER
  cibleId?: number | null;
  methode?: string | null;
  chemin?: string | null;
  codeHttp: number;
  motif?: string | null;
}
