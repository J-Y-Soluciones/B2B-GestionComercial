import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { SupplierItem } from '../../../core/api/suppliers-api.service';

@Component({
  selector: 'app-suppliers-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr
              class="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase text-[9px] font-mono font-bold tracking-wider"
            >
              <th class="py-3 px-4">Razón Social / Mayorista</th>
              <th class="py-3 px-4">RUC</th>
              <th class="py-3 px-4">Teléfono</th>
              <th class="py-3 px-4">Dirección</th>
              @if (canEdit()) {
                <th class="py-3 px-4 text-right">Acciones</th>
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @if (isLoading()) {
              <tr>
                <td [attr.colspan]="canEdit() ? 5 : 4" class="py-10 text-center text-slate-400">
                  Cargando proveedores...
                </td>
              </tr>
            } @else if (suppliers().length === 0) {
              <tr>
                <td [attr.colspan]="canEdit() ? 5 : 4" class="py-10 text-center text-slate-400">
                  No se encontraron proveedores registrados.
                </td>
              </tr>
            } @else {
              @for (sup of suppliers(); track sup.id) {
                <tr class="hover:bg-slate-50/60 transition-colors">
                  <td class="py-3 px-4 font-bold text-slate-900">{{ sup.name }}</td>
                  <td class="py-3 px-4 font-mono text-slate-700">{{ sup.ruc }}</td>
                  <td class="py-3 px-4 font-mono text-slate-600">{{ sup.phone || '—' }}</td>
                  <td class="py-3 px-4 text-slate-600">{{ sup.address || '—' }}</td>
                  @if (canEdit()) {
                    <td class="py-3 px-4 text-right">
                      <button
                        type="button"
                        (click)="edit.emit(sup)"
                        class="text-xs font-semibold text-emerald-800 hover:text-emerald-950 cursor-pointer"
                      >
                        Editar
                      </button>
                    </td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class SuppliersTableComponent {
  suppliers = input.required<SupplierItem[]>();
  isLoading = input<boolean>(false);
  canEdit = input<boolean>(false);

  edit = output<SupplierItem>();
}
