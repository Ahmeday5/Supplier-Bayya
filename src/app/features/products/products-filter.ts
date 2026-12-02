import { Product } from './models/product.model';

/** Stock level of a product: "out" (0 / unavailable), "low" (≤ 5) or "in". */
export type StockLevel = 'in' | 'low' | 'out';
export const LOW_STOCK = 5;

export function stockLevel(p: Product): StockLevel {
  if (!p.isAvailable || p.quantity <= 0) return 'out';
  return p.quantity <= LOW_STOCK ? 'low' : 'in';
}

/** Percentage off, or null when the product is not on offer. */
export function discountOf(p: Product): number | null {
  return p.priceBefore > p.priceNow
    ? Math.round(((p.priceBefore - p.priceNow) / p.priceBefore) * 100)
    : null;
}

export type ProductSort = '' | 'name' | 'price-asc' | 'price-desc' | 'stock-asc' | 'discount';

export const PRODUCT_SORTS: { value: ProductSort; label: string }[] = [
  { value: '', label: 'الترتيب الافتراضي' },
  { value: 'name', label: 'الاسم (أ-ي)' },
  { value: 'price-asc', label: 'الأقل سعرًا' },
  { value: 'price-desc', label: 'الأعلى سعرًا' },
  { value: 'stock-asc', label: 'الأقل مخزونًا' },
  { value: 'discount', label: 'الأكبر خصمًا' },
];

export const STOCK_FILTERS: { value: '' | StockLevel; label: string }[] = [
  { value: '', label: 'كل المخزون' },
  { value: 'in', label: 'متوفر' },
  { value: 'low', label: `مخزون منخفض (≤ ${LOW_STOCK})` },
  { value: 'out', label: 'نفد' },
];

export interface ProductFilters {
  stock: '' | StockLevel;
  min: number;
  max: number;
  sort: ProductSort;
}

/** Client-side filters on top of the API's tab + name search. */
export function filterProducts(products: readonly Product[], f: ProductFilters): Product[] {
  const result = products.filter((p) => {
    if (f.stock && stockLevel(p) !== f.stock) return false;
    if (f.min && p.priceNow < f.min) return false;
    if (f.max && p.priceNow > f.max) return false;
    return true;
  });

  switch (f.sort) {
    case 'name':
      return result.sort((a, b) => a.productName.localeCompare(b.productName, 'ar'));
    case 'price-asc':
      return result.sort((a, b) => a.priceNow - b.priceNow);
    case 'price-desc':
      return result.sort((a, b) => b.priceNow - a.priceNow);
    case 'stock-asc':
      return result.sort((a, b) => a.quantity - b.quantity);
    case 'discount':
      return result.sort((a, b) => (discountOf(b) ?? 0) - (discountOf(a) ?? 0));
    default:
      return result;
  }
}
