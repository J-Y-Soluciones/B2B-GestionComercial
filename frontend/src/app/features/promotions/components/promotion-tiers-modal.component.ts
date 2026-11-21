import { Component, input, output, signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { ProductPromoItem, QuantityTierRow } from '../../../core/models/promotion.model';

@Component({
  selector: 'app-promotion-tiers-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        class="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-100 space-y-4 my-auto"
      >
        <div class="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <span class="font-mono text-[10px] font-bold text-emerald-700 uppercase">{{
              product().internalCode
            }}</span>
            <h3 class="text-sm font-extrabold text-slate-900">{{ product().name }}</h3>
            <p class="text-[11px] text-slate-500 font-mono">
              Precio T1 Base: S/ {{ getTier1Price() | number: '1.2-2' }}
            </p>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="text-slate-400 hover:text-slate-600 text-lg font-bold leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div class="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          @for (row of draftTiers(); track $index) {
            <div
              class="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs"
            >
              <div class="col-span-3">
                <label class="text-[9px] font-mono text-slate-400 block">Mín. Un.</label>
                <input
                  type="number"
                  min="2"
                  [(ngModel)]="row.minQuantity"
                  class="w-full py-1 px-2 border border-slate-300 rounded-lg bg-white font-mono font-bold text-xs"
                />
              </div>
              <div class="col-span-3">
                <label class="text-[9px] font-mono text-slate-400 block">Máx. (Vacío=∞)</label>
                <input
                  type="number"
                  min="2"
                  [(ngModel)]="row.maxQuantity"
                  placeholder="∞"
                  class="w-full py-1 px-2 border border-slate-300 rounded-lg bg-white font-mono text-xs"
                />
              </div>
              <div class="col-span-4">
                <label class="text-[9px] font-mono text-slate-400 block">Precio Unit. (S/)</label>
                <input
                  type="number"
                  step="0.10"
                  min="0.10"
                  [(ngModel)]="row.tierPrice"
                  class="w-full py-1 px-2 border border-slate-300 rounded-lg bg-white font-mono font-bold text-emerald-800 text-xs"
                />
              </div>
              <div class="col-span-2 flex flex-col items-end justify-between h-full pt-3">
                <button
                  type="button"
                  (click)="removeTier($index)"
                  class="text-rose-600 hover:text-rose-800 font-bold text-xs px-2 py-1 rounded hover:bg-rose-50 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          } @empty {
            <div
              class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl"
            >
              No hay tramos definidos. Haz clic en "+ Agregar Escala" para crear uno.
            </div>
          }
        </div>

        <button
          type="button"
          (click)="addTier()"
          class="w-full py-2 border border-dashed border-emerald-400 text-emerald-800 hover:bg-emerald-50 rounded-xl text-xs font-bold transition-colors cursor-pointer"
        >
          + Agregar Escala por Cantidad
        </button>

        <div class="flex gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            (click)="close.emit()"
            class="flex-1 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            (click)="onSave()"
            [disabled]="isSaving()"
            class="flex-1 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 rounded-xl cursor-pointer"
          >
            {{ isSaving() ? 'Guardando...' : 'Guardar Escalas' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class PromotionTiersModalComponent {
  product = input.required<ProductPromoItem>();
  isSaving = input<boolean>(false);

  close = output<void>();
  save = output<{ productId: string; tiers: QuantityTierRow[] }>();

  draftTiers = signal<QuantityTierRow[]>([]);

  constructor() {
    effect(() => {
      const prod = this.product();
      this.draftTiers.set(
        prod.quantityTiers.map((t) => ({
          minQuantity: Number(t.minQuantity),
          maxQuantity: t.maxQuantity !== null ? Number(t.maxQuantity) : null,
          tierPrice: Number(t.tierPrice),
          isActive: t.isActive,
        })),
      );
    });
  }

  getTier1Price(): number {
    const t1 = this.product().priceTiers.find((t) => t.tier === 1);
    return t1 ? Number(t1.price) : 0;
  }

  addTier(): void {
    const base = this.getTier1Price() || 10;
    const current = this.draftTiers();
    const lastMax =
      current.length > 0
        ? current[current.length - 1].maxQuantity || current[current.length - 1].minQuantity
        : 4;

    this.draftTiers.set([
      ...current,
      {
        minQuantity: lastMax + 1,
        maxQuantity: lastMax + 10,
        tierPrice: Math.max(1, Number((base - 1).toFixed(2))),
        isActive: true,
      },
    ]);
  }

  removeTier(index: number): void {
    this.draftTiers.update((list) => list.filter((_, idx) => idx !== index));
  }

  onSave(): void {
    this.save.emit({
      productId: this.product().id,
      tiers: this.draftTiers().map((t) => ({
        minQuantity: Number(t.minQuantity),
        maxQuantity: t.maxQuantity ? Number(t.maxQuantity) : null,
        tierPrice: Number(t.tierPrice),
        isActive: t.isActive ?? true,
      })),
    });
  }
}
