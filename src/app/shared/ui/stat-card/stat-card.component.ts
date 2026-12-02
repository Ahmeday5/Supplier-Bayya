import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CountFormat, CountUpDirective } from '../count-up/count-up.directive';

export type StatTone = 'blue' | 'green' | 'orange' | 'red' | 'teal' | 'violet' | 'dark';

/**
 * KPI card with an animated number. Becomes a link when `link` is set.
 *   <app-stat-card label="المناطق" icon="fa-map" [value]="12" tone="blue" />
 */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, CountUpDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #body>
      <span class="stat__icon"><i class="fa-solid {{ icon() }}" aria-hidden="true"></i></span>
      <div class="stat__text">
        <span class="stat__label">{{ label() }}</span>
        @if (value() === null || value() === undefined) {
          <span class="ui-skeleton" style="--w: 70px; --h: 22px; margin-top: 4px"></span>
        } @else {
          <strong
            class="stat__value ui-num"
            [appCountUp]="value()"
            [countFormat]="format()"
          ></strong>
        }
        @if (hint()) {
          <span class="stat__hint">{{ hint() }}</span>
        }
      </div>
      @if (link()) {
        <i class="fa-solid fa-arrow-left stat__go" aria-hidden="true"></i>
      }
    </ng-template>

    @if (link(); as url) {
      <a class="stat stat--{{ tone() }} is-link" [routerLink]="url" [queryParams]="queryParams()">
        <ng-container *ngTemplateOutlet="body" />
      </a>
    } @else {
      <div class="stat stat--{{ tone() }}">
        <ng-container *ngTemplateOutlet="body" />
      </div>
    }
  `,
  styleUrl: './stat-card.component.scss',
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input<number | null | undefined>(null);
  readonly icon = input('fa-chart-simple');
  readonly tone = input<StatTone>('blue');
  readonly format = input<CountFormat>('int');
  readonly hint = input('');
  readonly link = input<string | null>(null);
  readonly queryParams = input<Record<string, string | number> | null>(null);
}
