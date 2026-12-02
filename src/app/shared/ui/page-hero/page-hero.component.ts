import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Animated gradient header for top-level pages.
 *
 *   <app-page-hero icon="fa-box" title="منتجاتي" subtitle="...">
 *     <button hero-actions class="ui-btn ui-btn--primary">...</button>
 *     <div hero-extra>...tabs / stats...</div>
 *   </app-page-hero>
 */
@Component({
  selector: 'app-page-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="hero">
      <span class="hero__orb hero__orb--1" aria-hidden="true"></span>
      <span class="hero__orb hero__orb--2" aria-hidden="true"></span>
      <span class="hero__grid" aria-hidden="true"></span>

      <div class="hero__main">
        @if (icon()) {
          <span class="hero__icon"><i class="fa-solid {{ icon() }}" aria-hidden="true"></i></span>
        }
        <div class="hero__text">
          @if (eyebrow()) {
            <span class="hero__eyebrow">{{ eyebrow() }}</span>
          }
          <h2 class="hero__title">{{ title() }}</h2>
          @if (subtitle()) {
            <p class="hero__subtitle">{{ subtitle() }}</p>
          }
        </div>
        <div class="hero__actions"><ng-content select="[hero-actions]" /></div>
      </div>

      <div class="hero__extra"><ng-content select="[hero-extra]" /></div>
    </header>
  `,
  styleUrl: './page-hero.component.scss',
})
export class PageHeroComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('');
  readonly icon = input('');
}
