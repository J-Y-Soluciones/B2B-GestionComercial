// src/app/features/catalog/components/bulk-import-modal.component.ts
import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { BulkImportResult } from '../../../core/api/products-api.service';

@Component({
  selector: 'app-bulk-import-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans"
    >
      <div
        class="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        <!-- Header -->
        <div
          class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0"
        >
          <div class="flex items-center gap-2.5">
            <div
              class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center text-sm font-bold border border-emerald-100"
            >
              📊
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-900">Carga Masiva de Repuestos</h3>
              <p class="text-[10px] text-slate-400 font-mono">
                Importa o actualiza catálogo, precios B2B y stock desde Excel (.xlsx)
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="text-slate-400 hover:text-slate-600 text-base font-bold cursor-pointer leading-none"
          >
            &times;
          </button>
        </div>

        <!-- Body -->
        <div class="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          <!-- Paso 1: Plantilla -->
          <div
            class="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3"
          >
            <div>
              <span class="font-bold text-slate-800 block">1. Descarga la plantilla oficial</span>
              <span class="text-[11px] text-slate-500">
                Incluye las columnas requeridas y una fila de ejemplo.
              </span>
            </div>
            <button
              type="button"
              (click)="downloadTemplate.emit()"
              class="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold rounded-lg shadow-2xs cursor-pointer shrink-0"
            >
              ⬇ Plantilla
            </button>
          </div>

          <!-- Paso 2: Subir Archivo -->
          <div class="space-y-2">
            <span class="font-bold text-slate-800 block"
              >2. Selecciona tu archivo Excel (.xlsx)</span
            >
            <label
              class="flex flex-col items-center justify-center gap-1.5 p-5 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/70 hover:bg-emerald-50/40 hover:border-emerald-400 transition-colors cursor-pointer text-center"
            >
              <span class="text-2xl">📁</span>
              @if (selectedFile(); as file) {
                <span class="font-bold text-emerald-900">{{ file.name }}</span>
                <span class="text-[10px] font-mono text-slate-500">
                  {{ file.size / 1024 | number: '1.1-1' }} KB &bull; Clic para cambiar
                </span>
              } @else {
                <span class="font-semibold text-slate-700"
                  >Haz clic para elegir un archivo .xlsx</span
                >
                <span class="text-[10px] font-mono text-slate-400">Tamaño máximo: 5 MB</span>
              }
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                (change)="onFileChange($event)"
                [disabled]="isUploading()"
                class="hidden"
              />
            </label>
          </div>

          <!-- Resultado -->
          @if (result(); as res) {
            <div class="space-y-2.5 pt-1">
              <div class="grid grid-cols-3 gap-2 font-mono text-center">
                <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div class="text-lg font-black text-emerald-900">{{ res.createdCount }}</div>
                  <div class="text-[10px] font-bold text-emerald-700">Creados</div>
                </div>
                <div class="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                  <div class="text-lg font-black text-blue-900">{{ res.updatedCount }}</div>
                  <div class="text-[10px] font-bold text-blue-700">Actualizados</div>
                </div>
                <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                  <div class="text-lg font-black text-rose-900">{{ res.errorCount }}</div>
                  <div class="text-[10px] font-bold text-rose-700">Con Error</div>
                </div>
              </div>

              @if (res.errors.length > 0) {
                <div
                  class="max-h-40 overflow-y-auto border border-rose-200 rounded-xl bg-rose-50/40 p-2.5 space-y-1.5"
                >
                  <div class="text-[10px] font-mono font-bold text-rose-900 uppercase">
                    Detalle de filas con observaciones
                  </div>
                  @for (err of res.errors; track err.row) {
                    <div class="text-[11px] text-rose-800 font-mono">
                      <strong>Fila {{ err.row }}</strong>
                      @if (err.internalCode) {
                        ({{ err.internalCode }})
                      }
                      :
                      {{ err.message }}
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Footer -->
        <div
          class="p-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2 shrink-0"
        >
          <button
            type="button"
            (click)="close.emit()"
            class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors shadow-2xs"
          >
            Cerrar
          </button>
          <button
            type="button"
            (click)="onSubmit()"
            [disabled]="!selectedFile() || isUploading()"
            class="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            {{ isUploading() ? 'Importando...' : 'Procesar Archivo' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class BulkImportModalComponent {
  isUploading = input<boolean>(false);
  result = input<BulkImportResult | null>(null);

  close = output<void>();
  downloadTemplate = output<void>();
  upload = output<File>();

  selectedFile = signal<File | null>(null);

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedFile.set(file);
  }

  onSubmit(): void {
    const file = this.selectedFile();
    if (!file) return;
    this.upload.emit(file);
  }
}
