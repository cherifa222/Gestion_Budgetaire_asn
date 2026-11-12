import { Role } from "./modeles";

export interface EntreeMenu { libelle: string; route: string; roles: Role[]; }
export interface GroupeMenu { titre: string; entrees: EntreeMenu[]; }

export const TOUS_LES_METIERS: Role[] = ["DG", "SERVICE_FINANCIER", "SERVICE_COMMERCIAL"];

export const MENU: GroupeMenu[] = [
  {
    titre: "Général",
    entrees: [
      { libelle: "Accueil", route: "/accueil", roles: [...TOUS_LES_METIERS, "ADMIN"] },
      { libelle: "Tableau de bord", route: "/tableau-de-bord", roles: [...TOUS_LES_METIERS, "ADMIN"] },
    ],
  },
  {
    titre: "Prévision",
    entrees: [
      { libelle: "Exercices budgétaires", route: "/exercices", roles: TOUS_LES_METIERS },
      { libelle: "Budget", route: "/budget", roles: TOUS_LES_METIERS },
      { libelle: "Budgets modificatifs", route: "/budgets-modificatifs", roles: TOUS_LES_METIERS },
    ],
  },
  {
    titre: "Dépenses",
    entrees: [
      { libelle: "Engagements", route: "/engagements", roles: TOUS_LES_METIERS },
      { libelle: "Liquidations", route: "/liquidations", roles: TOUS_LES_METIERS },
      { libelle: "Mandats", route: "/mandats", roles: TOUS_LES_METIERS },
      { libelle: "Paiements", route: "/paiements", roles: TOUS_LES_METIERS },
      { libelle: "Bordereaux et annulations", route: "/bordereaux", roles: TOUS_LES_METIERS },
    ],
  },
  {
    titre: "Recettes",
    entrees: [
      { libelle: "Titres de recette", route: "/titres-recette", roles: TOUS_LES_METIERS },
      { libelle: "Recouvrement", route: "/recouvrement", roles: TOUS_LES_METIERS },
      { libelle: "Bordereaux de titres", route: "/bordereaux-titres", roles: TOUS_LES_METIERS },
    ],
  },
  {
    titre: "Tiers",
    entrees: [
      { libelle: "Répertoire des tiers", route: "/tiers", roles: TOUS_LES_METIERS },
    ],
  },
  {
    titre: "États",
    entrees: [
      { libelle: "États et situations", route: "/etats", roles: TOUS_LES_METIERS },
    ],
  },
  {
    titre: "Contrôle",
    entrees: [
      { libelle: "Journal des opérations", route: "/journal", roles: ["DG", "ADMIN"] },
    ],
  },
  {
    titre: "Administration",
    entrees: [
      { libelle: "Utilisateurs", route: "/utilisateurs", roles: ["ADMIN"] },
    ],
  },
];
