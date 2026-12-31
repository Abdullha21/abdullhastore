export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  targetCategory: string;
  imageUrl: string;
  active: boolean;
  order: number;
}

export interface Category {
  id: string;
  name: string;
  imageUrl: string;
  iconKey: string;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  discountPrice?: number;
  unit: string;
  stock: number;
  imageUrl: string;
  description: string;
  expiryDate?: string; // YYYY-MM-DD
  featured?: boolean;
  pinned?: boolean;
  supplierId?: string;
  supplierName?: string;
  createdAt?: string;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  expiryDate?: string;
  active: boolean;
  description: string;
}

export interface PaymentMethod {
  id: string;
  type: 'bangla_qr' | 'bkash' | 'nagad' | 'bank' | 'cod';
  name: string;
  accountNumber: string;
  accountName: string;
  bankName?: string;
  branchName?: string;
  instructions: string;
  qrImageUrl?: string;
  // Automatic EMVCo / Bangla QR merchant fields (no image link required)
  qrMerchantId?: string;
  qrMerchantCity?: string;
  qrAcquirerCode?: string; // e.g. Bank BIN / MFS ID / Bangla QR tag
  qrMcc?: string; // Merchant Category Code, default 5411 (grocery)
  active: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  company: string;
  products: string;
  dueAmount: number;
  notes: string;
  updatedAt: string;
}

export interface DueEntry {
  id: string;
  type: 'due' | 'paid';
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface DueCustomer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  notes?: string;
  entries: DueEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  discountPrice?: number;
  unit: string;
  imageUrl: string;
  quantity: number;
  expiryDate?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'delivering' | 'delivered' | 'cancelled';

export interface CustomerLocation {
  latitude: number;
  longitude: number;
  mapLink: string;
  capturedAt: string;
}

export interface Order {
  id: string;
  paymentLink: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  deliveryNote?: string;
  location?: CustomerLocation | null;
  items: CartItem[];
  subtotal: number;
  productSavings: number;
  couponCode?: string;
  couponDiscount: number;
  deliveryFee: number;
  total: number;
  paymentMethodId: string;
  paymentMethodName: string;
  paymentMethodType: PaymentMethod['type'];
  transactionId?: string;
  paymentStatus: 'paid_submitted' | 'cod' | 'verified';
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface SupportChat {
  id: string;
  customerName: string;
  customerPhone: string;
  lastMessage: string;
  lastSender: 'customer' | 'admin';
  unreadAdmin: number;
  updatedAt: string;
  createdAt: string;
}

export interface TrustFeature {
  title: string;
  description: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
  platform: 'facebook' | 'whatsapp' | 'instagram' | 'youtube' | 'tiktok' | 'website' | 'other';
}

export interface StoreSettings {
  storeName: string;
  storeNameEn: string;
  tagline: string;
  deliveryFee: number;
  deliveryRadiusKm: number;
  phone: string;
  address: string;
  openingHours: string;
  adminPin: string;
  adminEmail: string;
  // Editable Website Content (controlled from Admin -> Homepage Editor)
  announcementEnabled: boolean;
  announcementText: string;
  categoriesTitle: string;
  featuredTitle: string;
  featuredSubtitle: string;
  offersTitle: string;
  offersSubtitle: string;
  showTrustStrip: boolean;
  trustFeatures: TrustFeature[];
  ctaBannerTitle: string;
  ctaBannerSubtitle: string;
  ctaBannerButton: string;
  footerCopyright: string;
  brandColor: string;
  // 3-line slide-out drawer extra info & social links
  drawerNote?: string;
  email?: string;
  socialLinks?: SocialLink[];
  // Homepage Notice Popup (controlled from Admin -> Homepage Editor)
  noticeEnabled?: boolean;
  noticeTitle?: string;
  noticeMessage?: string;
  noticeImageUrl?: string;
  noticeButtonText?: string;
  noticeButtonRoute?: 'products' | 'offers' | 'track' | 'support' | 'none';
  noticeUpdatedAt?: string;
}

export interface StoreSnapshot {
  banners: Banner[];
  categories: Category[];
  products: Product[];
  discounts: DiscountCoupon[];
  paymentMethods: PaymentMethod[];
  suppliers: Supplier[];
  dues: DueCustomer[];
  orders: Order[];
  settings: StoreSettings;
}

export type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'dues'
  | 'banners'
  | 'categories'
  | 'discounts'
  | 'payments'
  | 'homepage'
  | 'suppliers'
  | 'calculator'
  | 'chats'
  | 'settings';

export type AppRoute =
  | { page: 'home' }
  | { page: 'categories' }
  | { page: 'products'; category?: string; offersOnly?: boolean; search?: string }
  | { page: 'product'; productId: string }
  | { page: 'offers' }
  | { page: 'checkout' }
  | { page: 'track' }
  | { page: 'pay'; orderId: string }
  | { page: 'support' }
  | { page: 'admin'; tab: AdminTab };
