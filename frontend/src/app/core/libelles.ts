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

// Libellés des codes d'opération du journal
export const LIBELLE_ACTION: Record<string, string> = {
  EXERCICE_CREER: "Création d'un exercice",
  EXERCICE_SOUMETTRE: "Soumission d'un exercice",
  EXERCICE_VALIDER: "Validation d'un exercice",
  EXERCICE_REJETER: "Rejet d'un exercice",
  EXERCICE_CLOTURER: "Clôture d'un exercice",
  EXERCICE_SUPPRIMER: "Suppression d'un exercice",
  NOMENCLATURE_CREER: "Création dans la nomenclature",
  NOMENCLATURE_MODIFIER: "Modification de la nomenclature",
  NOMENCLATURE_SUPPRIMER: "Suppression dans la nomenclature",
  LIGNE_CREER: "Création d'une ligne budgétaire",
  LIGNE_MODIFIER: "Modification d'une ligne budgétaire",
  LIGNE_SUPPRIMER: "Suppression d'une ligne budgétaire",
  BUDGET_MODIFICATIF_CREER: "Soumission d'un budget modificatif",
  BUDGET_MODIFICATIF_VALIDER: "Validation d'un budget modificatif",
  BUDGET_MODIFICATIF_REJETER: "Rejet d'un budget modificatif",
  TIERS_CREER: "Création d'un tiers",
  TIERS_MODIFIER: "Modification d'un tiers",
  TIERS_SUPPRIMER: "Suppression d'un tiers",
  ENGAGEMENT_CREER: "Engagement de dépense",
  LIQUIDATION_CREER: "Liquidation d'un engagement",
  MANDAT_EMETTRE: "Émission d'un mandat",
  MANDAT_SIGNER: "Signature d'un mandat",
  MANDAT_ANNULER: "Annulation d'un mandat",
  MANDAT_MODIFIER: "Modification d'un mandat",
  MANDAT_SUPPRIMER: "Suppression d'un mandat",
  BORDEREAU_MANDATS_CREER: "Création d'un bordereau de mandats",
  BORDEREAU_MANDATS_SUPPRIMER: "Suppression d'un bordereau de mandats",
  PAIEMENT_CREER: "Paiement d'un mandat",
  TITRE_EDITER: "Édition d'un titre de recette",
  TITRE_ENREGISTRER: "Enregistrement d'un titre de recette",
  TITRE_ANNULER: "Annulation d'un titre de recette",
  TITRE_REDUIRE: "Réduction d'un titre de recette",
  TITRE_MODIFIER: "Modification d'un titre de recette",
  TITRE_SUPPRIMER: "Suppression d'un titre de recette",
  ENCAISSEMENT_CREER: "Encaissement",
  BORDEREAU_TITRES_CREER: "Création d'un bordereau de titres",
  BORDEREAU_TITRES_SUPPRIMER: "Suppression d'un bordereau de titres",
  UTILISATEUR_CREER: "Création d'un compte utilisateur",
  UTILISATEUR_VERROUILLER: "Verrouillage d'un compte",
  UTILISATEUR_DEVERROUILLER: "Déverrouillage d'un compte",
  UTILISATEUR_MOT_DE_PASSE: "Changement de mot de passe d'un compte",
  UTILISATEUR_SUPPRIMER: "Suppression d'un compte utilisateur",
  AUTRE: "Autre opération",
};
