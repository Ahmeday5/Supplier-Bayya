import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SubCategoryChipsComponent } from '../../shared/badges';
import { StoreContext } from './store-context';

interface Step {
  done: boolean;
  title: string;
  hint: string;
  link?: string;
  action?: string;
}

/** Store summary + a "ready to sell" checklist. */
@Component({
  selector: 'app-store-overview',
  standalone: true,
  imports: [RouterLink, SubCategoryChipsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ctx.store(); as store) {
      <div class="grid">
        <section class="ui-card">
          <div class="ui-card__header">
            <h3 class="ui-card__title">جاهزية المحل لاستقبال الطلبات</h3>
            <span
              class="ui-badge"
              [class.ui-badge--success]="progress() === 100"
              [class.ui-badge--primary]="progress() < 100"
            >
              <span class="ui-num">{{ progress() }}%</span>
            </span>
          </div>
          <div class="ui-card__body">
            <div
              class="bar"
              role="progressbar"
              [attr.aria-valuenow]="progress()"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span [style.width.%]="progress()"></span>
            </div>
            <ol class="steps">
              @for (step of steps(); track step.title) {
                <li [class.is-done]="step.done">
                  <span class="steps__mark">
                    <i
                      class="fa-solid"
                      [class.fa-check]="step.done"
                      [class.fa-circle]="!step.done"
                      aria-hidden="true"
                    ></i>
                  </span>
                  <div class="steps__text">
                    <strong>{{ step.title }}</strong>
                    <small>{{ step.hint }}</small>
                  </div>
                  @if (!step.done && step.link) {
                    <a class="ui-btn ui-btn--soft ui-btn--sm" [routerLink]="step.link">{{
                      step.action
                    }}</a>
                  }
                </li>
              }
            </ol>
          </div>
        </section>

        <section class="ui-card">
          <div class="ui-card__header">
            <h3 class="ui-card__title">عن المحل</h3>
          </div>
          <div class="ui-card__body">
            <dl class="ui-dl">
              <dt>القسم</dt>
              <dd>{{ ctx.mainCategory()?.nameAr ?? store.mainCategoryName ?? '—' }}</dd>
              <dt>الأقسام الفرعية</dt>
              <dd>
                @if (store.subCategories.length) {
                  <app-sub-category-chips [items]="store.subCategories" />
                } @else {
                  <span class="ui-muted">لا يوجد</span>
                }
              </dd>
              <dt>الحالة</dt>
              <dd>{{ store.isActive ? 'مفتوح' : 'مغلق' }}</dd>
              <dt>الموافقة</dt>
              <dd>{{ store.isApproved ? 'تمت الموافقة' : 'في الانتظار' }}</dd>
              <dt>الفروع</dt>
              <dd class="ui-num">{{ store.branchesCount }}</dd>
            </dl>
            <hr class="ui-divider" />
            <p class="desc">{{ store.description || 'لا يوجد وصف للمحل بعد.' }}</p>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .grid {
      display: grid;
      gap: var(--sp-4);
      grid-template-columns: 1.3fr 1fr;
    }
    @media (max-width: 1000px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
    .bar {
      height: 8px;
      border-radius: 99px;
      background: var(--c-surface-2);
      overflow: hidden;
      margin-bottom: var(--sp-4);
    }
    .bar span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--c-primary-400), var(--c-success));
      transition: width 0.8s var(--ease-out);
    }
    .steps {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .steps li {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--r-md);
      background: var(--c-surface-2);
    }
    .steps__mark {
      display: grid;
      place-items: center;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 2px solid var(--c-border-strong);
      color: transparent;
      font-size: 11px;
      flex-shrink: 0;
    }
    .steps .is-done .steps__mark {
      background: var(--c-success);
      border-color: var(--c-success);
      color: #fff;
    }
    .steps__text {
      flex: 1;
    }
    .steps__text strong,
    .steps__text small {
      display: block;
    }
    .steps__text small {
      color: var(--c-muted);
      font-size: var(--fs-xs);
    }
    .steps .is-done strong {
      color: var(--c-muted);
      text-decoration: line-through;
    }
    .desc {
      margin: 0;
      color: var(--c-text-2);
      line-height: 1.9;
      white-space: pre-line;
    }
  `,
})
export class StoreOverviewPage {
  protected readonly ctx = inject(StoreContext);

  protected readonly steps = computed<Step[]>(() => {
    const s = this.ctx.store();
    if (!s) return [];
    return [
      { done: true, title: 'إنشاء المحل', hint: 'تم إنشاء المحل ببياناته الأساسية' },
      {
        done: !!s.logoUrl,
        title: 'إضافة الشعار',
        hint: 'أضفه من زر «تعديل البيانات» بالأعلى — الشعار الواضح يجذب العملاء',
      },
      {
        done: s.branchesCount > 0,
        title: 'إضافة فرع واحد على الأقل',
        hint: 'العملاء يرون المحل فقط داخل نطاق توصيل أحد فروعه',
        link: '../branches',
        action: 'إضافة فرع',
      },
      {
        done: s.isApproved,
        title: 'موافقة الإدارة',
        hint: 'تتم مراجعة المحل من فريق بيّاع',
      },
      {
        done: s.isActive,
        title: 'فتح المحل',
        hint: 'شغّل مفتاح "المحل مفتوح" لاستقبال الطلبات',
      },
    ];
  });

  protected readonly progress = computed(() => {
    const steps = this.steps();
    return steps.length ? Math.round((steps.filter((s) => s.done).length / steps.length) * 100) : 0;
  });
}
