import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-promotions-header',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs"
    >
      <div>
        <div class="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase">
          COMERCIAL &bull; POLÍTICA DE PRECIOS &bull; ESCALAS POR VOLUMEN
        </div>
        <div class="flex items-center gap-2.5 mt-0.5 flex-wrap">
          <h1 class="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
            Descuentos por Volumen &amp; Simulador Piloto
          </h1>
          <span
            class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border"
            [ngClass]="
              pilotActive()
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            "
          >
            {{ pilotActive() ? '● PILOTO ACTIVO' : '○ PILOTO APAGADO' }}
          </span>
        </div>
        <p class="text-xs text-slate-500 mt-0.5">
          Configura descuentos escalonados por cantidad (ej. 5–10 un., 11–30 un., 50+ un.) con
          control de activación inmediata.
        </p>
      </div>

      <div
        class="flex items-center gap-3 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 self-start md:self-auto"
      >
        <div class="text-right">
          <span class="text-xs font-bold text-slate-900 block">Motor de Volumen</span>
          <span class="text-[10px] font-mono text-slate-500">
            {{ activeRulesCount() }} reglas encendidas
          </span>
        </div>
        <button
          type="button"
          (click)="toggleGlobal.emit()"
          [disabled]="isToggling()"
          [class]="pilotActive() ? 'bg-emerald-700' : 'bg-slate-300'"
          class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50"
        >
          <span
            [class.translate-x-5]="pilotActive()"
            class="translate-x-0 inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out"
          ></span>
        </button>
      </div>
    </div>
  `,
})
export class PromotionsHeaderComponent {
  pilotActive = input<boolean>(false);
  activeRulesCount = input<number>(0);
  isToggling = input<boolean>(false);
  toggleGlobal = output<void>();
}
