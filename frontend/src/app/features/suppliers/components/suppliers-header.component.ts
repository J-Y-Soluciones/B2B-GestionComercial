import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-suppliers-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs"
    >
      <div>
        <div class="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase">
          ALMACÉN &bull; MAESTROS &bull; MAYORISTAS
        </div>
        <h1 class="text-base font-extrabold text-slate-900 tracking-tight mt-0.5">
          Proveedores &amp; Mayoristas
        </h1>
        <p class="text-xs text-slate-500 mt-0.5">
          Registro de distribuidores y mayoristas vinculados al catálogo y a la carga masiva.
        </p>
      </div>

      <div class="flex items-center gap-2 self-end sm:self-auto shrink-0">
        <button
          type="button"
          (click)="refresh.emit()"
          class="text-xs text-slate-600 bg-white border border-slate-200 px-3 py-2 rounded-xl shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer font-medium"
        >
          🔄 <span class="hidden sm:inline">Actualizar</span>
        </button>

        @if (canEdit()) {
          <button
            type="button"
            (click)="create.emit()"
            class="text-xs bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-3.5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            + Nuevo Proveedor
          </button>
        }
      </div>
    </div>
  `,
})
export class SuppliersHeaderComponent {
  canEdit = input.required<boolean>();
  refresh = output<void>();
  create = output<void>();
}
