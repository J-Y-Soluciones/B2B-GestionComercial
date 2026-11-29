import { Component, input, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { ProductPromoItem } from '../../../core/models/promotion.model';

@Component({
  selector: 'app-promotions-simulator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
      <div
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-3"
      >
        <div>
          <h2 class="text-xs font-bold text-slate-900 uppercase tracking-wider">
            🧮 Simulador de Descuento por Cantidad
          </h2>
          <p class="text-[11px] text-slate-500">
            Verifica el precio resultante según cantidad antes de aplicarlo en mostrador
          </p>
        </div>
        @if (selectedProduct(); as prod) {
          <button
            type="button"
            (click)="clearSelection()"
            class="text-[11px] font-semibold text-slate-500 hover:text-rose-600 self-start sm:self-auto cursor-pointer"
          >
            ✕ Limpiar selección
          </button>
        }
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- Buscador Estilizado -->
        <div class="lg:col-span-5 space-y-1 relative">
          <label class="text-[10px] font-mono font-bold text-slate-500 uppercase block"
            >Repuesto a Simular</label
          >
          <div class="relative">
            <input
              type="text"
              [ngModel]="searchInput()"
              (ngModelChange)="onSearchInput($event)"
              (focus)="isDropdownOpen.set(true)"
              placeholder="Escribe SKU o nombre del repuesto..."
              class="w-full text-xs border border-slate-300 rounded-xl pl-8 pr-3 py-2.5 bg-white outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 font-medium"
            />
            <span class="absolute left-2.5 top-2.5 text-slate-400 text-xs">🔍</span>
          </div>

          @if (isDropdownOpen() && filteredOptions().length > 0) {
            <div
              class="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100"
            >
              @for (p of filteredOptions(); track p.id) {
                <button
                  type="button"
                  (click)="selectProduct(p)"
                  class="w-full px-3 py-2.5 text-left hover:bg-emerald-50/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div class="min-w-0">
                    <span class="font-mono text-[11px] font-black text-slate-900 block">{{
                      p.internalCode
                    }}</span>
                    <span class="text-xs text-slate-700 truncate block">{{ p.name }}</span>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0"
                    [ngClass]="
                      p.quantityTiers.length > 0
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    "
                  >
                    {{ p.quantityTiers.length }} tramos
                  </span>
                </button>
              }
            </div>
          }
        </div>

        <!-- Cantidad -->
        <div class="lg:col-span-3 space-y-1">
          <label class="text-[10px] font-mono font-bold text-slate-500 uppercase block"
            >Cantidad de Unidades</label
          >
          <input
            type="number"
            min="1"
            [ngModel]="quantity()"
            (ngModelChange)="quantity.set(+$event || 1)"
            class="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
          />
        </div>

        <!-- Resultado -->
        <div class="lg:col-span-4 space-y-1">
          <label class="text-[10px] font-mono font-bold text-slate-500 uppercase block"
            >Resultado Simulado</label
          >
          @if (result(); as sim) {
            <div
              class="p-2.5 px-3.5 rounded-xl border flex items-center justify-between gap-2"
              [ngClass]="
                sim.applied
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              "
            >
              <div class="min-w-0">
                <span class="text-[10px] font-mono font-bold uppercase block truncate">
                  {{
                    sim.applied ? '✓ Escala (' + sim.rangeLabel + ')' : 'Precio Base Normal (T1)'
                  }}
                </span>
                <span class="text-xs font-semibold block">
                  S/ {{ sim.unitPrice | number: '1.2-2' }} c/u
                  @if (sim.applied) {
                    <span class="text-emerald-700 font-mono text-[10px] ml-1"
                      >(-S/ {{ sim.discount | number: '1.2-2' }})</span
                    >
                  }
                </span>
              </div>
              <div class="text-right shrink-0">
                <span class="text-[9px] font-mono text-slate-500 block"
                  >TOTAL ({{ quantity() }}u)</span
                >
                <span class="font-mono font-black text-sm"
                  >S/ {{ sim.total | number: '1.2-2' }}</span
                >
              </div>
            </div>
          } @else {
            <div
              class="p-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-400 text-center"
            >
              Selecciona un repuesto para simular
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PromotionsSimulatorComponent {
  products = input.required<ProductPromoItem[]>();

  selectedProductId = signal<string>('');
  searchInput = signal<string>('');
  isDropdownOpen = signal<boolean>(false);
  quantity = signal<number>(10);

  selectedProduct = computed(
    () => this.products().find((p) => p.id === this.selectedProductId()) ?? null,
  );

  filteredOptions = computed(() => {
    const q = this.searchInput().toLowerCase().trim();
    const list = this.products();
    if (!q) return list.slice(0, 8);
    return list
      .filter(
        (p) =>
          p.internalCode.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q),
      )
      .slice(0, 8);
  });

  result = computed(() => {
    const prod = this.selectedProduct();
    if (!prod) return null;

    const qty = this.quantity();
    const t1 = prod.priceTiers.find((t) => t.tier === 1);
    const basePrice = t1 ? Number(t1.price) : 0;

    const matched = prod.quantityTiers
      .filter(
        (t) =>
          t.isActive && qty >= t.minQuantity && (t.maxQuantity === null || qty <= t.maxQuantity),
      )
      .sort((a, b) => b.minQuantity - a.minQuantity)[0];

    if (!matched || Number(matched.tierPrice) >= basePrice) {
      return {
        applied: false,
        unitPrice: basePrice,
        discount: 0,
        total: Number((basePrice * qty).toFixed(2)),
        rangeLabel: '',
      };
    }

    const promoPrice = Number(matched.tierPrice);
    return {
      applied: true,
      unitPrice: promoPrice,
      discount: Number((basePrice - promoPrice).toFixed(2)),
      total: Number((promoPrice * qty).toFixed(2)),
      rangeLabel: `${matched.minQuantity}${matched.maxQuantity ? '–' + matched.maxQuantity : '+'} un.`,
    };
  });

  onSearchInput(value: string): void {
    this.searchInput.set(value);
    this.isDropdownOpen.set(true);
    if (!value.trim()) {
      this.selectedProductId.set('');
    }
  }

  selectProduct(prod: ProductPromoItem): void {
    this.selectedProductId.set(prod.id);
    this.searchInput.set(`${prod.internalCode} - ${prod.name}`);
    this.isDropdownOpen.set(false);
  }

  clearSelection(): void {
    this.selectedProductId.set('');
    this.searchInput.set('');
    this.isDropdownOpen.set(false);
  }
}
