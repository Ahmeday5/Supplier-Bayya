import { Routes } from '@angular/router';

/** Mounted at /products. */
export const PRODUCTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/all-product/all-product.component').then((m) => m.AllProductComponent),
    title: 'المنتجات',
  },
  {
    path: 'categories',
    loadComponent: () =>
      import('./pages/categories/categories.component').then((m) => m.CategoriesComponent),
    title: 'الفئات',
  },
  {
    path: 'categories/:categoryName',
    loadComponent: () =>
      import('./pages/products-category/products-category.component').then(
        (m) => m.ProductsCategoryComponent,
      ),
    title: 'منتجات الفئة',
  },
];
