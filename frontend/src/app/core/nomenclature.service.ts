import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, map } from "rxjs";
import { Article, Chapitre, Paragraphe, Titre } from "./modeles";

export interface CodeLibelle { code: string; libelle: string; }

@Injectable({ providedIn: "root" })
export class NomenclatureService {
  private http = inject(HttpClient);
  private readonly base = "/api/titres";

  // Renvoie l'arbre complet : titres, chapitres, articles, paragraphes
  arbre(): Observable<Titre[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(titres => titres.map(t => ({
        ...t,
        chapitres: (t.chapitres ?? []).map((c: any) => ({
          ...c,
          articles: (c.articles ?? []).map((a: any) => ({ ...a, paragraphes: a.paragraphes ?? [] })),
        })),
      })))
    );
  }

  creerTitre(d: CodeLibelle) {
    return this.http.post<Titre>(this.base, d);
  }
  creerChapitre(titreId: number, d: CodeLibelle) {
    return this.http.post<Chapitre>(this.base + "/" + titreId + "/chapitres", d);
  }
  creerArticle(chapitreId: number, d: CodeLibelle) {
    return this.http.post<Article>(this.base + "/chapitres/" + chapitreId + "/articles", d);
  }
  creerParagraphe(articleId: number, d: CodeLibelle) {
    return this.http.post<Paragraphe>(this.base + "/articles/" + articleId + "/paragraphes", d);
  }
}
