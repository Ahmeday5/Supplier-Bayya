import { OrderStatus, PaymentMethod, StoreType } from './enums';

// ── Envelope ──────────────────────────────────────────────
/** Every Talabat endpoint answers `{ message, data }`; toggle/delete answer `{ message }`. */
export interface ApiEnvelope<T> {
  message?: string;
  data: T;
}

export interface MessageResponse {
  message?: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

// ── Vendor ────────────────────────────────────────────────
export interface VendorDto {
  id: number;
  fullName: string;
  phoneNumber: string;
  email?: string;
  isActive: boolean;
  createdAt: string;
  storesCount: number;
  token?: string;
}

export interface VendorRegisterBody {
  fullName: string;
  phoneNumber: string;
  email?: string;
}

export interface VendorStatsDto {
  storesCount: number;
  branchesCount: number;
  productsCount: number;
  pendingOrders: number;
  activeOrders: number;
  todayOrders: number;
  todayRevenue: number;
  monthRevenue: number;
}

// ── Stores ────────────────────────────────────────────────
export interface StoreDto {
  id: number;
  vendorId: number;
  vendorName?: string;
  storeType: StoreType;
  name: string;
  description?: string;
  logoUrl?: string;
  coverUrl?: string;
  isActive: boolean;
  isApproved: boolean;
  createdAt: string;
  branchesCount: number;
}

export interface StoreFormValue {
  storeType: StoreType;
  name: string;
  description: string;
  logo: File | null;
  cover: File | null;
}

// ── Branches ──────────────────────────────────────────────
export interface UpsertBranch {
  name: string;
  address: string;
  phoneNumber?: string;
  latitude: number;
  longitude: number;
  deliveryRadiusKm: number;
  baseDeliveryFee: number;
  deliveryFeePerKm: number;
  freeDeliveryThreshold?: number | null;
  minimumOrderAmount: number;
  estimatedDeliveryMinutes: number;
  /** "HH:mm" — send both or neither (null + null = open 24h). */
  openingTime?: string | null;
  closingTime?: string | null;
  isOpen: boolean;
  isActive: boolean;
}

export interface BranchDto extends UpsertBranch {
  id: number;
  storeId: number;
}

/**
 * The full update body of an existing branch. PUT replaces EVERY field, so a quick
 * action (e.g. activate) must resend all of them; times are normalized to "HH:mm".
 */
export function toUpsertBranch(b: BranchDto, changes: Partial<UpsertBranch> = {}): UpsertBranch {
  const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : null);
  return {
    name: b.name,
    address: b.address,
    phoneNumber: b.phoneNumber ?? '',
    latitude: b.latitude,
    longitude: b.longitude,
    deliveryRadiusKm: b.deliveryRadiusKm,
    baseDeliveryFee: b.baseDeliveryFee,
    deliveryFeePerKm: b.deliveryFeePerKm,
    freeDeliveryThreshold: b.freeDeliveryThreshold ?? null,
    minimumOrderAmount: b.minimumOrderAmount,
    estimatedDeliveryMinutes: b.estimatedDeliveryMinutes,
    openingTime: hhmm(b.openingTime),
    closingTime: hhmm(b.closingTime),
    isOpen: b.isOpen,
    isActive: b.isActive,
    ...changes,
  };
}

// ── Products ──────────────────────────────────────────────
export interface ProductDto {
  id: number;
  storeId: number;
  name: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  price: number;
  priceBefore?: number;
  hasOffer: boolean;
  isAvailable: boolean;
}

export interface RestaurantProductDto extends ProductDto {
  preparationTimeMinutes: number;
  calories?: number;
  isSpicy: boolean;
  isVegetarian: boolean;
}

export interface SupermarketProductDto extends ProductDto {
  brand?: string;
  barcode?: string;
  unit?: string;
  stockQuantity: number;
  maxOrderLimit?: number;
}

export interface PharmacyProductDto extends ProductDto {
  activeIngredient?: string;
  manufacturer?: string;
  dosageForm?: string;
  barcode?: string;
  requiresPrescription: boolean;
  stockQuantity: number;
  maxOrderLimit?: number;
}

/** Any product row (the shape depends on the store type). */
export type AnyProduct = ProductDto &
  Partial<RestaurantProductDto & SupermarketProductDto & PharmacyProductDto>;

export interface ProductFilters {
  category?: string;
  search?: string;
  isAvailable?: boolean | null;
  page: number;
  pageSize: number;
}

// ── Orders ────────────────────────────────────────────────
export interface OrderItemDto {
  id: number;
  productId: number;
  productName: string;
  productImageUrl?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  notes?: string;
}

export interface OrderDto {
  id: number;
  storeId: number;
  storeName: string;
  storeLogoUrl?: string;
  branchId: number;
  branchName: string;
  storeType: StoreType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  distanceKm: number;
  subTotal: number;
  deliveryFee: number;
  total: number;
  notes?: string;
  prescriptionImageUrl?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt?: string;
  /** The Talabat customer (a separate `TalabatClient` account, not the supplier-side Buyer). */
  clientId: number;
  clientName?: string;
  clientPhone?: string;
  items: OrderItemDto[];
}

export interface OrderFilters {
  storeId?: number | null;
  branchId?: number | null;
  status?: OrderStatus | null;
  page: number;
  pageSize: number;
}
