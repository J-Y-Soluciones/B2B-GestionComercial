import { Component, HostListener, effect, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { SupplierItem, SaveSupplierPayload } from '../../../core/api/suppliers-api.service';

@Component({
  selector: 'app-supplier-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
      (click)="close.emit()"
    >
      <div
        class="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden"
        (click)="$event.stopPropagation()"
      >
        <div class="p-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-900">
            {{ supplier() ? 'Editar Proveedor' : 'Nuevo Proveedor' }}
          </h3>
          <button
            type="button"
            (click)="close.emit()"
            class="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div class="p-4 space-y-3 text-xs">
          <div>
            <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
              >Razón Social / Nombre *</label
            >
            <input
              type="text"
              [(ngModel)]="form.name"
              placeholder="Ej. Distribuidora Repuestos SAC"
              class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:border-emerald-700"
            />
          </div>

          <div>
            <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
              >RUC *</label
            >
            <input
              type="text"
              maxlength="11"
              [(ngModel)]="form.ruc"
              placeholder="20123456789"
              class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono outline-none focus:border-emerald-700"
            />
          </div>

          <div>
            <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
              >Teléfono</label
            >
            <input
              type="text"
              [(ngModel)]="form.phone"
              placeholder="Opcional"
              class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono outline-none focus:border-emerald-700"
            />
          </div>

          <div>
            <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
              >Dirección</label
            >
            <input
              type="text"
              [(ngModel)]="form.address"
              placeholder="Opcional"
              class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:border-emerald-700"
            />
          </div>
        </div>

        <div class="p-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
          <button
            type="button"
            (click)="close.emit()"
            class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            (click)="onSubmit()"
            [disabled]="isSaving() || !form.name.trim() || !form.ruc.trim()"
            class="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold rounded-lg cursor-pointer disabled:bg-slate-300"
          >
            {{ isSaving() ? 'Guardando...' : 'Guardar' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class SupplierFormModalComponent {
  supplier = input<SupplierItem | null>(null);
  isSaving = input<boolean>(false);

  close = output<void>();
  save = output<SaveSupplierPayload>();

  form: SaveSupplierPayload = {
    name: '',
    ruc: '',
    phone: '',
    address: '',
  };

  constructor() {
    effect(() => {
      const sup = this.supplier();
      this.form = {
        name: sup?.name ?? '',
        ruc: sup?.ruc ?? '',
        phone: sup?.phone ?? '',
        address: sup?.address ?? '',
      };
    });
  }

  @HostListener('window:keydown.escape')
  handleEscape(): void {
    this.close.emit();
  }

  onSubmit(): void {
    this.save.emit({
      name: this.form.name.trim(),
      ruc: this.form.ruc.trim(),
      phone: this.form.phone?.trim() || undefined,
      address: this.form.address?.trim() || undefined,
    });
  }
}
