import { Component, input, output, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { ProductPromoItem } from '../../../core/models/promotion.model';

@Component({
  selector: 'app-promotions-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <!-- Barra superior de tabla -->
      <div
        class="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50"
      >
        <div>
          <h3 class="text-xs font-bold text-slate-900">Catálogo de Reglas por Repuesto</h3>
          <p class="text-[11px] text-slate-500">
            Define tramos por volumen y activa o apaga cada producto individualmente
          </p>
        </div>
        <div class="relative w-full sm:w-72">
          <input
            type="text"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
            placeholder="Buscar SKU, nombre o marca..."
            class="w-full text-xs pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
          />
          <span class="absolute left-2.5 top-2.5 text-slate-400 text-xs">🔍</span>
        </div>
      </div>

      @if (isLoading()) {
        <div class="p-10 text-center text-xs text-slate-400 font-mono animate-pulse">
          Cargando políticas de precios...
        </div>
      } @else {
        <!-- MÓVIL (< md): Cards compactas -->
        <div class="block md:hidden divide-y divide-slate-100">
          @for (p of filteredProducts(); track p.id) {
            @let pActive = isProductPromoActive(p);
            @let baseT1 = getTier1Price(p);

            <div class="p-4 space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-mono text-xs font-black text-slate-900">{{
                      p.internalCode
                    }}</span>
                    <span
                      class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600"
                      >{{ p.category }}</span
                    >
                  </div>
                  <p class="text-xs font-bold text-slate-800 truncate mt-0.5">{{ p.name }}</p>
                </div>
                <span class="font-mono text-xs font-bold text-emerald-800 shrink-0"
                  >S/ {{ baseT1 | number: '1.2-2' }}</span
                >
              </div>

              <div class="flex items-center gap-1.5 flex-wrap">
                @for (t of p.quantityTiers; track $index) {
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-mono border"
                    [ngClass]="
                      t.isActive
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-200 font-bold'
                        : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                    "
                  >
                    {{ t.minQuantity }}{{ t.maxQuantity ? '–' + t.maxQuantity : '+' }}u &rarr; S/
                    {{ t.tierPrice | number: '1.2-2' }}
                  </span>
                } @empty {
                  <span class="text-[11px] text-slate-400 italic">Sin escalas configuradas</span>
                }
              </div>

              <div class="flex items-center justify-between pt-1">
                @if (p.quantityTiers.length > 0) {
                  <button
                    type="button"
                    (click)="toggleProduct.emit({ product: p, nextState: !pActive })"
                    [class]="pActive ? 'bg-emerald-700' : 'bg-slate-300'"
                    class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200"
                  >
                    <span
                      [class.translate-x-4]="pActive"
                      class="translate-x-0 inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200"
                    ></span>
                  </button>
                } @else {
                  <span></span>
                }
                <button
                  type="button"
                  (click)="configureProduct.emit(p)"
                  class="px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                >
                  ⚙ Configurar Tramos
                </button>
              </div>
            </div>
          } @empty {
            <div class="p-8 text-center text-xs text-slate-400">No se encontraron repuestos.</div>
          }
        </div>

        <!-- DESKTOP (>= md): Tabla estructurada -->
        <div class="hidden md:block overflow-x-auto w-full">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                class="bg-slate-50/80 text-slate-500 font-mono font-bold uppercase text-[9px] border-b border-slate-200 tracking-wider"
              >
                <th class="px-5 py-3">SKU / Repuesto</th>
                <th class="px-4 py-3">Categoría</th>
                <th class="px-4 py-3 text-right">Precio T1</th>
                <th class="px-4 py-3">Escalas por Cantidad</th>
                <th class="px-4 py-3 text-center">Piloto</th>
                <th class="px-5 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (p of filteredProducts(); track p.id) {
                @let pActive = isProductPromoActive(p);
                @let baseT1 = getTier1Price(p);

                <tr class="hover:bg-slate-50/70 transition-colors">
                  <td class="px-5 py-3.5">
                    <span class="font-mono text-xs font-black text-slate-900 block">{{
                      p.internalCode
                    }}</span>
                    <span class="text-slate-800 font-medium block">{{ p.name }}</span>
                    <span class="text-[11px] text-slate-400 block">{{ p.brand }}</span>
                  </td>

                  <td class="px-4 py-3.5">
                    <span
                      class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200"
                    >
                      {{ p.category }}
                    </span>
                  </td>

                  <td class="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                    S/ {{ baseT1 | number: '1.2-2' }}
                  </td>

                  <td class="px-4 py-3.5">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      @for (t of p.quantityTiers; track $index) {
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border"
                          [ngClass]="
                            t.isActive
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-200 font-bold'
                              : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          "
                        >
                          {{ t.minQuantity }}{{ t.maxQuantity ? '–' + t.maxQuantity : '+' }} un
                          &rarr; S/ {{ t.tierPrice | number: '1.2-2' }}
                        </span>
                      } @empty {
                        <span class="text-[11px] text-slate-400 italic"
                          >Sin escalas configuradas</span
                        >
                      }
                    </div>
                  </td>

                  <td class="px-4 py-3.5 text-center">
                    @if (p.quantityTiers.length > 0) {
                      <button
                        type="button"
                        (click)="toggleProduct.emit({ product: p, nextState: !pActive })"
                        [class]="pActive ? 'bg-emerald-700' : 'bg-slate-300'"
                        [title]="pActive ? 'Apagar descuento' : 'Encender descuento'"
                        class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200"
                      >
                        <span
                          [class.translate-x-4]="pActive"
                          class="translate-x-0 inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200"
                        ></span>
                      </button>
                    } @else {
                      <span class="text-[10px] font-mono text-slate-300">—</span>
                    }
                  </td>

                  <td class="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      (click)="configureProduct.emit(p)"
                      class="px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                    >
                      ⚙ Configurar Tramos
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-5 py-10 text-center text-xs text-slate-400">
                    No se encontraron repuestos con ese criterio de búsqueda.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class PromotionsTableComponent {
  products = input.required<ProductPromoItem[]>();
  isLoading = input<boolean>(false);

  toggleProduct = output<{ product: ProductPromoItem; nextState: boolean }>();
  configureProduct = output<ProductPromoItem>();

  searchTerm = signal<string>('');

  filteredProducts = computed(() => {
    const q = this.searchTerm().toLowerCase().trim();
    if (!q) return this.products();
    return this.products().filter(
      (p) =>
        p.internalCode.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q),
    );
  });

  getTier1Price(prod: ProductPromoItem): number {
    const t1 = prod.priceTiers.find((t) => t.tier === 1);
    return t1 ? Number(t1.price) : 0;
  }

  isProductPromoActive(prod: ProductPromoItem): boolean {
    return prod.quantityTiers.some((t) => t.isActive);
  }
}
