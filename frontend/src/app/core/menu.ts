import { Role } from "./modeles";
export interface EntreeMenu { libelle: string; route: string; roles: Role[]; }
export interface GroupeMenu { titre: string; entrees: EntreeMenu[]; }
export const TOUS_LES_METIERS: Role[] = ["DG", "SERVICE_FINANCIER", "SERVICE_COMMERCIAL"];
export const MENU: GroupeMenu[] = [
 {
 titre: "Général",
 entrees: [
 { libelle: "Accueil", route: "/accueil", roles: [...TOUS_LES_METIERS, "ADMIN"] },
 ],
 },
];