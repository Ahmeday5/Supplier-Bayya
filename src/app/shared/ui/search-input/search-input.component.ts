import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  output,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

/**
 * Search box used by every list: debounced, trimmed, with a clear button and
 * Escape-to-clear. Bind it to URL state:
 *   <app-search-input [value]="query.value().q" (search)="query.set({ q: $event, page: 1 })" />
 */
@Component({
  selector: 'app-search-input',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="search" [class.has-value]="control.value">
      <i class="fa-solid fa-magnifying-glass search__icon" aria-hidden="true"></i>
      <input
        class="ui-input search__input"
        type="search"
        [formControl]="control"
        [placeholder]="placeholder()"
        [attr.aria-label]="placeholder()"
        (keydown.escape)="clear()"
        autocomplete="off"
      />
      @if (control.value) {
        <button type="button" class="search__clear" (click)="clear()" aria-label="مسح البحث">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 220px;
    }
    .search {
      position: relative;
    }
    .search__icon {
      position: absolute;
      top: 50%;
      inset-inline-start: 12px;
      transform: translateY(-50%);
      color: var(--c-faint);
      font-size: 0.85rem;
      pointer-events: none;
      transition: color var(--t-fast);
    }
    .search__input {
      padding-inline: 34px;
    }
    .search__input::-webkit-search-cancel-button {
      display: none;
    }
    .search:focus-within .search__icon,
    .search.has-value .search__icon {
      color: var(--c-primary-500);
    }
    .search__clear {
      position: absolute;
      top: 50%;
      inset-inline-end: 6px;
      transform: translateY(-50%);
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border: 0;
      border-radius: 50%;
      background: var(--c-surface-2);
      color: var(--c-muted);
      font-size: 0.75rem;
      cursor: pointer;
      animation: ui-fade-in var(--t-fast);
    }
    .search__clear:hover {
      background: var(--c-danger-soft);
      color: var(--c-danger);
    }
  `,
})
export class SearchInputComponent {
  readonly value = input('');
  readonly placeholder = input('بحث…');
  readonly debounce = input(350);
  /** Emits the trimmed term after the user stops typing. */
  readonly search = output<string>();

  protected readonly control = new FormControl('', { nonNullable: true });

  constructor() {
    // Follow external changes (URL, back/forward) without re-emitting.
    effect(() => {
      const value = this.value();
      untracked(() => {
        if (value !== this.control.value.trim()) this.control.setValue(value, { emitEvent: false });
      });
    });

    this.control.valueChanges
      .pipe(
        debounceTime(this.debounce()),
        map((v) => v.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((term) => this.search.emit(term));
  }

  protected clear(): void {
    this.control.setValue('');
  }
}
