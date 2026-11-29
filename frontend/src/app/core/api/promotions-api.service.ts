import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import type {
  PromotionsOverviewResponse,
  UpsertTiersPayload,
  ProductPromoItem,
} from '../models/promotion.model';

@Injectable({
  providedIn: 'root',
})
export class PromotionsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/promotions`;

  getAll(): Observable<PromotionsOverviewResponse> {
    return this.http.get<PromotionsOverviewResponse>(this.baseUrl);
  }

  upsertTiers(payload: UpsertTiersPayload): Observable<ProductPromoItem> {
    return this.http.post<ProductPromoItem>(`${this.baseUrl}/tiers`, payload);
  }

  toggleGlobalSwitch(
    isActive: boolean,
  ): Observable<{ pilotActive: boolean; updatedRules: number }> {
    return this.http.patch<{ pilotActive: boolean; updatedRules: number }>(
      `${this.baseUrl}/global-switch`,
      { isActive },
    );
  }

  toggleProductSwitch(
    productId: string,
    isActive: boolean,
  ): Observable<{ productId: string; isActive: boolean; updated: number }> {
    return this.http.patch<{ productId: string; isActive: boolean; updated: number }>(
      `${this.baseUrl}/product/${productId}/switch`,
      { isActive },
    );
  }
}
