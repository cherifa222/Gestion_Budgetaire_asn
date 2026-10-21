// Formes des données échangées avec l'API. Si un champ change côté backend, on corrige ici.
export type Role = "DG" | "SERVICE_FINANCIER" | "SERVICE_COMMERCIAL" | "ADMIN";
export interface ReponseConnexion { token: string; role: Role; nom: string; }
export interface Session {
 token: string;
 role: Role;
 nom: string;
 login: string;
 expiration: number; // date d'expiration du jeton, en millisecondes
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
export interface Tiers { id: number; raisonSocialeOuNom?: string; }
export interface Mandat {
 id: number;
 montant: number;
 dateEmission: string;
 statut: string;
 tiers?: Tiers;
}
export interface TitreRecette {
 id: number;
 numTitre: string;
 dateEdition: string;
 montantInitial: number;
 montantRegle: number;
 statut: string;
 tiers?: Tiers;
}