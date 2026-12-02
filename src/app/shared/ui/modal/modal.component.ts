import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  Renderer2,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';

let nextModalId = 0;

/**
 * Modal dialog driven by Angular (no Bootstrap JS / manual DOM).
 * The modal is visible while it is rendered, so the parent controls it with @if:
 *
 *   @if (selectedProduct()) {
 *     <app-modal title="..." (closed)="closeModal()">
 *       ...body...
 *       <div modal-footer>...buttons...</div>
 *     </app-modal>
 *   }
 *
 * Focus moves into the dialog when it opens and returns to the trigger when it closes.
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'requestClose()' },
  template: `
    <div class="ui-modal__backdrop"></div>
    <!-- Backdrop click is a mouse shortcut; keyboard users close with Escape (host listener). -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="ui-modal__viewport" (click)="onOverlayClick($event)">
      <div
        #dialog
        class="ui-modal__dialog ui-modal__dialog--{{ size() }}"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
      >
        <header class="ui-modal__header">
          <h2 class="ui-modal__title" [id]="titleId">{{ title() }}</h2>
          <button
            type="button"
            class="ui-modal__close"
            aria-label="إغلاق"
            [disabled]="!dismissible()"
            (click)="requestClose()"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </header>
        <div class="ui-modal__body">
          <ng-content />
        </div>
        <footer class="ui-modal__footer">
          <ng-content select="[modal-footer]" />
        </footer>
      </div>
    </div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 1060;
    }
    .ui-modal__backdrop {
      position: absolute;
      inset: 0;
      background: rgba(7, 13, 28, 0.55);
      backdrop-filter: blur(3px);
      animation: ui-fade-in var(--t-base) ease both;
    }
    .ui-modal__viewport {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 16px;
      overflow-y: auto;
    }
    .ui-modal__dialog {
      width: 100%;
      max-height: calc(100vh - 32px);
      display: flex;
      flex-direction: column;
      background: var(--c-surface);
      border-radius: var(--r-xl);
      box-shadow: var(--sh-lg);
      animation: ui-scale-in var(--t-slow) var(--ease-out) both;
      outline: none;
    }
    .ui-modal__dialog--sm {
      max-width: 400px;
    }
    .ui-modal__dialog--md {
      max-width: 520px;
    }
    .ui-modal__dialog--lg {
      max-width: 780px;
    }
    .ui-modal__dialog--xl {
      max-width: 1100px;
    }
    .ui-modal__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 22px;
      border-bottom: 1px solid var(--c-border);
    }
    .ui-modal__title {
      margin: 0;
      font-size: var(--fs-md);
      font-weight: 700;
      color: var(--c-ink-900);
    }
    .ui-modal__close {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border: 0;
      border-radius: 10px;
      background: var(--c-surface-2);
      color: var(--c-muted);
      cursor: pointer;
      transition:
        background var(--t-fast),
        color var(--t-fast),
        transform var(--t-base) var(--ease-spring);
    }
    .ui-modal__close:hover:not(:disabled) {
      background: var(--c-danger-soft);
      color: var(--c-danger);
      transform: rotate(90deg);
    }
    .ui-modal__body {
      padding: 22px;
      overflow-y: auto;
    }
    .ui-modal__footer {
      display: flex;
      justify-content: flex-end;
      padding: 14px 22px;
      border-top: 1px solid var(--c-border);
      background: var(--c-surface-2);
      border-radius: 0 0 var(--r-xl) var(--r-xl);
    }
    .ui-modal__footer:empty {
      display: none;
    }
  `,
})
export class ModalComponent {
  readonly title = input<string>('');
  readonly size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  /** When false, Escape / backdrop / close button are ignored (e.g. while saving). */
  readonly dismissible = input<boolean>(true);
  readonly closed = output<void>();

  protected readonly titleId = `app-modal-title-${++nextModalId}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');

  constructor() {
    const document = inject(DOCUMENT);
    const renderer = inject(Renderer2);
    const opener = document.activeElement as HTMLElement | null;

    // Portal: render at the end of <body> so no ancestor (transform, overflow,
    // stacking context) can clip the overlay or shift its position.
    const host = inject(ElementRef).nativeElement as HTMLElement;
    renderer.appendChild(document.body, host);

    // Lock page scroll while open; restore focus to the trigger on close.
    renderer.addClass(document.body, 'modal-open');
    inject(DestroyRef).onDestroy(() => {
      // Angular only detaches the ROOT nodes of a destroyed view. When the modal is
      // nested in another component (e.g. a form dialog) it would stay orphaned in
      // <body> after being moved there — so it removes itself explicitly.
      host.remove();
      renderer.removeClass(document.body, 'modal-open');
      opener?.focus?.();
    });

    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      const firstField = dialog.querySelector<HTMLElement>(
        '.ui-modal__body input:not([type=hidden]), .ui-modal__body select, .ui-modal__body textarea',
      );
      (firstField ?? dialog).focus();
    });
  }

  protected requestClose(): void {
    if (this.dismissible()) this.closed.emit();
  }

  protected onOverlayClick(event: MouseEvent): void {
    // Only clicks on the dark overlay itself, not inside the dialog.
    if (event.target === event.currentTarget) this.requestClose();
  }
}
