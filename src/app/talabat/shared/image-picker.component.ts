import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_EXT = /\.(jpe?g|png|webp)$/i;
const MAX_BYTES = 5 * 1024 * 1024;

/** Client-side mirror of the server rule: jpg/jpeg/png/webp, ≤ 5 MB. */
export function validateImage(file: File): string | null {
  // Both must match: the server checks the file extension (a .jfif is image/jpeg
  // but is rejected there), so the browser applies the same rule up front.
  if (!ACCEPTED_EXT.test(file.name) || (file.type && !ACCEPTED.includes(file.type))) {
    return 'الصيغ المسموحة: JPG أو PNG أو WEBP';
  }
  if (file.size > MAX_BYTES) return 'حجم الصورة يجب ألا يزيد عن 5 ميجابايت';
  return null;
}

/**
 * Image field with live preview and drag & drop. Emits the chosen File
 * (or null when cleared). `currentUrl` shows the existing image in edit mode;
 * not choosing a new file keeps it on the server.
 */
@Component({
  selector: 'app-image-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ui-field">
      <span class="ui-field__label">{{ label() }}</span>
      <label
        class="drop"
        [class.drop--wide]="shape() === 'wide'"
        [class.is-over]="dragOver()"
        [class.has-image]="!!preview()"
        (dragover)="$event.preventDefault(); dragOver.set(true)"
        (dragleave)="dragOver.set(false)"
        (drop)="onDrop($event)"
      >
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          (change)="onSelect($event)"
        />
        @if (preview(); as src) {
          <img [src]="src" alt="" />
          <span class="drop__overlay">
            <i class="fa-solid fa-camera-rotate" aria-hidden="true"></i> تغيير الصورة
          </span>
        } @else {
          <span class="drop__empty">
            <i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i>
            <strong>اسحب الصورة هنا أو اضغط للاختيار</strong>
            <small>JPG · PNG · WEBP — حتى 5 ميجابايت</small>
          </span>
        }
      </label>
      @if (file()) {
        <button type="button" class="ui-btn ui-btn--ghost ui-btn--sm clear" (click)="clear()">
          <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
          {{ currentUrl() ? 'استرجاع الصورة الحالية' : 'إزالة الصورة' }}
        </button>
      }
      @if (error() || serverError()) {
        <span class="ui-field__error">{{ error() || serverError() }}</span>
      }
    </div>
  `,
  styles: `
    .drop {
      position: relative;
      display: grid;
      place-items: center;
      aspect-ratio: 1;
      max-width: 180px;
      border: 2px dashed var(--c-border-strong);
      border-radius: var(--r-lg);
      background: var(--c-surface-2);
      overflow: hidden;
      cursor: pointer;
      transition:
        border-color var(--t-fast),
        background var(--t-fast);
    }
    .drop--wide {
      aspect-ratio: 16 / 6;
      max-width: none;
    }
    .drop:hover,
    .drop.is-over {
      border-color: var(--c-primary-400);
      background: var(--c-primary-50);
    }
    .drop.has-image {
      border-style: solid;
    }
    .drop input {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
    }
    .drop img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .drop__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 12px;
      text-align: center;
      color: var(--c-muted);
      pointer-events: none;
    }
    .drop__empty i {
      font-size: 1.6rem;
      color: var(--c-primary-500);
    }
    .drop__empty strong {
      font-size: var(--fs-xs);
      color: var(--c-text-2);
    }
    .drop__empty small {
      font-size: 11px;
    }
    .drop__overlay {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      background: rgba(7, 13, 28, 0.55);
      color: #fff;
      font-size: var(--fs-sm);
      font-weight: 600;
      opacity: 0;
      transition: opacity var(--t-base);
      pointer-events: none;
    }
    .drop:hover .drop__overlay {
      opacity: 1;
    }
    .clear {
      align-self: flex-start;
    }
  `,
})
export class ImagePickerComponent {
  readonly label = input('الصورة');
  readonly currentUrl = input<string | null | undefined>(null);
  readonly shape = input<'square' | 'wide'>('square');
  /** Error returned by the server for this image (shown under the picker). */
  readonly serverError = input<string | null | undefined>(null);
  readonly fileChange = output<File | null>();

  protected readonly file = signal<File | null>(null);
  private readonly objectUrl = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly dragOver = signal(false);
  protected readonly preview = computed(() => this.objectUrl() ?? this.currentUrl() ?? null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revoke());
  }

  protected onSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allow re-selecting the same file
    if (file) this.accept(file);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.accept(file);
  }

  protected clear(): void {
    this.revoke();
    this.file.set(null);
    this.error.set('');
    this.fileChange.emit(null);
  }

  private accept(file: File): void {
    const problem = validateImage(file);
    if (problem) {
      this.error.set(problem);
      return;
    }
    this.revoke();
    this.error.set('');
    this.file.set(file);
    this.objectUrl.set(URL.createObjectURL(file));
    this.fileChange.emit(file);
  }

  private revoke(): void {
    const url = this.objectUrl();
    if (url) URL.revokeObjectURL(url);
    this.objectUrl.set(null);
  }
}
