import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ModalComponent } from '../modal/modal.component';
import { ConfirmDialogService } from './confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (dialog.current(); as request) {
      <app-modal [title]="request.title ?? 'تأكيد'" size="sm" (closed)="request.resolve(false)">
        <div class="confirm">
          <span class="confirm__icon" [class.confirm__icon--danger]="request.danger">
            <i
              class="fa-solid"
              [class.fa-triangle-exclamation]="request.danger"
              [class.fa-circle-question]="!request.danger"
              aria-hidden="true"
            ></i>
          </span>
          <p class="confirm__message">{{ request.message }}</p>
          @if (request.note) {
            <p class="confirm__note">{{ request.note }}</p>
          }
        </div>

        <div modal-footer class="confirm__actions">
          <button type="button" class="ui-btn ui-btn--ghost" (click)="request.resolve(false)">
            {{ request.cancelText ?? 'إلغاء' }}
          </button>
          <button
            type="button"
            class="ui-btn"
            [class.ui-btn--danger]="request.danger"
            [class.ui-btn--primary]="!request.danger"
            (click)="request.resolve(true)"
          >
            {{ request.confirmText ?? 'تأكيد' }}
          </button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    .confirm {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
    }
    .confirm__icon {
      display: grid;
      place-items: center;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      font-size: 1.5rem;
      color: var(--c-primary-600);
      background: var(--c-primary-50);
      box-shadow: 0 0 0 8px color-mix(in srgb, var(--c-primary-50) 50%, transparent);
      animation: ui-scale-in var(--t-slow) var(--ease-spring) both;
    }
    .confirm__icon--danger {
      color: var(--c-danger);
      background: var(--c-danger-soft);
      box-shadow: 0 0 0 8px color-mix(in srgb, var(--c-danger-soft) 50%, transparent);
    }
    .confirm__message {
      margin: 4px 0 0;
      font-size: var(--fs-md);
      font-weight: 600;
      color: var(--c-ink-900);
    }
    .confirm__note {
      margin: 0;
      font-size: var(--fs-sm);
      color: var(--c-muted);
    }
    .confirm__actions {
      display: flex;
      gap: 8px;
      width: 100%;
    }
    .confirm__actions .ui-btn {
      flex: 1;
    }
  `,
})
export class ConfirmDialogComponent {
  protected readonly dialog = inject(ConfirmDialogService);
}
