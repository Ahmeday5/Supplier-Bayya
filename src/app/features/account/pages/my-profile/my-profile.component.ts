import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountApi } from '../../data-access/account-api.service';
import { remoteData } from '../../../../core/data/remote-data';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { EgpPipe } from '../../../../shared/pipes/format.pipes';

/** The supplier's account (read-only: the API has no edit endpoint). */
@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [RouterLink, ErrorStateComponent, EgpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-profile.component.html',
  styleUrl: './my-profile.component.scss',
})
export class MyProfileComponent {
  private readonly api = inject(AccountApi);

  protected readonly profile = remoteData(() => this.api.getMyProfile(), {
    errorMessage: 'حدث خطأ في جلب بيانات الحساب',
  });

  protected initials(name: string): string {
    return (name || '؟')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('');
  }
}
