import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReportsApi } from '../../data-access/reports-api.service';
import { pagedQuery } from '../../../../core/data/paged-query';
import { PaginationComponent } from '../../../../shared/pagination/pagination.component';
import { EmptyStateComponent } from '../../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { ArDatePipe, EgpPipe } from '../../../../shared/pipes/format.pipes';
import { RangePipe } from '../../../../shared/pipes/range.pipe';
import { StatCardComponent } from '../../../../shared/ui/stat-card/stat-card.component';

@Component({
  selector: 'app-account-statement',
  standalone: true,
  imports: [
    StatCardComponent,
    PaginationComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ArDatePipe,
    EgpPipe,
    RangePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-statement.component.html',
  styleUrl: '../report-feed.scss',
})
export class AccountStatementComponent {
  private readonly api = inject(ReportsApi);

  protected readonly list = pagedQuery((page, size) => this.api.getSupplierStatements(page, size), {
    errorMessage: 'حدث خطأ أثناء تحميل كشف الحساب',
  });
  protected readonly statements = this.list.data;

  /** Totals of the rows on this page (the API has no overall totals). */
  protected readonly pageTotals = computed(() => {
    const amounts = this.statements.items().map((s) => s.amount);
    return {
      in: amounts.filter((a) => a > 0).reduce((a, b) => a + b, 0),
      out: amounts.filter((a) => a < 0).reduce((a, b) => a + b, 0),
    };
  });
}
