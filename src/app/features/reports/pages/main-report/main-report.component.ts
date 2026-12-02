import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PageHeroComponent } from '../../../../shared/ui/page-hero/page-hero.component';

/** Hero + tabs for the report pages (rendered in its <router-outlet>). */
@Component({
  selector: 'app-main-report',
  standalone: true,
  imports: [RouterModule, PageHeroComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ui-page">
      <app-page-hero
        icon="fa-chart-line"
        title="التقارير"
        subtitle="حركة حسابك مع بيّاع: الكشف، الغرامات والمرتجعات."
      >
        <nav hero-extra class="tabs" aria-label="أقسام التقارير">
          @for (tab of tabs; track tab.path) {
            <a
              class="tab"
              [routerLink]="tab.path"
              routerLinkActive="is-active"
              ariaCurrentWhenActive="page"
            >
              <span class="tab__icon"
                ><i class="fa-solid {{ tab.icon }}" aria-hidden="true"></i
              ></span>
              <span>
                <strong>{{ tab.label }}</strong>
                <small>{{ tab.hint }}</small>
              </span>
            </a>
          }
        </nav>
      </app-page-hero>

      <router-outlet />
    </div>
  `,
  styles: `
    .tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    @media (max-width: 760px) {
      .tabs {
        grid-template-columns: 1fr;
      }
    }
    .tab {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: var(--r-lg);
      background: rgba(255, 255, 255, 0.07);
      color: #dbe5fb;
      text-decoration: none;
      transition: all var(--t-base) var(--ease-out);
    }
    .tab strong,
    .tab small {
      display: block;
    }
    .tab small {
      font-size: 11px;
      opacity: 0.75;
    }
    .tab__icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      transition: transform var(--t-base) var(--ease-spring);
    }
    .tab:hover {
      background: rgba(255, 255, 255, 0.13);
      transform: translateY(-2px);
    }
    .tab:hover .tab__icon {
      transform: rotate(-8deg) scale(1.08);
    }
    .tab.is-active {
      background: #fff;
      border-color: #fff;
      color: var(--c-ink-900);
      box-shadow: 0 14px 30px -12px rgba(0, 0, 0, 0.5);
    }
    .tab.is-active .tab__icon {
      background: var(--g-brand);
    }
    .tab.is-active small {
      color: var(--c-muted);
      opacity: 1;
    }
  `,
})
export class MainReportComponent {
  protected readonly tabs = [
    {
      path: 'account-statement',
      label: 'كشف الحساب',
      hint: 'كل الحركات المالية',
      icon: 'fa-file-invoice-dollar',
    },
    { path: 'penalties', label: 'الغرامات', hint: 'الغرامات المسجلة', icon: 'fa-gavel' },
    { path: 'returns', label: 'المرتجعات', hint: 'المرتجعات والاسترداد', icon: 'fa-rotate-left' },
  ];
}
