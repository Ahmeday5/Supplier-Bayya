import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Split-screen frame for the store-owner login / register pages. */
@Component({
  selector: 'app-vendor-auth-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `
    <div class="auth">
      <section class="auth__brand" aria-hidden="true">
        <div class="auth__glow"></div>
        <div class="auth__brand-inner">
          <div class="auth__logo">
            <img src="/assets/img/logo.png" alt="" />
            <span>بيّاع طلبات</span>
          </div>
          <h2>كل طلبات محلك في مكان واحد</h2>
          <p>استقبل الطلبات لحظة بلحظة، وأدِر فروعك ومنتجاتك وأسعار التوصيل بسهولة.</p>
          <ul class="auth__types">
            <li><i class="fa-solid fa-utensils"></i> مطاعم</li>
            <li><i class="fa-solid fa-basket-shopping"></i> سوبر ماركت</li>
            <li><i class="fa-solid fa-prescription-bottle-medical"></i> صيدليات</li>
          </ul>
          <div class="auth__card">
            <span class="auth__card-icon"><i class="fa-solid fa-bell"></i></span>
            <div>
              <strong>طلب جديد #1042</strong>
              <small>3 منتجات · 245.00 ج.م</small>
            </div>
            <span class="ui-badge ui-badge--danger ui-badge--dot">جديد</span>
          </div>
        </div>
      </section>
      <main class="auth__main">
        <div class="auth__panel">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
  styles: `
    :host {
      display: block;
      height: 100vh;
      height: 100dvh;
      overflow-y: auto;
      background: var(--c-surface);
    }
    .auth {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
      min-height: 100%;
    }
    .auth__brand {
      position: relative;
      overflow: hidden;
      padding: 48px;
      color: #c8d2e6;
      background: linear-gradient(160deg, var(--c-ink-800), var(--c-ink-950));
      display: flex;
      align-items: center;
    }
    .auth__glow {
      position: absolute;
      width: 560px;
      height: 560px;
      top: -180px;
      left: -160px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(59, 108, 240, 0.45), transparent 65%);
      animation: float 9s ease-in-out infinite alternate;
    }
    .auth__brand-inner {
      position: relative;
      max-width: 440px;
      margin-inline: auto;
      animation: ui-fade-up 0.6s var(--ease-out) backwards;
    }
    .auth__logo {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 40px;
      color: #fff;
      font-size: var(--fs-lg);
      font-weight: 700;
    }
    .auth__logo img {
      width: 46px;
      height: 46px;
      padding: 6px;
      border-radius: 14px;
      background: #fff;
    }
    .auth__brand h2 {
      margin: 0 0 12px;
      color: #fff;
      font-size: 2rem;
      font-weight: 700;
      line-height: 1.35;
    }
    .auth__brand p {
      margin: 0;
      line-height: 1.9;
    }
    .auth__types {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 28px 0 36px;
      padding: 0;
      list-style: none;
    }
    .auth__types li {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      font-size: var(--fs-sm);
      color: #fff;
    }
    .auth__types i {
      color: var(--c-primary-300);
    }
    .auth__card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px;
      border-radius: var(--r-lg);
      background: rgba(255, 255, 255, 0.96);
      color: var(--c-text);
      box-shadow: var(--sh-lg);
      animation: bob 4s ease-in-out infinite;
    }
    .auth__card div {
      flex: 1;
    }
    .auth__card strong,
    .auth__card small {
      display: block;
    }
    .auth__card small {
      color: var(--c-muted);
    }
    .auth__card-icon {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: var(--c-primary-600);
      color: #fff;
    }
    .auth__main {
      display: grid;
      place-items: center;
      padding: 40px 24px;
    }
    .auth__panel {
      width: 100%;
      max-width: 420px;
      animation: ui-fade-up 0.5s var(--ease-out) backwards;
    }
    @keyframes float {
      to {
        transform: translate(60px, 80px);
      }
    }
    @keyframes bob {
      50% {
        transform: translateY(-6px);
      }
    }
    @media (max-width: 900px) {
      .auth {
        grid-template-columns: 1fr;
      }
      .auth__brand {
        display: none;
      }
    }
  `,
})
export class VendorAuthLayoutComponent {}
