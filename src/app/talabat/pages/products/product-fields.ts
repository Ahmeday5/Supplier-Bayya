import { ValidatorFn, Validators } from '@angular/forms';
import { MainCategoryDto } from '../../models/talabat.models';

/**
 * Optional product fields, described as data so ONE form component renders the
 * sections enabled by the store's main category flags.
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
  /** Marks the label as required. */
  required?: boolean;
}

export interface ExtraSection {
  key: 'food' | 'retail' | 'pharmacy' | 'stock';
  title: string;
  icon: string;
  fields: ExtraField[];
}

const barcode: ExtraField = {
  key: 'barcode',
  api: 'Barcode',
  label: 'الباركود',
  kind: 'text',
  default: '',
  validators: [Validators.maxLength(100)],
};

const FOOD: ExtraSection = {
  key: 'food',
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
      validators: [Validators.min(0), Validators.max(600)],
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
};

const RETAIL: ExtraSection = {
  key: 'retail',
  title: 'تفاصيل المنتج',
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
  ],
};

const PHARMACY_FIELDS: ExtraField[] = [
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
];

const PRESCRIPTION: ExtraField = {
  key: 'requiresPrescription',
  api: 'RequiresPrescription',
  label: 'يتطلب روشتة طبية',
  kind: 'bool',
  default: false,
};

const STOCK: ExtraSection = {
  key: 'stock',
  title: 'المخزون',
  icon: 'fa-boxes-stacked',
  fields: [
    {
      key: 'stockQuantity',
      api: 'StockQuantity',
      label: 'الكمية المتاحة في المخزون',
      kind: 'number',
      default: 0,
      required: true,
      validators: [Validators.required, Validators.min(0)],
      hint: 'تقل تلقائيًا مع كل طلب وتعود عند إلغاء أو رفض الطلب',
    },
    {
      key: 'maxOrderLimit',
      api: 'MaxOrderLimit',
      label: 'أقصى كمية في الطلب الواحد',
      kind: 'number',
      default: null,
      validators: [Validators.min(1), Validators.max(10000)],
      hint: 'اتركه فارغًا لعدم التحديد',
    },
  ],
};

/**
 * The sections a store's products have, from its main category flags.
 * Several flags can be on at once; Barcode is shown once (in the retail section,
 * or in the pharmacy one when retail is off). Fields of disabled sections are
 * never sent: the server saves them as empty anyway.
 */
export function productSections(
  category: Pick<
    MainCategoryDto,
    'hasFoodDetails' | 'hasRetailDetails' | 'hasPharmacyDetails' | 'trackStock'
  >,
): ExtraSection[] {
  const sections: ExtraSection[] = [];
  if (category.hasFoodDetails) sections.push(FOOD);
  if (category.hasRetailDetails) sections.push(RETAIL);
  if (category.hasPharmacyDetails) {
    sections.push({
      key: 'pharmacy',
      title: 'تفاصيل الدواء',
      icon: 'fa-prescription-bottle-medical',
      fields: [...PHARMACY_FIELDS, ...(category.hasRetailDetails ? [] : [barcode]), PRESCRIPTION],
    });
  }
  if (category.trackStock) sections.push(STOCK);
  return sections;
}
