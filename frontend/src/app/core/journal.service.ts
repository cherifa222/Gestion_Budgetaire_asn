import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { JournalOperation } from "./modeles";

@Injectable({ providedIn: "root" })
export class JournalService {
  private http = inject(HttpClient);

  lister() { return this.http.get<JournalOperation[]>("/api/journal"); }
}
