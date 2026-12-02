import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { filter, finalize, switchMap } from 'rxjs';
import { remoteData } from '../../../core/data/remote-data';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { EmptyStateComponent } from '../../../shared/ui/state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/ui/state/error-state.component';
import { RangePipe } from '../../../shared/pipes/range.pipe';
import { TalabatBranchesService } from '../../data-access/talabat-branches.service';
import { BranchDto, toUpsertBranch } from '../../models/talabat.models';
import { deliveryFee, EgpPipe, formatClock } from '../../shared/format';
import { StoreContext } from '../store-workspace/store-context';
import { BranchFormDialogComponent } from './branch-form-dialog.component';

@Component({
  selector: 'app-branches',
  standalone: true,
  imports: [
    EgpPipe,
    RangePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    BranchFormDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './branches.page.html',
  styleUrl: './branches.page.scss',
})
export class BranchesPage {
  private readonly api = inject(TalabatBranchesService);
  private readonly toast = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly ctx = inject(StoreContext);

  protected readonly storeId = this.ctx.storeId;
  protected readonly branches = remoteData(() => this.api.list(this.storeId()));
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());

  /** null = closed, 'new' = create, otherwise the branch being edited. */
  protected readonly editing = signal<BranchDto | 'new' | null>(null);

  protected hours(b: BranchDto): string {
    return !b.openingTime && !b.closingTime
      ? '24 ساعة'
      : `${formatClock(b.openingTime)} – ${formatClock(b.closingTime)}`;
  }

  protected feeAt(b: BranchDto, km: number): number {
    return deliveryFee(b, km);
  }

  protected isBusy(id: number): boolean {
    return this.busyIds().has(id);
  }

  protected onSaved(saved: BranchDto): void {
    const wasNew = this.editing() === 'new';
    this.editing.set(null);
    this.branches.update((list) =>
      wasNew ? [...(list ?? []), saved] : list?.map((b) => (b.id === saved.id ? saved : b)),
    );
    if (wasNew) this.ctx.patch({ branchesCount: (this.ctx.store()?.branchesCount ?? 0) + 1 });
  }

  /**
   * One-click activate/deactivate. The API has no dedicated endpoint for isActive,
   * so the branch is saved with its current data and the new flag.
   */
  protected setActive(branch: BranchDto, isActive: boolean): void {
    this.setBusy(branch.id, true);
    this.api
      .update(branch.id, toUpsertBranch(branch, { isActive }))
      .pipe(finalize(() => this.setBusy(branch.id, false)))
      .subscribe({
        next: (saved) => {
          this.replace({ ...branch, ...(saved ?? {}), isActive });
          this.toast.success(isActive ? 'تم تفعيل الفرع' : 'تم إيقاف الفرع');
        },
        error: (err) => this.toast.error(err.message),
      });
  }

  protected toggleOpen(branch: BranchDto, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const isOpen = checkbox.checked;
    this.setBusy(branch.id, true);
    this.api
      .setOpen(branch.id, isOpen)
      .pipe(finalize(() => this.setBusy(branch.id, false)))
      .subscribe({
        next: (res) => {
          this.replace({ ...branch, isOpen });
          this.toast.success(res.message || (isOpen ? 'تم فتح الفرع' : 'تم إغلاق الفرع مؤقتًا'));
        },
        error: (err) => {
          checkbox.checked = !isOpen;
          this.toast.error(err.message);
        },
      });
  }

  protected remove(branch: BranchDto): void {
    this.confirmDialog
      .ask({
        title: 'حذف الفرع',
        message: `هل تريد حذف "${branch.name}"؟`,
        note: 'إذا كان للفرع طلبات سابقة سيتم إيقافه بدلًا من حذفه للحفاظ على السجل.',
        confirmText: 'حذف',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.setBusy(branch.id, true);
          return this.api.delete(branch.id).pipe(finalize(() => this.setBusy(branch.id, false)));
        }),
      )
      .subscribe({
        next: (res) => {
          // The server says whether it deleted or only deactivated the branch.
          this.toast.success(res.message || 'تم حذف الفرع');
          this.branches.reload();
          this.ctx.reload();
        },
        error: (err) => this.toast.error(err.message),
      });
  }

  private replace(branch: BranchDto): void {
    this.branches.update((list) => list?.map((b) => (b.id === branch.id ? branch : b)));
  }

  private setBusy(id: number, on: boolean): void {
    this.busyIds.update((set) => {
      const next = new Set(set);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}
