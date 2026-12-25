// src/app/features/catalog/catalog-list.component.ts
import {
  Component,
  OnInit,
  HostListener,
  DestroyRef,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductsApiService } from '../../core/api/products-api.service';
import { SuppliersApiService, type SupplierItem } from '../../core/api/suppliers-api.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { CatalogHeaderComponent } from './components/catalog-header.component';
import { CatalogKpisComponent } from './components/catalog-kpis.component';
import { CatalogFiltersComponent, type CategoryLine } from './components/catalog-filters.component';
import { CatalogTableComponent } from './components/catalog-table.component';
import { StockModalComponent, type UpdateStockEvent } from './components/stock-modal.component';
import {
  ProductFormModalComponent,
  type ProductFormData,
} from './components/product-form-modal.component';
import type { Product } from '../../core/models/product.model';
import { BulkImportModalComponent } from './components/bulk-import-modal.component';
import { type BulkImportResult } from '../../core/api/products-api.service';

@Component({
  selector: 'app-catalog-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    CatalogHeaderComponent,
    CatalogKpisComponent,
    CatalogFiltersComponent,
    CatalogTableComponent,
    StockModalComponent,
    ProductFormModalComponent,
    BulkImportModalComponent,
  ],
  template: `
    <div class="space-y-4 sm:space-y-5 font-sans">
      <app-catalog-header
        [canManage]="canManageStock()"
        (refresh)="loadProducts()"
        (create)="openCreateModal()"
        (importExcel)="openBulkImportModal()"
      />

      <app-catalog-kpis
        [totalProducts]="products().length"
        [totalUnits]="totalUnitsStock()"
        [suppliersCount]="suppliers().length"
        [lowStockCount]="lowStockCount()"
      />

      <app-catalog-filters
        [categories]="categoryLines()"
        [selectedCategory]="selectedCategory()"
        [searchQuery]="searchQuery()"
        [totalFiltered]="filteredProducts().length"
        (categoryChange)="selectedCategory.set($event)"
        (searchChange)="searchQuery.set($event)"
      />

      <app-catalog-table
        [products]="filteredProducts()"
        [isLoading]="isLoading()"
        [canManage]="canManageStock()"
        (openStock)="selectedProductForStock.set($event)"
        (openEdit)="openEditModal($event)"
      />

      @if (selectedProductForStock()) {
        <app-stock-modal
          [product]="selectedProductForStock()"
          [suppliers]="suppliers()"
          [canManage]="canManageStock()"
          [isSaving]="isSavingStock()"
          (close)="selectedProductForStock.set(null)"
          (save)="handleStockUpdate($event)"
        />
      }

      @if (isProductModalOpen()) {
        <app-product-form-modal
          [product]="selectedProductForEdit()"
          [categories]="dynamicFormCategories()"
          [suppliers]="suppliers()"
          [isSaving]="isSavingProduct()"
          (close)="closeProductModal()"
          (save)="handleProductSave($event)"
        />
      }

      @if (isBulkImportOpen()) {
        <app-bulk-import-modal
          [isUploading]="isImportingBulk()"
          [result]="bulkImportResult()"
          (close)="closeBulkImportModal()"
          (downloadTemplate)="handleDownloadTemplate()"
          (upload)="handleBulkImport($event)"
        />
      }
    </div>
  `,
})
export class CatalogListComponent implements OnInit {
  private readonly productsApi = inject(ProductsApiService);
  private readonly suppliersApi = inject(SuppliersApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  products = signal<Product[]>([]);
  suppliers = signal<SupplierItem[]>([]);
  isLoading = signal(false);
  isSavingStock = signal(false);
  isSavingProduct = signal(false);

  searchQuery = signal('');
  selectedCategory = signal('Todas las Líneas');

  readonly baseCategories = [
    'Frenos',
    'Suspensión & Dirección',
    'Motor & Culata',
    'Filtros & Lubricantes',
    'Transmisión & Embrague',
    'Sistema Eléctrico',
  ];

  selectedProductForStock = signal<Product | null>(null);
  selectedProductForEdit = signal<Product | null>(null);
  isProductModalOpen = signal(false);

  canManageStock = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'ADMIN' || role === 'MANAGER' || role === 'WAREHOUSE';
  });

  dynamicFormCategories = computed(() => {
    const fromDb = this.products()
      .map((p) => p.category?.trim())
      .filter((c): c is string => Boolean(c));
    return Array.from(new Set([...this.baseCategories, ...fromDb]));
  });

  categoryLines = computed<CategoryLine[]>(() => {
    const all = this.products();
    const uniqueCats = this.dynamicFormCategories();

    return [
      { name: 'Todas las Líneas', count: all.length },
      ...uniqueCats.map((cat) => ({
        name: cat,
        count: all.filter((p) => p.category === cat).length,
      })),
    ];
  });

  filteredProducts = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();
    return this.products().filter((p) => {
      const matchCat = cat === 'Todas las Líneas' || p.category === cat;
      const matchQuery =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.internalCode.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        (p.barcode && p.barcode.toLowerCase().includes(query));
      return matchCat && matchQuery;
    });
  });

  totalUnitsStock = computed(() =>
    this.products().reduce((acc, p) => acc + (p.totalStock || 0), 0),
  );
  lowStockCount = computed(
    () => this.products().filter((p) => (p.totalStock || 0) <= (p.minStock || 5)).length,
  );

  @HostListener('window:keydown', ['$event'])
  handleShortcuts(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.selectedProductForStock()) {
        this.selectedProductForStock.set(null);
        return;
      }
      if (this.isProductModalOpen()) {
        this.closeProductModal();
        return;
      }
    }

    if (this.isProductModalOpen() || this.selectedProductForStock()) return;

    if (event.key === 'F4' && this.canManageStock()) {
      event.preventDefault();
      this.openCreateModal();
    } else if (event.key === 'F5') {
      event.preventDefault();
      this.loadProducts();
    }
  }

  ngOnInit(): void {
    this.loadProducts();
    this.loadSuppliers();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.productsApi
      .search({ limit: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.products.set(res);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.toast.show('No se pudo cargar el catálogo de productos.', 'error');
        },
      });
  }

  loadSuppliers(): void {
    if (!this.canManageStock()) return;
    this.suppliersApi
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.suppliers.set(res),
        error: () => this.toast.show('No se pudieron cargar los proveedores.', 'error'),
      });
  }

  openCreateModal(): void {
    this.selectedProductForEdit.set(null);
    this.isProductModalOpen.set(true);
  }

  openEditModal(product: Product): void {
    this.selectedProductForEdit.set(product);
    this.isProductModalOpen.set(true);
  }

  closeProductModal(): void {
    this.isProductModalOpen.set(false);
    this.selectedProductForEdit.set(null);
  }

  handleStockUpdate(event: UpdateStockEvent): void {
    const prod = this.selectedProductForStock();
    if (!prod || !event.supplierId) return;

    this.isSavingStock.set(true);
    this.productsApi
      .setSupplierStock(prod.id, event)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSavingStock.set(false);
          this.toast.show(`Existencias actualizadas para "${prod.name}".`, 'success');
          this.selectedProductForStock.set(null);
          this.loadProducts();
        },
        error: (err) => {
          this.isSavingStock.set(false);
          this.toast.show(err?.error?.message || 'Error al actualizar existencias.', 'error');
        },
      });
  }

  handleProductSave(data: ProductFormData): void {
    const editing = this.selectedProductForEdit();

    const payload: Record<string, unknown> = {
      internalCode: data.internalCode.trim().toUpperCase(),
      barcode: data.barcode?.trim() || undefined,
      isTaxable: data.isTaxable,
      name: data.name.trim(),
      brand: data.brand.trim(),
      category: data.category.trim(),
      imageUrl: data.imageUrl?.trim() ? data.imageUrl.trim() : undefined,
      minStock: Number(data.minStock),
      priceTiers: [
        { tier: 1, price: Number(data.tier1Price) },
        { tier: 2, price: Number(data.tier2Price) },
        { tier: 3, price: Number(data.tier3Price) },
      ],
    };

    if (!editing && data.initialSupplierId) {
      payload['stocks'] = [
        {
          supplierId: data.initialSupplierId,
          supplierSku: data.initialSku?.trim() || undefined,
          stock: Number(data.initialStock) || 0,
          costPrice: Number(data.initialCostPrice) || 0,
        },
      ];
    }

    this.isSavingProduct.set(true);
    const request$ = editing
      ? this.productsApi.update(editing.id, payload)
      : this.productsApi.create(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSavingProduct.set(false);
        this.toast.show(
          editing
            ? `Repuesto "${data.name}" actualizado.`
            : `Repuesto "${data.name}" registrado con éxito.`,
          'success',
        );
        this.closeProductModal();
        this.loadProducts();
      },
      error: (err) => {
        this.isSavingProduct.set(false);
        const msg = err?.error?.message || 'Error al guardar repuesto.';
        this.toast.show(Array.isArray(msg) ? msg.join(', ') : msg, 'error');
      },
    });
  }
  isBulkImportOpen = signal(false);
  isImportingBulk = signal(false);
  bulkImportResult = signal<BulkImportResult | null>(null);

  openBulkImportModal(): void {
    this.bulkImportResult.set(null);
    this.isBulkImportOpen.set(true);
  }

  closeBulkImportModal(): void {
    this.isBulkImportOpen.set(false);
  }

  handleDownloadTemplate(): void {
    this.productsApi
      .downloadBulkTemplate()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'plantilla_productos_vortex.xlsx';
          a.click();
          window.URL.revokeObjectURL(url);
        },
        error: () => this.toast.show('No se pudo descargar la plantilla.', 'error'),
      });
  }

  handleBulkImport(file: File): void {
    this.isImportingBulk.set(true);
    this.productsApi
      .bulkImport(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isImportingBulk.set(false);
          this.bulkImportResult.set(res);
          this.toast.show(
            `Importación lista: ${res.createdCount} creados, ${res.updatedCount} actualizados.`,
            res.errorCount > 0 ? 'info' : 'success',
          );
          this.loadProducts();
        },
        error: (err) => {
          this.isImportingBulk.set(false);
          this.toast.show(err?.error?.message || 'Error al procesar el Excel.', 'error');
        },
      });
  }
}
