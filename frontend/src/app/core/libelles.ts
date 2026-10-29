import { ModePaiement, Role, RoleTiers, SensAjustement, SensLigne } from "./modeles";

export const LIBELLE_ROLE: Record<Role, string> = {
  DG: "Directeur général",
  SERVICE_FINANCIER: "Service financier",
  SERVICE_COMMERCIAL: "Service commercial",
  ADMIN: "Administrateur",
};

export interface StatutAffiche { libelle: string; classe: "neutre" | "info" | "succes" | "danger" | "alerte"; }

// Un seul dictionnaire pour tous les statuts de l'application
export const STATUTS: Record<string, StatutAffiche> = {
  EN_PREPARATION: { libelle: "En préparation", classe: "neutre" },
  EN_ELABORATION: { libelle: "En élaboration", classe: "neutre" },
  SOUMIS: { libelle: "Soumis", classe: "info" },
  VALIDE: { libelle: "Validé", classe: "succes" },
  REJETE: { libelle: "Rejeté", classe: "danger" },
  CLOTURE: { libelle: "Clôturé", classe: "neutre" },
  EMIS: { libelle: "Émis", classe: "info" },
  SIGNE: { libelle: "Signé", classe: "succes" },
  ANNULE: { libelle: "Annulé", classe: "danger" },
  EDITE: { libelle: "Édité", classe: "info" },
  ENREGISTRE: { libelle: "Enregistré", classe: "succes" },
  PARTIELLEMENT_RECOUVRE: { libelle: "Partiellement recouvré", classe: "alerte" },
  SOLDE: { libelle: "Soldé", classe: "succes" },
  REDUIT: { libelle: "Réduit", classe: "alerte" },
  ENGAGE: { libelle: "Engagé", classe: "info" },
  LIQUIDE: { libelle: "Liquidé", classe: "succes" },
};

export const LIBELLE_SENS: Record<SensLigne, string> = {
  DEPENSE: "Dépense",
  RECETTE: "Recette",
};

export const LIBELLE_AJUSTEMENT: Record<SensAjustement, string> = {
  AUGMENTATION: "Augmentation",
  DIMINUTION: "Diminution",
};

export const LIBELLE_ROLE_TIERS: Record<RoleTiers, string> = {
  CREANCIER: "Créancier (fournisseur)",
  DEBITEUR: "Débiteur (client)",
  LES_DEUX: "Créancier et débiteur",
};

export const LIBELLE_MODE_PAIEMENT: Record<ModePaiement, string> = {
  VIREMENT: "Virement",
  CHEQUE: "Chèque",
  ESPECES: "Espèces",
};
