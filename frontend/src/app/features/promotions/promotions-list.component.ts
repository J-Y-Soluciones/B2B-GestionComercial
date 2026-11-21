import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PromotionsApiService } from '../../core/api/promotions-api.service';
import { ToastService } from '../../core/services/toast.service';
import { PromotionsHeaderComponent } from './components/promotions-header.component';
import { PromotionsSimulatorComponent } from './components/promotions-simulator.component';
import { PromotionsTableComponent } from './components/promotions-table.component';
import { PromotionTiersModalComponent } from './components/promotion-tiers-modal.component';
import type { ProductPromoItem, QuantityTierRow } from '../../core/models/promotion.model';

@Component({
  selector: 'app-promotions-list',
  standalone: true,
  imports: [
    CommonModule,
    PromotionsHeaderComponent,
    PromotionsSimulatorComponent,
    PromotionsTableComponent,
    PromotionTiersModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-5 font-sans w-full pb-12">
      <app-promotions-header
        [pilotActive]="pilotActive()"
        [activeRulesCount]="activeRulesCount()"
        [isToggling]="isTogglingGlobal()"
        (toggleGlobal)="toggleGlobalSwitch()"
      />

      <app-promotions-simulator [products]="products()" />

      <app-promotions-table
        [products]="products()"
        [isLoading]="isLoading()"
        (toggleProduct)="toggleProductSwitch($event)"
        (configureProduct)="editingProduct.set($event)"
      />

      @if (editingProduct(); as prod) {
        <app-promotion-tiers-modal
          [product]="prod"
          [isSaving]="isSavingTiers()"
          (close)="editingProduct.set(null)"
          (save)="saveProductTiers($event)"
        />
      }
    </div>
  `,
})
export class PromotionsListComponent implements OnInit {
  private readonly promotionsApi = inject(PromotionsApiService);
  private readonly toast = inject(ToastService);

  products = signal<ProductPromoItem[]>([]);
  isLoading = signal<boolean>(true);
  isTogglingGlobal = signal<boolean>(false);
  isSavingTiers = signal<boolean>(false);
  editingProduct = signal<ProductPromoItem | null>(null);

  activeRulesCount = computed(() =>
    this.products().reduce((acc, p) => acc + p.quantityTiers.filter((t) => t.isActive).length, 0),
  );

  pilotActive = computed(() => this.activeRulesCount() > 0);

  ngOnInit(): void {
    this.loadPromotions();
  }

  loadPromotions(): void {
    this.isLoading.set(true);
    this.promotionsApi.getAll().subscribe({
      next: (res) => {
        this.products.set(res.products ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.toast.show('Error al cargar descuentos por volumen.', 'error');
      },
    });
  }

  toggleGlobalSwitch(): void {
    const nextState = !this.pilotActive();
    this.isTogglingGlobal.set(true);
    this.promotionsApi.toggleGlobalSwitch(nextState).subscribe({
      next: () => {
        this.isTogglingGlobal.set(false);
        this.toast.show(
          nextState
            ? 'Motor de descuentos por volumen ACTIVADO.'
            : 'Motor de descuentos por volumen APAGADO.',
          'info',
        );
        this.loadPromotions();
      },
      error: () => {
        this.isTogglingGlobal.set(false);
        this.toast.show('No se pudo cambiar el estado global.', 'error');
      },
    });
  }

  toggleProductSwitch(ev: { product: ProductPromoItem; nextState: boolean }): void {
    this.promotionsApi.toggleProductSwitch(ev.product.id, ev.nextState).subscribe({
      next: () => {
        this.toast.show(
          `${ev.product.internalCode}: Escalas ${ev.nextState ? 'activadas' : 'apagadas'}.`,
          'success',
        );
        this.loadPromotions();
      },
      error: (err: { error?: { message?: string } }) => {
        this.toast.show(err.error?.message || 'Error al actualizar switch.', 'error');
      },
    });
  }

  saveProductTiers(payload: { productId: string; tiers: QuantityTierRow[] }): void {
    this.isSavingTiers.set(true);
    this.promotionsApi.upsertTiers(payload).subscribe({
      next: () => {
        this.isSavingTiers.set(false);
        this.editingProduct.set(null);
        this.toast.show('Escalas por volumen guardadas correctamente.', 'success');
        this.loadPromotions();
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSavingTiers.set(false);
        this.toast.show(err.error?.message || 'Error al guardar las escalas.', 'error');
      },
    });
  }
}
