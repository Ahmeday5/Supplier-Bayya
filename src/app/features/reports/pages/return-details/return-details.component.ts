import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { map, Observable, of, throwError } from 'rxjs';
import { ReturnOrder } from '../../models/return-order.model';
import { ReportsApi } from '../../data-access/reports-api.service';
import { remoteData } from '../../../../core/data/remote-data';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { ArDatePipe, EgpPipe } from '../../../../shared/pipes/format.pipes';

@Component({
  selector: 'app-return-details',
  standalone: true,
  imports: [RouterModule, ErrorStateComponent, ArDatePipe, EgpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './return-details.component.html',
  styleUrl: './return-details.component.scss',
})
export class ReturnDetailsComponent implements OnInit {
  private readonly api = inject(ReportsApi);

  /** Route param (/reports/returns/:id), bound by withComponentInputBinding(). */
  readonly id = input('');

  private readonly returnData = remoteData(() => this.fetchReturn(), {
    immediate: false,
    errorMessage: 'حدث خطأ أثناء تحميل المرتجع',
  });
  protected readonly returnOrder = this.returnData.value;
  protected readonly loading = this.returnData.loading;
  protected readonly errorMessage = this.returnData.error;

  ngOnInit(): void {
    this.returnData.reload();
  }

  protected retry(): void {
    this.returnData.reload();
  }

  /** Refund value of one returned line. */
  protected refundOf(unitPrice: number, quantity: number): number {
    return unitPrice * quantity;
  }

  private fetchReturn(): Observable<ReturnOrder> {
    const id = Number(this.id());
    if (!Number.isInteger(id) || id <= 0) {
      return throwError(() => new Error('رقم المرتجع غير صالح'));
    }

    // Fast path: the returns list passes the item it already has.
    const passed = history.state?.returnOrder as ReturnOrder | undefined;
    if (passed?.supplierOrderId === id) {
      return of(passed);
    }

    // Opened directly / refreshed: find it through the API using the id in the URL.
    return this.api.findReturnOrder(id).pipe(
      map((found) => {
        if (!found) throw new Error(`المرتجع رقم ${id} غير موجود`);
        return found;
      }),
    );
  }
}
