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
  selector: 'app-penalties',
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
  templateUrl: './penalties.component.html',
  styleUrl: '../report-feed.scss',
})
export class PenaltiesComponent {
  private readonly api = inject(ReportsApi);

  protected readonly list = pagedQuery((page, size) => this.api.getSupplierPenalties(page, size), {
    errorMessage: 'حدث خطأ أثناء تحميل الغرامات',
  });
  protected readonly penalties = this.list.data;
  protected readonly pageTotal = computed(() =>
    this.penalties.items().reduce((sum, p) => sum + p.penaltyAmount, 0),
  );
}
