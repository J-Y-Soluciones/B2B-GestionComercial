import {
  Component,
  OnInit,
  DestroyRef,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  SuppliersApiService,
  type SupplierItem,
  type SaveSupplierPayload,
} from '../../core/api/suppliers-api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { SuppliersHeaderComponent } from './components/suppliers-header.component';
import { SuppliersTableComponent } from './components/suppliers-table.component';
import { SupplierFormModalComponent } from './components/supplier-form-modal.component';

@Component({
  selector: 'app-suppliers-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    SuppliersHeaderComponent,
    SuppliersTableComponent,
    SupplierFormModalComponent,
  ],
  template: `
    <div class="space-y-4 sm:space-y-5 font-sans">
      <app-suppliers-header
        [canEdit]="canEdit()"
        (refresh)="loadSuppliers()"
        (create)="openCreateModal()"
      />

      <!-- Buscador -->
      <div
        class="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2.5"
      >
        <input
          type="text"
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          placeholder="Buscar por razón social, RUC o teléfono..."
          class="w-full sm:w-96 text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:bg-white focus:border-emerald-700 outline-none"
        />
        <span class="text-[11px] font-mono text-slate-500">
          {{ filteredSuppliers().length }} proveedores registrados
        </span>
      </div>

      <app-suppliers-table
        [suppliers]="filteredSuppliers()"
        [isLoading]="isLoading()"
        [canEdit]="canEdit()"
        (edit)="openEditModal($event)"
      />

      @if (isModalOpen()) {
        <app-supplier-form-modal
          [supplier]="editingSupplier()"
          [isSaving]="isSaving()"
          (close)="closeModal()"
          (save)="saveSupplier($event)"
        />
      }
    </div>
  `,
})
export class SuppliersListComponent implements OnInit {
  private readonly suppliersApi = inject(SuppliersApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  suppliers = signal<SupplierItem[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  searchQuery = signal('');
  isModalOpen = signal(false);
  editingSupplier = signal<SupplierItem | null>(null);

  canEdit = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'ADMIN' || role === 'MANAGER';
  });

  filteredSuppliers = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return this.suppliers();
    return this.suppliers().filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.ruc.toLowerCase().includes(q) ||
        (s.phone && s.phone.toLowerCase().includes(q)),
    );
  });

  ngOnInit(): void {
    this.loadSuppliers();
  }

  loadSuppliers(): void {
    this.isLoading.set(true);
    this.suppliersApi
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.suppliers.set(list);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.toast.show('No se pudieron cargar los proveedores.', 'error');
        },
      });
  }

  openCreateModal(): void {
    this.editingSupplier.set(null);
    this.isModalOpen.set(true);
  }

  openEditModal(sup: SupplierItem): void {
    this.editingSupplier.set(sup);
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.editingSupplier.set(null);
  }

  saveSupplier(payload: SaveSupplierPayload): void {
    const editing = this.editingSupplier();
    this.isSaving.set(true);

    const request$ = editing
      ? this.suppliersApi.update(editing.id, payload)
      : this.suppliersApi.create(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.show(editing ? 'Proveedor actualizado.' : 'Proveedor registrado.', 'success');
        this.closeModal();
        this.loadSuppliers();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.toast.show(err?.error?.message || 'Error al guardar el proveedor.', 'error');
      },
    });
  }
}
