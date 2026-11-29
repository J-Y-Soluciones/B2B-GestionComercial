import { Component, input, output, signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { WorkshopProspect, ConvertProspectPayload } from '../../../core/models/prospect.model';

@Component({
  selector: 'app-prospect-convert-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        class="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg flex flex-col overflow-hidden my-auto"
      >
        <div
          class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/60"
        >
          <div>
            <h3 class="text-sm font-bold text-emerald-950">
              ⚡ Formalizar Prospecto a Cliente Fiscal
            </h3>
            <p class="text-[11px] text-emerald-800">
              Completa su DNI o RUC para habilitar emisión de Boletas/Facturas
            </p>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="text-slate-400 hover:text-slate-600 text-base font-bold cursor-pointer leading-none"
          >
            &times;
          </button>
        </div>

        <form (ngSubmit)="onSubmit()" class="p-4 sm:p-5 space-y-3.5 text-xs">
          @if (errorMessage() || serverError()) {
            <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-medium">
              ⚠️ {{ errorMessage() || serverError() }}
            </div>
          }

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                >Tipo Fiscal</label
              >
              <select
                [(ngModel)]="type"
                name="type"
                class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700"
              >
                <option value="NATURAL">DNI (8 dígitos) - Boleta</option>
                <option value="BUSINESS">RUC (11 dígitos) - Factura</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1">
                N° Documento ({{ type === 'BUSINESS' ? '11 dígitos' : '8 dígitos' }}) *
              </label>
              <input
                type="text"
                [(ngModel)]="documentNumber"
                name="documentNumber"
                [maxLength]="type === 'BUSINESS' ? 11 : 8"
                placeholder="Ej. 20601234567"
                required
                class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
              >Razón Social / Nombre Completo *</label
            >
            <input
              type="text"
              [(ngModel)]="name"
              name="name"
              required
              class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                >Correo Electrónico</label
              >
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="taller@correo.pe"
                class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700"
              />
            </div>
            <div>
              <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                >Dirección Fiscal</label
              >
              <input
                type="text"
                [(ngModel)]="address"
                name="address"
                class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700"
              />
            </div>
          </div>

          <div class="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              (click)="close.emit()"
              class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="isConverting()"
              class="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-200 text-white font-bold rounded-lg cursor-pointer"
            >
              {{ isConverting() ? 'Formalizando...' : 'Convertir a Cliente' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ProspectConvertModalComponent {
  prospect = input.required<WorkshopProspect>();
  isConverting = input<boolean>(false);
  serverError = input<string | null>(null);

  close = output<void>();
  confirm = output<ConvertProspectPayload>();

  type: 'NATURAL' | 'BUSINESS' = 'NATURAL';
  documentNumber = '';
  name = '';
  email = '';
  address = '';
  errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const p = this.prospect();
      const fullName = `${p.firstName} ${p.lastName}`.trim();
      this.name = p.workshopName ? `${p.workshopName} (${fullName})` : fullName;
      this.address = p.location;
      this.documentNumber = '';
      this.email = '';
      this.type = 'NATURAL';
      this.errorMessage.set(null);
    });
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    const doc = this.documentNumber.trim();
    if (this.type === 'NATURAL' && doc.length !== 8) {
      this.errorMessage.set('El DNI debe tener exactamente 8 dígitos.');
      return;
    }
    if (this.type === 'BUSINESS' && doc.length !== 11) {
      this.errorMessage.set('El RUC debe tener exactamente 11 dígitos.');
      return;
    }
    if (!this.name.trim()) {
      this.errorMessage.set('El nombre o razón social es obligatorio.');
      return;
    }

    this.confirm.emit({
      type: this.type,
      documentNumber: doc,
      name: this.name.trim(),
      email: this.email.trim() || undefined,
      address: this.address.trim() || undefined,
    });
  }
}
