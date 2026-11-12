import { DocumentImprimable, TableauDocument, dateFr, fcfa } from "./document.service";
import { LIBELLE_AJUSTEMENT, LIBELLE_MODE_PAIEMENT, LIBELLE_ROLE_TIERS, STATUTS } from "./libelles";
import {
  AnnulationMandat, AnnulationTitre, BordereauMandat, BordereauTitre, BudgetModificatif, Encaissement,
  EngagementDepense, Exercice, LigneBudgetaire, Liquidation, Mandat, Paiement, ReductionTitre, SensLigne,
  Tiers, TitreRecette,
} from "./modeles";

const statut = (code: string) => STATUTS[code]?.libelle ?? code;
const total = (valeurs: (number | string)[]) => valeurs.reduce<number>((s, v) => s + Number(v), 0);
const SIGNATURES = ["Le Service financier", "Le Directeur général"];

function tableauLignes(titre: string, sens: SensLigne, lignes: LigneBudgetaire[]): TableauDocument | null {
  const l = lignes.filter(x => x.sens === sens);
  if (l.length === 0) return null;
  return {
    titre,
    entetes: ["Code", "Libellé", "Prévisionnel", "Consommé", "Disponible"],
    colonnesNumeriques: [2, 3, 4],
    lignes: l.map(x => [x.codeComplet, x.libelle, fcfa(x.montantPrevisionnel),
                        fcfa(x.montantConsomme), fcfa(x.montantDisponible)]),
    pied: ["Total", "", fcfa(total(l.map(x => x.montantPrevisionnel))),
           fcfa(total(l.map(x => x.montantConsomme))), fcfa(total(l.map(x => x.montantDisponible)))],
  };
}

export function documentBudget(e: Exercice, lignes: LigneBudgetaire[]): DocumentImprimable {
  const tableaux = [tableauLignes("Dépenses", "DEPENSE", lignes), tableauLignes("Recettes", "RECETTE", lignes)]
    .filter((t): t is TableauDocument => t !== null);
  return {
    titre: "Budget de l'exercice " + e.annee,
    sousTitre: "Statut : " + statut(e.statut),
    champs: [
      { libelle: "Exercice", valeur: String(e.annee) },
      { libelle: "Période", valeur: dateFr(e.dateDebut) + " au " + dateFr(e.dateFin) },
      { libelle: "Nombre de lignes", valeur: String(lignes.length) },
    ],
    tableaux,
    signatures: SIGNATURES,
  };
}

export function documentBudgetModificatif(bm: BudgetModificatif): DocumentImprimable {
  const champs = [
    { libelle: "Date", valeur: dateFr(bm.date) },
    { libelle: "Exercice", valeur: String(bm.exercice?.annee ?? "") },
    { libelle: "Statut", valeur: statut(bm.statut) },
    { libelle: "Motif", valeur: bm.motif },
  ];
  if (bm.validateur) champs.push({ libelle: "Validé par", valeur: bm.validateur.nom });
  if (bm.statut === "REJETE") champs.push({ libelle: "Motif du rejet", valeur: bm.motifRejet ?? "" });
  return {
    titre: "Budget modificatif n° " + bm.id,
    champs,
    tableaux: [{
      titre: "Lignes impactées",
      entetes: ["Ligne", "Sens", "Ajustement", "Prévisionnel actuel"],
      colonnesNumeriques: [2, 3],
      lignes: bm.impacts.map(i => [i.ligneBudgetaire.codeComplet + "  " + i.ligneBudgetaire.libelle,
        LIBELLE_AJUSTEMENT[i.sens], fcfa(i.montantAjustement), fcfa(i.ligneBudgetaire.montantPrevisionnel)]),
    }],
    signatures: SIGNATURES,
  };
}

export function documentEngagement(e: EngagementDepense): DocumentImprimable {
  return {
    titre: "Fiche d'engagement n° " + e.id,
    champs: [
      { libelle: "Date", valeur: dateFr(e.dateEngagement) },
      { libelle: "Exercice", valeur: String(e.ligneBudgetaire.exercice?.annee ?? "") },
      { libelle: "Ligne budgétaire", valeur: e.ligneBudgetaire.codeComplet + "  " + e.ligneBudgetaire.libelle },
      { libelle: "Bénéficiaire", valeur: e.tiers.raisonSocialeOuNom },
      { libelle: "Montant engagé", valeur: fcfa(e.montantEngage) },
      { libelle: "Statut", valeur: statut(e.statut) },
    ],
    signatures: SIGNATURES,
  };
}

export function documentLiquidation(l: Liquidation, mandat?: Mandat): DocumentImprimable {
  const e = l.engagementDepense;
  return {
    titre: "Fiche de liquidation n° " + l.id,
    champs: [
      { libelle: "Date", valeur: dateFr(l.datePreparation) },
      { libelle: "Engagement", valeur: "n° " + e.id },
      { libelle: "Ligne budgétaire", valeur: e.ligneBudgetaire.codeComplet + "  " + e.ligneBudgetaire.libelle },
      { libelle: "Bénéficiaire", valeur: e.tiers.raisonSocialeOuNom },
      { libelle: "Montant engagé", valeur: fcfa(e.montantEngage) },
      { libelle: "Montant liquidé", valeur: fcfa(l.montantLiquide) },
      { libelle: "Reliquat restitué", valeur: fcfa(Number(e.montantEngage) - Number(l.montantLiquide)) },
      { libelle: "Mandat", valeur: mandat ? "n° " + mandat.id + " (" + statut(mandat.statut) + ")" : "Pas encore de mandat" },
    ],
    signatures: SIGNATURES,
  };
}

export function documentMandat(m: Mandat): DocumentImprimable {
  const champs = [
    { libelle: "Date d'émission", valeur: dateFr(m.dateEmission) },
    { libelle: "Bénéficiaire", valeur: m.tiers?.raisonSocialeOuNom ?? "" },
    { libelle: "Compte bancaire", valeur: m.tiers?.compteBancaire ?? "" },
    { libelle: "Ligne budgétaire", valeur: (m.ligneBudgetaire?.codeComplet ?? "") + "  " + (m.ligneBudgetaire?.libelle ?? "") },
    { libelle: "Objet", valeur: m.objet ?? "" },
    { libelle: "Montant", valeur: fcfa(m.montant) },
    { libelle: "Statut", valeur: statut(m.statut) },
  ];
  if (m.signataire) champs.push({ libelle: "Signé par", valeur: m.signataire.nom });
  if (m.bordereauMandat) champs.push({ libelle: "Bordereau", valeur: "n° " + m.bordereauMandat.id });
  return { titre: "Mandat de paiement n° " + m.id, champs, signatures: SIGNATURES };
}

export function documentBordereau(b: BordereauMandat, mandats: Mandat[]): DocumentImprimable {
  return {
    titre: "Bordereau de mandats n° " + b.id,
    sousTitre: "Émis le " + dateFr(b.dateEmission) + ". " + mandats.length + " mandat(s).",
    tableaux: [{
      entetes: ["Mandat n°", "Bénéficiaire", "Ligne", "Signé par", "Montant"],
      colonnesNumeriques: [4],
      lignes: mandats.map(m => [String(m.id), m.tiers?.raisonSocialeOuNom ?? "", m.ligneBudgetaire?.codeComplet ?? "",
        m.signataire?.nom ?? "", fcfa(m.montant)]),
      pied: ["Total du bordereau", "", "", "", fcfa(total(mandats.map(m => m.montant)))],
    }],
    signatures: SIGNATURES,
  };
}

export function documentAnnulations(annulations: AnnulationMandat[]): DocumentImprimable {
  return {
    titre: "Bordereau d'annulation de mandats",
    sousTitre: annulations.length + " mandat(s) annulé(s).",
    tableaux: [{
      entetes: ["Date", "N°", "Mandat n°", "Bénéficiaire", "Crédit restitué", "Motif"],
      colonnesNumeriques: [4],
      lignes: annulations.map(a => [dateFr(a.date), String(a.id), String(a.mandat.id),
        a.mandat.tiers?.raisonSocialeOuNom ?? "", fcfa(a.mandat.montant), a.motif]),
      pied: ["Total restitué", "", "", "", fcfa(total(annulations.map(a => a.mandat.montant))), ""],
    }],
    signatures: SIGNATURES,
  };
}

export function documentTiers(t: Tiers): DocumentImprimable {
  return {
    titre: "Fiche tiers : " + t.raisonSocialeOuNom,
    champs: [
      { libelle: "Raison sociale ou nom", valeur: t.raisonSocialeOuNom },
      { libelle: "Rôle", valeur: LIBELLE_ROLE_TIERS[t.role] },
      { libelle: "Contact", valeur: t.contact ?? "" },
      { libelle: "Adresse", valeur: t.adresse ?? "" },
      { libelle: "Compte bancaire", valeur: t.compteBancaire ?? "" },
    ],
  };
}

// ----- Recettes (jours 10 à 12) -----
const SIGNATURES_RECETTE = ["Le Service commercial", "Le Service financier"];

export function documentTitreRecette(t: TitreRecette, encaissements: Encaissement[]): DocumentImprimable {
  const champs = [
    { libelle: "Date d'édition", valeur: dateFr(t.dateEdition) },
    { libelle: "Exercice", valeur: String(t.ligneBudgetaire?.exercice?.annee ?? "") },
    { libelle: "Ligne budgétaire", valeur: (t.ligneBudgetaire?.codeComplet ?? "") + "  " + (t.ligneBudgetaire?.libelle ?? "") },
    { libelle: "Débiteur", valeur: t.tiers?.raisonSocialeOuNom ?? "" },
    { libelle: "Adresse", valeur: t.tiers?.adresse ?? "" },
    { libelle: "Montant exigible", valeur: fcfa(t.montantInitial) },
    { libelle: "Montant recouvré", valeur: fcfa(t.montantRegle) },
    { libelle: "Solde restant dû", valeur: fcfa(t.soldeRestant) },
    { libelle: "Statut", valeur: statut(t.statut) },
    { libelle: "Édité par", valeur: t.editeur?.nom ?? "" },
  ];
  if (t.verificateur) champs.push({ libelle: "Enregistré par", valeur: t.verificateur.nom });
  const tableaux: TableauDocument[] = [];
  if (encaissements.length > 0) {
    tableaux.push({
      titre: "Encaissements sur ce titre",
      entetes: ["Date", "Mode de paiement", "Libellé", "Montant"],
      colonnesNumeriques: [3],
      lignes: encaissements.map(e => [dateFr(e.date), LIBELLE_MODE_PAIEMENT[e.modePaiement], e.libelle ?? "", fcfa(e.montant)]),
      pied: ["Total encaissé", "", "", fcfa(total(encaissements.map(e => e.montant)))],
    });
  }
  return { titre: "Titre de recette " + t.numTitre, champs, tableaux, signatures: SIGNATURES_RECETTE };
}

export function documentRecu(e: Encaissement): DocumentImprimable {
  const t = e.titreRecette;
  return {
    titre: "Reçu d'encaissement n° " + e.id,
    champs: [
      { libelle: "Date", valeur: dateFr(e.date) },
      { libelle: "Titre de recette", valeur: t.numTitre },
      { libelle: "Débiteur", valeur: t.tiers?.raisonSocialeOuNom ?? "" },
      { libelle: "Mode de paiement", valeur: LIBELLE_MODE_PAIEMENT[e.modePaiement] },
      { libelle: "Libellé", valeur: e.libelle ?? "" },
      { libelle: "Montant encaissé", valeur: fcfa(e.montant) },
      { libelle: "Solde restant dû sur le titre", valeur: fcfa(t.soldeRestant) },
    ],
    signatures: ["Le Service financier"],
  };
}

export function documentBordereauTitres(b: BordereauTitre, titres: TitreRecette[]): DocumentImprimable {
  return {
    titre: "Bordereau de titres de recette n° " + b.id,
    sousTitre: "Émis le " + dateFr(b.dateEmission) + ". " + titres.length + " titre(s).",
    tableaux: [{
      entetes: ["Référence", "Débiteur", "Ligne", "Montant exigible"],
      colonnesNumeriques: [3],
      lignes: titres.map(t => [t.numTitre, t.tiers?.raisonSocialeOuNom ?? "", t.ligneBudgetaire?.codeComplet ?? "",
        fcfa(t.montantInitial)]),
      pied: ["Total du bordereau", "", "", fcfa(total(titres.map(t => t.montantInitial)))],
    }],
    signatures: SIGNATURES,
  };
}

export function documentAnnulationsTitres(annulations: AnnulationTitre[]): DocumentImprimable {
  return {
    titre: "Bordereau d'annulation de titres de recette",
    sousTitre: annulations.length + " titre(s) annulé(s).",
    tableaux: [{
      entetes: ["Date", "Titre", "Débiteur", "Montant", "Motif"],
      colonnesNumeriques: [3],
      lignes: annulations.map(a => [dateFr(a.date), a.titreRecette.numTitre,
        a.titreRecette.tiers?.raisonSocialeOuNom ?? "", fcfa(a.titreRecette.montantInitial), a.motif]),
    }],
    signatures: SIGNATURES,
  };
}

export function documentReductionsTitres(reductions: ReductionTitre[]): DocumentImprimable {
  return {
    titre: "Bordereau de réduction de titres de recette",
    sousTitre: reductions.length + " réduction(s).",
    tableaux: [{
      entetes: ["Date", "Titre", "Débiteur", "Réduction", "Motif"],
      colonnesNumeriques: [3],
      lignes: reductions.map(r => [dateFr(r.date), r.titreRecette.numTitre,
        r.titreRecette.tiers?.raisonSocialeOuNom ?? "", fcfa(r.montantReduction), r.motif]),
      pied: ["Total des réductions", "", "", fcfa(total(reductions.map(r => r.montantReduction))), ""],
    }],
    signatures: SIGNATURES,
  };
}

// ----- Paiements (jour 13) -----
export function documentPaiement(p: Paiement, totalPayeSurLeMandat: number): DocumentImprimable {
  const m = p.mandat;
  return {
    titre: "Fiche de paiement n° " + p.id,
    champs: [
      { libelle: "Date du paiement", valeur: dateFr(p.datePaiement) },
      { libelle: "Mandat", valeur: "n° " + m.id },
      { libelle: "Bénéficiaire", valeur: m.tiers?.raisonSocialeOuNom ?? "" },
      { libelle: "Compte bancaire", valeur: m.tiers?.compteBancaire ?? "" },
      { libelle: "Ligne budgétaire", valeur: m.ligneBudgetaire?.codeComplet ?? "" },
      { libelle: "Mode de paiement", valeur: LIBELLE_MODE_PAIEMENT[p.modePaiement] },
      { libelle: "Référence", valeur: p.reference ?? "" },
      { libelle: "Montant payé", valeur: fcfa(p.montant) },
      { libelle: "Total payé sur le mandat", valeur: fcfa(totalPayeSurLeMandat) },
      { libelle: "Reste à payer", valeur: fcfa(Number(m.montant) - totalPayeSurLeMandat) },
      { libelle: "Enregistré par", valeur: p.operateur?.nom ?? "" },
    ],
    signatures: SIGNATURES,
  };
}
