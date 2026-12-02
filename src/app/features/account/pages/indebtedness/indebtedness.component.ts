import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountApi } from '../../data-access/account-api.service';
import { remoteData } from '../../../../core/data/remote-data';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { ErrorStateComponent } from '../../../../shared/ui/state/error-state.component';
import { EgpPipe } from '../../../../shared/pipes/format.pipes';
import { BAYYA_PAYMENT_NUMBER } from '../../../../core/config/bayya-payment';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';

const PAYMENT_NUMBER = BAYYA_PAYMENT_NUMBER;

/** Wallet balance ("محفظة بيّاع") + how to pay. */
@Component({
  selector: 'app-indebtedness',
  standalone: true,
  imports: [PageHeroComponent, RouterLink, ErrorStateComponent, EgpPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './indebtedness.component.html',
  styleUrl: './indebtedness.component.scss',
})
export class IndebtednessComponent {
  private readonly api = inject(AccountApi);
  private readonly toast = inject(ToastService);

  protected readonly wallet = remoteData(() => this.api.getAllIndebtedness(), {
    errorMessage: 'حدث خطأ في جلب بيانات المحفظة',
  });
  protected readonly balance = computed(() => this.wallet.value()?.walletBalance ?? null);
  /** Negative balance = amount the supplier owes Bayya. */
  protected readonly owes = computed(() => (this.balance() ?? 0) < 0);
  protected readonly absBalance = computed(() => Math.abs(this.balance() ?? 0));

  protected readonly paymentNumber = PAYMENT_NUMBER;
  protected readonly copied = signal(false);

  protected copy(): void {
    navigator.clipboard?.writeText(PAYMENT_NUMBER).then(
      () => {
        this.copied.set(true);
        this.toast.success('تم نسخ رقم الدفع');
        setTimeout(() => this.copied.set(false), 2000);
      },
      () => this.toast.info(`رقم الدفع: ${PAYMENT_NUMBER}`),
    );
  }
}
