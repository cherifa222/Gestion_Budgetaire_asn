import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Liquidation } from "./modeles";

@Injectable({ providedIn: "root" })
export class LiquidationService {
  private http = inject(HttpClient);
  private readonly base = "/api/liquidations";

  lister() {
    return this.http.get<Liquidation[]>(this.base);
  }

  liquider(engagementId: number, montantLiquide: number) {
    return this.http.post<Liquidation>(this.base, { engagementId, montantLiquide });
  }
}
