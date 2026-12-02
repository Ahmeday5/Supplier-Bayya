import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ReportsApi } from '../../data-access/reports-api.service';
import { ReturnOrder } from '../../models/return-order.model';
import { pagedQuery } from '../../../../core/data/paged-query';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { ArDatePipe, EgpPipe } from '../../../../shared/pipes/format.pipes';
import { RangePipe } from '../../../../shared/pipes/range.pipe';

@Component({
  selector: 'app-returns',
  standalone: true,
  imports: [
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ArDatePipe,
    EgpPipe,
    RangePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './returns.component.html',
  styleUrl: '../report-feed.scss',
})
export class ReturnsComponent {
  private readonly api = inject(ReportsApi);
  private readonly router = inject(Router);

  protected readonly list = pagedQuery((page, size) => this.api.getReturnOrders(page, size), {
    errorMessage: 'حدث خطأ أثناء تحميل المرتجعات',
  });
  protected readonly returns = this.list.data;

  protected viewDetails(returnOrder: ReturnOrder): void {
    // The item is passed as navigation state only to skip a request;
    // the details page can also load it from the URL on its own.
    this.router.navigate(['/reports/returns', returnOrder.supplierOrderId], {
      state: { returnOrder },
    });
  }
}
