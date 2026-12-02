import { ValidatorFn, Validators } from '@angular/forms';
import { StoreType } from '../../models/enums';

/**
 * Type-specific product fields, described as data so ONE form component renders
 * the right section for each store type.
 * `api` = multipart field name (PascalCase); `key` = DTO/control name (camelCase).
 */
export interface ExtraField {
  key: string;
  api: string;
  label: string;
  kind: 'number' | 'text' | 'bool';
  default: string | number | boolean | null;
  validators?: ValidatorFn[];
  suffix?: string;
  /** Suggestions for free-text fields (datalist). */
  options?: string[];
  hint?: string;
  icon?: string;
}

const barcode: ExtraField = {
  key: 'barcode',
  api: 'Barcode',
  label: 'الباركود',
  kind: 'text',
  default: '',
  validators: [Validators.maxLength(100)],
};

const stock: ExtraField = {
  key: 'stockQuantity',
  api: 'StockQuantity',
  label: 'الكمية المتاحة في المخزون',
  kind: 'number',
  default: 0,
  validators: [Validators.required, Validators.min(0)],
  hint: 'تقل تلقائيًا مع كل طلب وتعود عند إلغاء أو رفض الطلب',
};

const maxOrder: ExtraField = {
  key: 'maxOrderLimit',
  api: 'MaxOrderLimit',
  label: 'أقصى كمية في الطلب الواحد',
  kind: 'number',
  default: null,
  validators: [Validators.min(1), Validators.max(10000)],
  hint: 'اتركه فارغًا لعدم التحديد',
};

export const EXTRA_FIELDS: Record<
  StoreType,
  { title: string; icon: string; fields: ExtraField[] }
> = {
  Restaurant: {
    title: 'تفاصيل الوجبة',
    icon: 'fa-utensils',
    fields: [
      {
        key: 'preparationTimeMinutes',
        api: 'PreparationTimeMinutes',
        label: 'وقت التحضير',
        kind: 'number',
        default: 15,
        suffix: 'دقيقة',
        validators: [Validators.required, Validators.min(0), Validators.max(600)],
      },
      {
        key: 'calories',
        api: 'Calories',
        label: 'السعرات الحرارية',
        kind: 'number',
        default: null,
        suffix: 'سعر',
        validators: [Validators.min(0), Validators.max(20000)],
      },
      { key: 'isSpicy', api: 'IsSpicy', label: 'حار 🌶️', kind: 'bool', default: false },
      { key: 'isVegetarian', api: 'IsVegetarian', label: 'نباتي 🌱', kind: 'bool', default: false },
    ],
  },
  Supermarket: {
    title: 'تفاصيل المنتج والمخزون',
    icon: 'fa-basket-shopping',
    fields: [
      {
        key: 'brand',
        api: 'Brand',
        label: 'الماركة',
        kind: 'text',
        default: '',
        validators: [Validators.maxLength(150)],
      },
      {
        key: 'unit',
        api: 'Unit',
        label: 'وحدة البيع',
        kind: 'text',
        default: '',
        options: ['كيلو', 'قطعة', 'عبوة', 'لتر', 'كرتونة'],
        validators: [Validators.maxLength(50)],
      },
      barcode,
      stock,
      maxOrder,
    ],
  },
  Pharmacy: {
    title: 'تفاصيل الدواء والمخزون',
    icon: 'fa-prescription-bottle-medical',
    fields: [
      {
        key: 'activeIngredient',
        api: 'ActiveIngredient',
        label: 'المادة الفعالة',
        kind: 'text',
        default: '',
        validators: [Validators.maxLength(300)],
      },
      {
        key: 'manufacturer',
        api: 'Manufacturer',
        label: 'الشركة المصنعة',
        kind: 'text',
        default: '',
        validators: [Validators.maxLength(200)],
      },
      {
        key: 'dosageForm',
        api: 'DosageForm',
        label: 'الشكل الدوائي',
        kind: 'text',
        default: '',
        options: ['أقراص', 'كبسولات', 'شراب', 'كريم', 'نقط', 'حقن', 'بخاخ'],
        validators: [Validators.maxLength(100)],
      },
      barcode,
      stock,
      maxOrder,
      {
        key: 'requiresPrescription',
        api: 'RequiresPrescription',
        label: 'يتطلب روشتة طبية',
        kind: 'bool',
        default: false,
      },
    ],
  },
};
