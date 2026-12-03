import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { remoteData } from '../../../core/data/remote-data';
import { ApiError } from '../../../core/http/api-error';
import { ModalComponent } from '../../../shared/ui/modal/modal.component';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { applyServerErrors, errorOf } from '../../../shared/forms/form-errors';
import { TalabatStoresService } from '../../data-access/talabat-stores.service';
import {
  bySortOrder,
  MainCategoryDto,
  StoreDto,
  StoreFormValue,
  SubCategoryRefDto,
} from '../../models/talabat.models';
import { ImagePickerComponent } from '../../shared/image-picker.component';

/** The server accepts at most 20 sub categories per store. */
const MAX_SUBS = 20;

/**
 * Create (store = null) or edit a store.
 * Create: pick a main category (cards), then any of its sub categories (chips).
 * Edit: the main category is read-only; the sub categories are a full replace.
 */
@Component({
  selector: 'app-store-form-dialog',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule, ModalComponent, ImagePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [title]="store() ? 'تعديل بيانات المحل' : 'إضافة محل جديد'"
      size="lg"
      [dismissible]="!saving()"
      (closed)="closed.emit()"
    >
      <form id="store-form" class="ui-stack" [formGroup]="form" (ngSubmit)="save()">
        <!-- Main category -->
        <fieldset class="cats" [disabled]="!!store()">
          <legend class="ui-field__label">
            قسم المحل <span class="req">*</span>
            @if (store()) {
              <small class="ui-muted">(لا يمكن تغيير القسم بعد الإنشاء)</small>
            }
          </legend>

          @if (store()) {
            <div class="cats__grid cats__grid--single">
              <div class="cat is-selected">
                <ng-container
                  *ngTemplateOutlet="
                    catBody;
                    context: {
                      name: category()?.nameAr ?? store()!.mainCategoryName ?? '—',
                      image: category()?.imageUrl,
                    }
                  "
                />
              </div>
            </div>
          } @else if (categories.error()) {
            <div class="ui-callout ui-callout--danger">
              <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
              <span>{{ categories.error() }}</span>
              <button
                type="button"
                class="ui-btn ui-btn--ghost ui-btn--sm"
                (click)="categories.reload()"
              >
                إعادة المحاولة
              </button>
            </div>
          } @else if (categories.loading() && !categories.value()) {
            <div class="cats__grid">
              @for (i of [1, 2, 3]; track i) {
                <span class="ui-skeleton" style="--h: 120px; border-radius: 16px"></span>
              }
            </div>
          } @else if (!activeCategories().length) {
            <div class="ui-callout ui-callout--warning">
              <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              لا توجد أقسام متاحة حاليًا لإنشاء محل. حاول لاحقًا.
            </div>
          } @else {
            <div class="cats__grid">
              @for (c of activeCategories(); track c.id) {
                <label class="cat" [class.is-selected]="mainId() === c.id">
                  <input type="radio" formControlName="mainCategoryId" [value]="c.id" />
                  <ng-container
                    *ngTemplateOutlet="catBody; context: { name: c.nameAr, image: c.imageUrl }"
                  />
                </label>
              }
            </div>
          }
          @if (errorOf(form.controls.mainCategoryId); as e) {
            <span class="ui-field__error">{{ e }}</span>
          }
        </fieldset>

        <ng-template #catBody let-name="name" let-image="image">
          <span class="cat__img">
            @if (image) {
              <img [src]="image" alt="" loading="lazy" />
            } @else {
              <i class="fa-solid fa-layer-group" aria-hidden="true"></i>
            }
          </span>
          <strong class="cat__name">{{ name }}</strong>
        </ng-template>

        <!-- Sub categories -->
        @if (category(); as c) {
          <div class="ui-field">
            <span class="ui-field__label" id="subs-label">الأقسام الفرعية</span>
            @if (subOptions().length) {
              <div class="subs" role="group" aria-labelledby="subs-label">
                @for (sub of subOptions(); track sub.id) {
                  @let on = isSelected(sub.id);
                  <button
                    type="button"
                    class="sub"
                    [class.is-on]="on"
                    [attr.aria-pressed]="on"
                    [disabled]="!on && atLimit()"
                    (click)="toggleSub(sub.id)"
                  >
                    @if (on) {
                      <i class="fa-solid fa-check" aria-hidden="true"></i>
                    }
                    {{ sub.nameAr }}
                  </button>
                }
              </div>
              @if (subsError()) {
                <span class="ui-field__error">{{ subsError() }}</span>
              } @else {
                <span class="ui-field__hint">
                  اختياري — اختر ما يناسب محلك ليسهل على العملاء الوصول إليه (<span
                    class="ui-num"
                    >{{ selectedSubs().length }}</span
                  >/{{ maxSubs }})
                </span>
              }
            } @else {
              <span class="ui-field__hint">لا توجد أقسام فرعية في «{{ c.nameAr }}».</span>
            }
            @if (droppedSubs().length) {
              <div class="ui-callout ui-callout--warning dropped">
                <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
                <span>
                  هذه الأقسام لم تعد متاحة وستُزال عند الحفظ:
                  <b>{{ droppedNames() }}</b>
                </span>
              </div>
            }
          </div>
        }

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
    .cats {
      border: 0;
      padding: 0;
      margin: 0;
      min-width: 0;
    }
    .cats legend {
      margin-bottom: 8px;
    }
    .cats__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 10px;
    }
    .cats__grid--single {
      grid-template-columns: minmax(140px, 200px);
    }
    .cat {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 10px 8px 12px;
      border: 2px solid var(--c-border);
      border-radius: var(--r-lg);
      cursor: pointer;
      text-align: center;
      transition: all var(--t-base) var(--ease-out);
    }
    .cat input {
      position: absolute;
      opacity: 0;
    }
    .cat:hover {
      border-color: var(--c-primary-200);
      transform: translateY(-2px);
    }
    .cat.is-selected {
      border-color: var(--c-primary-600);
      background: var(--c-primary-50);
      box-shadow: var(--sh-focus);
    }
    .cat:has(input:focus-visible) {
      box-shadow: var(--sh-focus);
    }
    .cat__img {
      display: grid;
      place-items: center;
      width: 100%;
      aspect-ratio: 16 / 10;
      border-radius: 10px;
      overflow: hidden;
      background: var(--c-surface-2);
      color: var(--c-primary-600);
      font-size: 1.6rem;
    }
    .cat__img img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cat__name {
      font-size: var(--fs-sm);
    }
    .cats:disabled .cat {
      cursor: default;
      transform: none;
    }
    .subs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .sub {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border: 1px solid var(--c-border);
      border-radius: var(--r-full);
      background: var(--c-surface);
      color: var(--c-text-2);
      font: inherit;
      font-size: var(--fs-sm);
      font-weight: 600;
      cursor: pointer;
      transition: all var(--t-base) var(--ease-out);
    }
    .sub:hover:not(:disabled) {
      border-color: var(--c-primary-400);
    }
    .sub.is-on {
      border-color: var(--c-primary-600);
      background: var(--c-primary-600);
      color: #fff;
    }
    .sub:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .dropped {
      margin-top: 8px;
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
    }
  `,
})
export class StoreFormDialogComponent implements OnInit {
  private readonly api = inject(TalabatStoresService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly store = input<StoreDto | null>(null);
  /** Edit mode: the store's main category (from the store details endpoint). */
  readonly mainCategory = input<MainCategoryDto | null>(null);
  readonly saved = output<StoreDto>();
  readonly closed = output<void>();

  protected readonly maxSubs = MAX_SUBS;
  protected readonly errorOf = errorOf;
  protected readonly saving = signal(false);
  /** Server-side errors shown under the matching field. */
  protected readonly logoError = signal<string | null>(null);
  protected readonly coverError = signal<string | null>(null);
  protected readonly subsError = signal<string | null>(null);
  protected logo: File | null = null;
  protected cover: File | null = null;

  protected readonly form = inject(NonNullableFormBuilder).group({
    mainCategoryId: [null as number | null, Validators.required],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(1000)],
  });

  /** Active main categories, loaded only when needed (create, or edit without details). */
  protected readonly categories = remoteData(() => this.api.mainCategories(), {
    immediate: false,
  });
  protected readonly activeCategories = computed(() =>
    (this.categories.value() ?? []).filter((c) => c.isActive !== false),
  );

  protected readonly mainId = toSignal(this.form.controls.mainCategoryId.valueChanges, {
    initialValue: null,
  });

  /** The chosen main category (create) or the store's own (edit). */
  protected readonly category = computed<MainCategoryDto | null>(() => {
    const store = this.store();
    const id = store ? store.mainCategoryId : this.mainId();
    if (store && this.mainCategory()) return this.mainCategory();
    return (this.categories.value() ?? []).find((c) => c.id === id) ?? null;
  });

  /** Sub categories the owner can pick: the active ones of the main category. */
  protected readonly subOptions = computed(() =>
    [...(this.category()?.subCategories ?? [])]
      .filter((s) => s.isActive !== false)
      .sort(bySortOrder),
  );

  protected readonly selectedSubs = signal<number[]>([]);
  protected readonly atLimit = computed(() => this.selectedSubs().length >= MAX_SUBS);

  /**
   * The store's current sub categories that can no longer be chosen (deactivated
   * or set by the admin): the server rejects them from the owner, so they are
   * dropped on save — and the owner is told.
   */
  protected readonly droppedSubs = computed<SubCategoryRefDto[]>(() => {
    const store = this.store();
    if (!store || !this.category()) return [];
    const allowed = new Set(this.subOptions().map((s) => s.id));
    return (store.subCategories ?? []).filter((s) => !allowed.has(s.id));
  });
  protected readonly droppedNames = computed(() =>
    this.droppedSubs()
      .map((s) => s.nameAr)
      .join('، '),
  );

  constructor() {
    // A different main category has different sub categories.
    this.form.controls.mainCategoryId.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (!this.store()) this.selectedSubs.set([]);
      this.subsError.set(null);
    });
  }

  ngOnInit(): void {
    const store = this.store();
    if (store) {
      this.form.setValue({
        mainCategoryId: store.mainCategoryId,
        name: store.name,
        description: store.description ?? '',
      });
      this.selectedSubs.set((store.subCategories ?? []).map((s) => s.id));
    }
    if (!store || !this.mainCategory()) this.categories.reload();
  }

  protected isSelected(id: number): boolean {
    return this.selectedSubs().includes(id);
  }

  protected toggleSub(id: number): void {
    this.subsError.set(null);
    this.selectedSubs.update((ids) => {
      if (ids.includes(id)) return ids.filter((x) => x !== id);
      return ids.length >= MAX_SUBS ? ids : [...ids, id];
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { mainCategoryId, name, description } = this.form.getRawValue();
    // Only ids of the current main category that can still be chosen.
    const allowed = new Set(this.subOptions().map((s) => s.id));
    const subCategoryIds = this.category()
      ? this.selectedSubs().filter((id) => allowed.has(id))
      : this.selectedSubs();

    const value: StoreFormValue = {
      mainCategoryId: mainCategoryId!,
      subCategoryIds,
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
          let inline = false;
          if (err instanceof ApiError) {
            const fe = err.fieldErrors;
            this.logoError.set(fe['logo'] ?? null);
            this.coverError.set(fe['cover'] ?? null);
            this.subsError.set(fe['subCategoryIds'] ?? null);
            inline = !!(fe['logo'] || fe['cover'] || fe['subCategoryIds']);
          }
          const applied = applyServerErrors(this.form, err);
          // The server's message is always shown, unless a field already shows it.
          if (!applied && !inline) this.toast.error(err.message);
        },
      });
  }
}
