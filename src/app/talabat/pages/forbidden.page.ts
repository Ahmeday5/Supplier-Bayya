import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/ui/state/empty-state.component';

/** 403: the session is valid but not allowed to use this endpoint (no logout). */
@Component({
  selector: 'app-vendor-forbidden',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ui-page">
      <app-empty-state
        icon="fa-lock"
        title="غير مسموح بالوصول"
        message="ليس لديك صلاحية لعرض هذه الصفحة أو تنفيذ هذا الإجراء. إذا كنت تعتقد أن هذا خطأ تواصل مع الدعم."
      >
        <a routerLink="/talabat-vendor/dashboard" class="ui-btn ui-btn--dark"
          >العودة للوحة التحكم</a
        >
      </app-empty-state>
    </div>
  `,
})
export class VendorForbiddenPage {}
