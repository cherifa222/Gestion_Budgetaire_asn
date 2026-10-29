import { Injectable, signal } from "@angular/core";

export type TypeMessage = "succes" | "erreur" | "info";
export interface Message { id: number; type: TypeMessage; texte: string; }

@Injectable({ providedIn: "root" })
export class NotificationService {
  private compteur = 0;
  readonly messages = signal<Message[]>([]);

  succes(texte: string) { this.ajouter("succes", texte, 5000); }
  info(texte: string) { this.ajouter("info", texte, 5000); }
  erreur(texte: string) { this.ajouter("erreur", texte, 9000); }

  fermer(id: number) {
    this.messages.update(liste => liste.filter(m => m.id !== id));
  }

  private ajouter(type: TypeMessage, texte: string, dureeMs: number) {
    // On n'empile pas deux fois exactement le même message
    if (this.messages().some(m => m.type === type && m.texte === texte)) return;
    const id = ++this.compteur;
    this.messages.update(liste => [...liste, { id, type, texte }]);
    setTimeout(() => this.fermer(id), dureeMs);
  }
}
