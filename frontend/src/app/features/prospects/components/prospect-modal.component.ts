import { Component, input, output, signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { WorkshopProspect, CreateProspectPayload } from '../../../core/models/prospect.model';

@Component({
  selector: 'app-prospect-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        class="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden my-auto"
      >
        <div
          class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0"
        >
          <div>
            <h3 class="text-sm font-bold text-slate-900">
              {{ prospect() ? 'Editar Prospecto de Taller' : 'Registro Rápido de Prospecto' }}
            </h3>
            <p class="text-[10px] text-slate-400">
              Captura rápida en campo sin requerir RUC ni DNI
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

        <form (ngSubmit)="onSubmit()" class="flex-1 flex flex-col overflow-hidden">
          <div class="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
            @if (errorMessage() || serverError()) {
              <div
                class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 font-medium"
              >
                ⚠️ {{ errorMessage() || serverError() }}
              </div>
            }

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                  >Nombre *</label
                >
                <input
                  type="text"
                  [(ngModel)]="firstName"
                  name="firstName"
                  placeholder="Ej. Carlos"
                  required
                  class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 text-slate-900"
                />
              </div>
              <div>
                <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                  >Apellido *</label
                >
                <input
                  type="text"
                  [(ngModel)]="lastName"
                  name="lastName"
                  placeholder="Ej. Mendoza"
                  required
                  class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 text-slate-900"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                  >Teléfono / WhatsApp *</label
                >
                <input
                  type="text"
                  [(ngModel)]="phone"
                  name="phone"
                  placeholder="Ej. 987654321"
                  required
                  class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                  >Nombre del Taller</label
                >
                <input
                  type="text"
                  [(ngModel)]="workshopName"
                  name="workshopName"
                  placeholder="Ej. Factoría El Maestro"
                  class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                >Ubicación / Dirección o Referencia *</label
              >
              <input
                type="text"
                [(ngModel)]="location"
                name="location"
                placeholder="Ej. Av. Pachacútec cdra. 18, Villa El Salvador (frente al grifo)"
                required
                class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 text-slate-900"
              />
            </div>

            <div>
              <label class="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1"
                >Observaciones de Visita</label
              >
              <textarea
                [(ngModel)]="notes"
                name="notes"
                rows="2"
                placeholder="Ej. Especialidad en suspensión y frenos, pide cotización de pastillas Bosch..."
                class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 outline-none focus:bg-white focus:border-emerald-700 text-slate-800"
              ></textarea>
            </div>
          </div>

          <div
            class="p-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2 shrink-0"
          >
            <button
              type="button"
              (click)="close.emit()"
              class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="isSaving()"
              class="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-lg cursor-pointer"
            >
              {{
                isSaving()
                  ? 'Guardando...'
                  : prospect()
                    ? 'Actualizar Prospecto'
                    : 'Guardar Prospecto'
              }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ProspectModalComponent {
  prospect = input<WorkshopProspect | null>(null);
  isSaving = input<boolean>(false);
  serverError = input<string | null>(null);

  close = output<void>();
  save = output<{ id?: string; payload: CreateProspectPayload }>();

  firstName = '';
  lastName = '';
  phone = '';
  workshopName = '';
  location = '';
  notes = '';
  errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      const p = this.prospect();
      if (p) {
        this.firstName = p.firstName;
        this.lastName = p.lastName;
        this.phone = p.phone;
        this.workshopName = p.workshopName || '';
        this.location = p.location;
        this.notes = p.notes || '';
      } else {
        this.firstName = '';
        this.lastName = '';
        this.phone = '';
        this.workshopName = '';
        this.location = '';
        this.notes = '';
      }
      this.errorMessage.set(null);
    });
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    if (
      !this.firstName.trim() ||
      !this.lastName.trim() ||
      !this.phone.trim() ||
      !this.location.trim()
    ) {
      this.errorMessage.set('Nombre, apellido, teléfono y ubicación son obligatorios.');
      return;
    }

    this.save.emit({
      id: this.prospect()?.id,
      payload: {
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        phone: this.phone.trim(),
        workshopName: this.workshopName.trim() || undefined,
        location: this.location.trim(),
        notes: this.notes.trim() || undefined,
      },
    });
  }
}
