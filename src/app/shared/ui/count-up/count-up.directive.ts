import { DestroyRef, Directive, effect, ElementRef, inject, input } from '@angular/core';

const MONEY = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const INT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export type CountFormat = 'int' | 'money' | 'percent' | 'decimal';

function format(value: number, kind: CountFormat): string {
  switch (kind) {
    case 'money':
      return `${MONEY.format(value)} ج.م`;
    case 'percent':
      return `${INT.format(value)}%`;
    case 'decimal':
      return value.toFixed(1);
    default:
      return INT.format(value);
  }
}

/**
 * Animates a number from its previous value to the new one (ease-out, ~0.9s):
 *   <strong [appCountUp]="total()" countFormat="money"></strong>
 * Respects "reduce motion" (jumps straight to the value).
 */
@Directive({
  selector: '[appCountUp]',
  standalone: true,
})
export class CountUpDirective {
  readonly appCountUp = input<number | null | undefined>(0);
  readonly countFormat = input<CountFormat>('int');
  readonly duration = input(900);

  private readonly el = inject(ElementRef<HTMLElement>);
  private frame = 0;
  private current = 0;

  constructor() {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    effect(() => {
      const target = Number(this.appCountUp() ?? 0);
      const kind = this.countFormat();
      cancelAnimationFrame(this.frame);

      if (reduceMotion || !Number.isFinite(target)) {
        this.render(target, kind);
        return;
      }

      const from = this.current;
      const start = performance.now();
      const duration = this.duration();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        this.render(from + (target - from) * eased, kind);
        if (t < 1) this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
    });

    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  private render(value: number, kind: CountFormat): void {
    this.current = value;
    (this.el.nativeElement as HTMLElement).textContent = format(value, kind);
  }
}
