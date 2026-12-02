import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError } from '../../../core/http/api-error';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { applyServerErrors, errorOf } from '../../../shared/forms/form-errors';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import { STORE_TYPE_LIST, STORE_TYPES, StoreType } from '../../models/enums';
import { StoreDto } from '../../models/talabat.models';
import { ImagePickerComponent } from '../../shared/image-picker.component';

/** Create (store = null) or edit a store. */
@Component({
  selector: 'app-store-form-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, ImagePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [title]="store() ? 'تعديل بيانات المحل' : 'إضافة محل جديد'"
      size="lg"
      [dismissible]="!saving()"
      (closed)="closed.emit()"
    >
      <form id="store-form" class="ui-stack" [formGroup]="form" (ngSubmit)="save()">
        <fieldset class="types" [disabled]="!!store()">
          <legend class="ui-field__label">
            نوع المحل <span class="req">*</span>
            @if (store()) {
              <small class="ui-muted">(لا يمكن تغيير النوع بعد الإنشاء)</small>
            }
          </legend>
          <div class="types__grid">
            @for (type of types; track type) {
              @let meta = STORE_TYPES[type];
              <label class="type" [class.is-selected]="form.controls.storeType.value === type">
                <input type="radio" formControlName="storeType" [value]="type" />
                <span class="type__icon"
                  ><i class="fa-solid {{ meta.icon }}" aria-hidden="true"></i
                ></span>
                <strong>{{ meta.label }}</strong>
              </label>
            }
          </div>
          @if (errorOf(form.controls.storeType); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </fieldset>

        <div class="ui-field">
          <label class="ui-field__label" for="store-name"
            >اسم المحل <span class="req">*</span></label
          >
          <input id="store-name" class="ui-input" formControlName="name" maxlength="200" />
          @if (errorOf(form.controls.name); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </div>

        <div class="ui-field">
          <label class="ui-field__label" for="store-desc">وصف مختصر</label>
          <textarea
            id="store-desc"
            class="ui-textarea"
            formControlName="description"
            maxlength="1000"
            placeholder="مثال: أشهى المشويات الشرقية منذ ١٩٩٠"
          ></textarea>
          <span class="ui-field__hint">{{ form.controls.description.value.length }}/1000</span>
        </div>

        <div class="images">
          <app-image-picker
            label="الشعار (لوجو)"
            [currentUrl]="store()?.logoUrl"
            [serverError]="logoError()"
            (fileChange)="logo = $event; logoError.set(null)"
          />
          <app-image-picker
            label="صورة الغلاف"
            shape="wide"
            [currentUrl]="store()?.coverUrl"
            [serverError]="coverError()"
            (fileChange)="cover = $event; coverError.set(null)"
          />
        </div>

        @if (!store()) {
          <div class="ui-callout">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
            المحل الجديد يحتاج موافقة الإدارة قبل ظهوره للعملاء، ولازم تضيف له فرعًا واحدًا على الأقل.
          </div>
        }
      </form>

      <div modal-footer class="ui-row">
        <button
          type="button"
          class="ui-btn ui-btn--ghost"
          [disabled]="saving()"
          (click)="closed.emit()"
        >
          إلغاء
        </button>
        <button
          type="submit"
          form="store-form"
          class="ui-btn ui-btn--primary"
          [class.is-loading]="saving()"
        >
          <i class="fa-solid fa-check" aria-hidden="true"></i>
          {{ store() ? 'حفظ التعديلات' : 'إنشاء المحل' }}
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .types {
      border: 0;
      padding: 0;
      margin: 0;
    }
    .types legend {
      margin-bottom: 8px;
    }
    .types__grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .type {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 16px 8px;
      border: 2px solid var(--c-border);
      border-radius: var(--r-lg);
      cursor: pointer;
      transition: all var(--t-base) var(--ease-out);
    }
    .type input {
      position: absolute;
      opacity: 0;
    }
    .type:hover {
      border-color: var(--c-primary-200);
      transform: translateY(-2px);
    }
    .type.is-selected {
      border-color: var(--c-primary-600);
      background: var(--c-primary-50);
      box-shadow: var(--sh-focus);
    }
    .type:has(input:focus-visible) {
      box-shadow: var(--sh-focus);
    }
    .type__icon {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--c-surface-2);
      color: var(--c-primary-600);
      font-size: 1.2rem;
    }
    .type.is-selected .type__icon {
      background: var(--c-primary-600);
      color: #fff;
    }
    .types:disabled .type:not(.is-selected) {
      opacity: 0.4;
    }
    .types:disabled .type {
      cursor: not-allowed;
      transform: none;
    }
    .images {
      display: grid;
      grid-template-columns: 180px 1fr;
      gap: 16px;
    }
    @media (max-width: 576px) {
      .images {
        grid-template-columns: 1fr;
      }
      .types__grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class StoreFormDialogComponent implements OnInit {
  private readonly api = inject(TalabatStoresService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly store = input<StoreDto | null>(null);
  readonly saved = output<StoreDto>();
  readonly closed = output<void>();

  protected readonly types = STORE_TYPE_LIST;
  protected readonly STORE_TYPES = STORE_TYPES;
  protected readonly errorOf = errorOf;
  protected readonly saving = signal(false);
  /** Server-side image errors, shown under the matching picker. */
  protected readonly logoError = signal<string | null>(null);
  protected readonly coverError = signal<string | null>(null);
  protected logo: File | null = null;
  protected cover: File | null = null;

  protected readonly form = inject(NonNullableFormBuilder).group({
    storeType: ['' as StoreType | '', Validators.required],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    const store = this.store();
    if (store) {
      this.form.setValue({
        storeType: store.storeType,
        name: store.name,
        description: store.description ?? '',
      });
    }
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { storeType, name, description } = this.form.getRawValue();
    const value = {
      storeType: storeType as StoreType,
      name: name.trim(),
      description: description.trim(),
      logo: this.logo,
      cover: this.cover,
    };
    const store = this.store();
    const request = store ? this.api.update(store.id, value) : this.api.create(value);

    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.toast.success(
            store ? 'تم حفظ بيانات المحل' : 'تم إنشاء المحل، في انتظار موافقة الإدارة',
          );
          this.saved.emit(result);
        },
        error: (err) => {
          if (err instanceof ApiError) {
            this.logoError.set(err.fieldErrors['logo'] ?? null);
            this.coverError.set(err.fieldErrors['cover'] ?? null);
          }
          if (!applyServerErrors(this.form, err)) this.toast.error(err.message);
        },
      });
  }
}
