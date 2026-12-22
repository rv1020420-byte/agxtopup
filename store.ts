export type UserRoleTab = 'home' | 'orders' | 'add-money' | 'wallet' | 'profile';

export type PaymentMethod = 'wallet' | 'bkash' | 'nagad';
export type ManualPaymentMethod = 'bkash' | 'nagad';
export type OrderStatus = 'pending' | 'complete' | 'cancel';
export type DepositStatus = 'pending' | 'complete' | 'cancel';
export type ProductSection = 'special' | 'topup';
export type ProductInputType = 'uid' | 'phone' | 'none';
export type DeliveryType = 'uid' | 'code';

export type LegalDocKey = 'about' | 'terms' | 'privacy' | 'refund' | 'delete';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photo: string;
  balance: number;
  ageConfirmed: boolean;
  createdAt: number;
}

export interface PackageItem {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  stockOut?: boolean;
}

export interface Product {
  id: string;
  name: string;
  badge: string;
  section: ProductSection;
  imageUrl?: string;
  artworkKey?: 'diamonds' | 'membership' | 'voucher' | 'like' | 'guild' | 'weekly-lite' | 'levelup' | 'airdrop';
  deliveryType: DeliveryType;
  inputType: ProductInputType;
  hasQty?: boolean;
  terms: string[];
  packages: PackageItem[];
}

export interface OrderRecord {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  productId: string;
  productName: string;
  packageId: string;
  packageName: string;
  deliveryType: DeliveryType;
  playerUid?: string;
  phoneNumber?: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  trxId?: string;
  status: OrderStatus;
  redeemCodes?: string[];
  rejectReason?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface DepositRecord {
  id: string;
  uid: string;
  userName: string;
  userEmail: string;
  amount: number;
  method: ManualPaymentMethod;
  trxId: string;
  status: DepositStatus;
  rejectReason?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface RecentOrderRecord {
  id: string;
  maskedName: string;
  productName: string;
  packageName: string;
  amount: number;
  status: 'complete';
  createdAt: number;
}

export interface RedeemCodeRecord {
  id: string;
  packageId: string;
  productId: string;
  code: string;
  used: boolean;
  usedByOrderId?: string;
  createdAt: number;
  usedAt?: number;
}

export interface StoreSettings {
  noticeText: string;
  bannerUrls: string[];
  tutorialYoutubeId: string;
  whatsapp: string;
  telegram: string;
  facebook: string;
  youtube: string;
  supportHours: string;
  bkashNumber: string;
  nagadNumber: string;
  minDeposit: number;
  maxDeposit: number;
}

export interface CatalogData {
  products: Product[];
  priceMap: Record<string, number>;
  updatedAt: number;
}
