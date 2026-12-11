export interface Product {
  id: string;
  slug: string;
  title: string;
  brand: string;
  category: string;
  subCategory?: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  stock: number;
  sku: string;
  images: string[];
  colors: string[];
  sizes: string[];
  description: string;
  specifications: Record<string, string>;
  deliveryEstimate: string;
  visualPreset?: string;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isFlashSale: boolean;
  flashSaleEndsAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon?: string;
  image?: string;
  productCount: number;
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed' | 'free_shipping';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  active: boolean;
  usageCount: number;
  expiresAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  defaultLocation?: string;
  role: 'customer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  id: string;
  userId?: string;
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  savedForLater: boolean;
  updatedAt?: unknown;
}

export interface WishlistItem {
  id: string;
  userId?: string;
  productId: string;
  addedAt?: unknown;
}

export interface OrderLineItem {
  productId: string;
  title: string;
  brand: string;
  image: string;
  visualPreset?: string;
  category: string;
  unitPrice: number;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  lineTotal: number;
}

export interface TrackingStep {
  status: string;
  label: string;
  timestamp: string;
  completed: boolean;
  location?: string;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'refunded';

export type PaymentStatus = 'pending' | 'paid' | 'cod_due' | 'refunded' | 'failed';
export type ShippingMethod = 'standard' | 'express' | 'same_day';
export type PaymentMethod = 'razorpay' | 'cod';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  items: OrderLineItem[];
  shippingAddress: {
    label: string;
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  shippingMethod: ShippingMethod;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCost: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  idempotencyKey: string;
  status: OrderStatus;
  trackingNumber: string;
  trackingSteps: TrackingStep[];
  cancelReason?: string;
  returnReason?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CheckoutSummary {
  items: OrderLineItem[];
  subtotal: number;
  discount: number;
  couponApplied: string | null;
  couponMessage?: string;
  shippingCost: number;
  tax: number;
  total: number;
  currency: string;
  stockIssues: string[];
  validationSignature: string;
}
