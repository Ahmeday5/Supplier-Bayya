import { Product } from './models/product.model';
import { discountOf, filterProducts, ProductFilters, stockLevel } from './products-filter';

const product = (id: number, patch: Partial<Product> = {}): Product => ({
  id,
  productId: id,
  productName: `منتج ${id}`,
  supplierId: 1,
  supplierName: '',
  priceBefore: 0,
  priceNow: 10,
  quantity: 20,
  status: 'Active',
  isAvailable: true,
  maxOrderLimit: 5,
  productImageUrl: null,
  productDescription: null,
  ...patch,
});

const NONE: ProductFilters = { stock: '', min: 0, max: 0, sort: '' };

describe('products filter', () => {
  it('classifies stock levels', () => {
    expect(stockLevel(product(1))).toBe('in');
    expect(stockLevel(product(1, { quantity: 3 }))).toBe('low');
    expect(stockLevel(product(1, { quantity: 0 }))).toBe('out');
    expect(stockLevel(product(1, { isAvailable: false }))).toBe('out');
  });

  it('computes the discount only for real offers', () => {
    expect(discountOf(product(1, { priceBefore: 20, priceNow: 15 }))).toBe(25);
    expect(discountOf(product(1, { priceBefore: 0 }))).toBeNull();
    expect(discountOf(product(1, { priceBefore: 5, priceNow: 10 }))).toBeNull();
  });

  it('filters by stock and price, and sorts', () => {
    const list = [
      product(1, { priceNow: 5, quantity: 0 }),
      product(2, { priceNow: 50, quantity: 2 }),
      product(3, { priceNow: 20, priceBefore: 40 }),
    ];
    expect(filterProducts(list, { ...NONE, stock: 'out' }).map((p) => p.id)).toEqual([1]);
    expect(filterProducts(list, { ...NONE, min: 10, max: 30 }).map((p) => p.id)).toEqual([3]);
    expect(filterProducts(list, { ...NONE, sort: 'price-desc' }).map((p) => p.id)).toEqual([
      2, 3, 1,
    ]);
    expect(filterProducts(list, { ...NONE, sort: 'discount' })[0].id).toBe(3);
  });
});
