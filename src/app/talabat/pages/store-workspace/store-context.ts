import { computed, inject, Injectable, signal } from '@angular/core';
import { remoteData } from '../../../core/data/remote-data';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import { StoreDto } from '../../models/talabat.models';

/**
 * The store being managed under /talabat-vendor/stores/:storeId.
 * Provided by the workspace page, so its child tabs (overview, branches, products)
 * share one loaded store — including its type, which decides the product form.
 */
@Injectable()
export class StoreContext {
  private readonly api = inject(TalabatStoresService);

  readonly storeId = signal(0);
  private readonly data = remoteData(() => this.api.get(this.storeId()), { immediate: false });

  readonly store = this.data.value;
  readonly loading = this.data.loading;
  readonly error = this.data.error;
  readonly storeType = computed(() => this.store()?.storeType ?? null);

  load(id: number): void {
    this.storeId.set(id);
    this.data.reload();
  }

  reload(): void {
    this.data.reload();
  }

  patch(changes: Partial<StoreDto>): void {
    this.data.update((store) => (store ? { ...store, ...changes } : store));
  }
}
