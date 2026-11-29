import {
  Component,
  input,
  output,
  signal,
  computed,
  effect,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type {
  Sale,
  ReturnCondition,
  CreateSaleReturnPayload,
} from '../../../core/models/sale.model';

interface ReturnableLine {
  productId: string;
  supplierId: string;
  sku: string;
  productName: string;
  supplierName: string;
  maxQuantity: number;
  unitPrice: number;
  selected: boolean;
  returnQty: number;
}

@Component({
  selector: 'app-sale-return-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (sale(); as s) {
      <div
        class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      >
        <div
          class="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden my-auto"
        >
          <!-- Header -->
          <div
            class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0"
          >
            <div>
              <span
                class="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block"
              >
                POST-VENTA &bull; DEVOLUCIÓN / GARANTÍA
              </span>
              <h3 class="text-sm sm:text-base font-extrabold text-slate-900">
                Gestionar Retorno — {{ s.code }} ({{ s.invoice?.fullCode || 'NV01' }})
              </h3>
            </div>
            <button
              type="button"
              (click)="close.emit()"
              class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer leading-none"
            >
              &times;
            </button>
          </div>

          <!-- Body -->
          <div class="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
            @if (errorMessage() || serverError()) {
              <div
                class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-medium"
              >
                ⚠️ {{ errorMessage() || serverError() }}
              </div>
            }

            <!-- Selector de Condición -->
            <div class="space-y-1.5">
              <label class="text-[10px] font-mono font-bold uppercase text-slate-500 block">
                1. Tipo de Operación / Destino en Almacén
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  (click)="condition.set('GOOD_CONDITION')"
                  class="p-3 rounded-xl border text-left transition-all cursor-pointer"
                  [ngClass]="
                    condition() === 'GOOD_CONDITION'
                      ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-600'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  "
                >
                  <div class="font-bold text-slate-900 flex items-center gap-1.5">
                    <span>📦 Devolución Estándar</span>
                  </div>
                  <p class="text-[11px] text-slate-600 mt-1">
                    Repuesto en buen estado: reingresa al <strong>stock vendible</strong> y genera
                    vale a favor.
                  </p>
                </button>

                <button
                  type="button"
                  (click)="condition.set('DEFECTIVE')"
                  class="p-3 rounded-xl border text-left transition-all cursor-pointer"
                  [ngClass]="
                    condition() === 'DEFECTIVE'
                      ? 'bg-amber-50 border-amber-600 ring-1 ring-amber-600'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  "
                >
                  <div class="font-bold text-amber-950 flex items-center gap-1.5">
                    <span>🛠️ Garantía por Falla de Fábrica</span>
                  </div>
                  <p class="text-[11px] text-amber-900 mt-1">
                    Repuesto defectuoso: se envía a <strong>stock de garantía</strong> (no
                    vendible).
                  </p>
                </button>
              </div>
            </div>

            <!-- Selección de Ítems -->
            <div class="space-y-2">
              <label class="text-[10px] font-mono font-bold uppercase text-slate-500 block">
                2. Selecciona los repuestos y cantidades a procesar
              </label>
              <div
                class="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden"
              >
                @for (line of lines(); track line.productId + line.supplierId; let idx = $index) {
                  <div
                    class="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    [class.bg-emerald-50/40]="line.selected"
                  >
                    <label class="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        [checked]="line.selected"
                        (change)="toggleLine(idx)"
                        class="mt-0.5 rounded border-slate-300 text-emerald-800 focus:ring-emerald-600"
                      />
                      <div class="min-w-0">
                        <span class="font-bold text-slate-900 block truncate">{{
                          line.productName
                        }}</span>
                        <span class="text-[10px] font-mono text-slate-500">
                          SKU: {{ line.sku }} &bull; Vendido: {{ line.maxQuantity }} u. &times; S/
                          {{ line.unitPrice | number: '1.2-2' }}
                        </span>
                      </div>
                    </label>

                    @if (line.selected) {
                      <div class="flex items-center gap-2 self-end sm:self-auto shrink-0">
                        <span class="text-[10px] font-mono text-slate-500">Cant:</span>
                        <input
                          type="number"
                          [value]="line.returnQty"
                          min="1"
                          [max]="line.maxQuantity"
                          (change)="updateLineQty(idx, $event)"
                          class="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded-lg py-1 text-xs"
                        />
                        <span class="font-mono font-bold text-slate-900 w-20 text-right">
                          S/ {{ line.returnQty * line.unitPrice | number: '1.2-2' }}
                        </span>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- Motivo y Opción de Vale -->
            <div class="space-y-2.5">
              <div>
                <label class="text-[10px] font-mono font-bold uppercase text-slate-500 block mb-1">
                  3. Motivo / Diagnóstico Técnico *
                </label>
                <textarea
                  [(ngModel)]="reason"
                  rows="2"
                  [placeholder]="
                    condition() === 'DEFECTIVE'
                      ? 'Ej: Fuga en sello hidráulico al instalar, aplica garantía de proveedor...'
                      : 'Ej: Cliente compró medida incorrecta, empaque sellado...'
                  "
                  class="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:bg-white focus:border-emerald-700"
                ></textarea>
              </div>

              <label
                class="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  [(ngModel)]="generateVoucher"
                  class="rounded border-slate-300 text-emerald-800 focus:ring-emerald-600"
                />
                <div>
                  <span class="font-bold text-slate-900 block"
                    >Emitir Vale / Nota de Crédito Interna (Saldo a Favor)</span
                  >
                  <span class="text-[10px] text-slate-500">
                    Genera un código canjeable por
                    <strong>S/ {{ totalRefund() | number: '1.2-2' }}</strong> válido por 90 días.
                  </span>
                </div>
              </label>
            </div>
          </div>

          <!-- Footer -->
          <div
            class="p-4 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0"
          >
            <div>
              <span class="text-[10px] font-mono text-slate-400 uppercase block"
                >Total Acreditado</span
              >
              <span class="font-mono text-lg font-black text-emerald-800">
                S/ {{ totalRefund() | number: '1.2-2' }}
              </span>
            </div>

            <div class="flex items-center gap-2 justify-end">
              <button
                type="button"
                (click)="close.emit()"
                class="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="submitReturn()"
                [disabled]="isSubmitting() || totalRefund() <= 0"
                class="px-4 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-300 rounded-xl shadow-xs cursor-pointer"
              >
                {{ isSubmitting() ? 'Procesando...' : 'Confirmar Operación' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class SaleReturnModalComponent {
  sale = input<Sale | null>(null);
  isSubmitting = input<boolean>(false);
  serverError = input<string | null>(null);

  close = output<void>();
  confirm = output<{ saleId: string; payload: CreateSaleReturnPayload }>();

  condition = signal<ReturnCondition>('GOOD_CONDITION');
  lines = signal<ReturnableLine[]>([]);
  reason = '';
  generateVoucher = true;
  errorMessage = signal<string | null>(null);

  totalRefund = computed(() => {
    const sum = this.lines()
      .filter((l) => l.selected)
      .reduce((acc, l) => acc + l.returnQty * l.unitPrice, 0);
    return Number(sum.toFixed(2));
  });

  constructor() {
    effect(() => {
      const s = this.sale();
      if (!s) {
        this.lines.set([]);
        return;
      }

      this.condition.set('GOOD_CONDITION');
      this.reason = '';
      this.generateVoucher = true;
      this.errorMessage.set(null);

      this.lines.set(
        (s.details || []).map((d, index) => ({
          productId: d.productId,
          supplierId: d.supplierId,
          sku: d.product?.internalCode || 'SKU',
          productName: d.product?.name || 'Repuesto',
          supplierName: d.supplier?.name || 'Proveedor',
          maxQuantity: d.quantity,
          unitPrice: Number(d.unitPrice),
          selected: index === 0,
          returnQty: 1,
        })),
      );
    });
  }

  toggleLine(index: number): void {
    this.lines.update((prev) =>
      prev.map((line, i) => (i === index ? { ...line, selected: !line.selected } : line)),
    );
  }

  updateLineQty(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const line = this.lines()[index];
    if (!line) return;

    let qty = parseInt(input.value, 10);
    if (isNaN(qty) || qty < 1) qty = 1;
    if (qty > line.maxQuantity) qty = line.maxQuantity;
    input.value = String(qty);

    this.lines.update((prev) => prev.map((l, i) => (i === index ? { ...l, returnQty: qty } : l)));
  }

  submitReturn(): void {
    this.errorMessage.set(null);
    const s = this.sale();
    if (!s) return;

    const selectedItems = this.lines().filter((l) => l.selected && l.returnQty > 0);
    if (selectedItems.length === 0) {
      this.errorMessage.set('Selecciona al menos un repuesto para procesar.');
      return;
    }

    if (!this.reason.trim()) {
      this.errorMessage.set('El motivo o diagnóstico técnico es obligatorio.');
      return;
    }

    this.confirm.emit({
      saleId: s.id,
      payload: {
        condition: this.condition(),
        reason: this.reason.trim(),
        generateVoucher: this.generateVoucher,
        items: selectedItems.map((i) => ({
          productId: i.productId,
          supplierId: i.supplierId,
          quantity: i.returnQty,
        })),
      },
    });
  }
}
