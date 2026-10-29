import { Injectable, signal } from "@angular/core";

export interface OptionsConfirmation {
  titre: string;
  message: string;
  libelleConfirmer?: string;
  risque?: boolean;            // action sensible : bouton rouge, focus sur Annuler
  motifObligatoire?: boolean;  // demande aussi un motif écrit (rejet, annulation)
  libelleMotif?: string;
}
export interface ReponseConfirmation { confirme: boolean; motif: string; }
interface Demande extends OptionsConfirmation { resoudre: (r: ReponseConfirmation) => void; }

@Injectable({ providedIn: "root" })
export class ConfirmationService {
  readonly demande = signal<Demande | null>(null);

  demander(options: OptionsConfirmation): Promise<ReponseConfirmation> {
    this.repondre(false);   // ferme une éventuelle demande restée ouverte
    return new Promise(resoudre => this.demande.set({ ...options, resoudre }));
  }

  repondre(confirme: boolean, motif = "") {
    const d = this.demande();
    if (!d) return;
    this.demande.set(null);
    d.resoudre({ confirme, motif: motif.trim() });
  }
}
