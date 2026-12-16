export type ProductCategory = 'watch' | 'perfume' | 'accessory';

export type GenderTarget = 'Caballero' | 'Dama' | 'Unisex' | 'General';

export interface OlfactoryNotes {
  family: string;
  top: string;
  heart: string;
  base: string;
}

export interface Product {
  id: string;
  category: ProductCategory;
  name: string;
  brand: string;
  gender: GenderTarget;
  price: number;
  stock: number;
  available: boolean;
  image: string;
  images: string[];
  description: string;
  styles: string[];
  isNew?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
  isOffer?: boolean;
  // Watch specific
  collection?: string;
  model?: string;
  watchType?: string;
  material?: string;
  color?: string;
  strap?: string;
  features?: string;
  // Perfume specific
  concentration?: string;
  ml?: string;
  segment?: string;
  isSet?: boolean;
  isMini?: boolean;
  olfactory?: OlfactoryNotes;
  // Admin-only fields (stripped from public storefront responses)
  adminReferencePrice?: number | null;
  priceSource?: string | null;
  acquisitionCost?: number | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  quantity: number;
  image: string;
}

export type OrderStatus =
  | 'Pendiente'
  | 'Confirmado'
  | 'Enviado'
  | 'Entregado'
  | 'Cancelado';

export type PaymentStatus =
  | 'Pendiente de pago'
  | 'En verificación'
  | 'Pagado'
  | 'Contra entrega';

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  department: string;
  city: string;
  address: string;
  paymentMethod: string;
  paymentProvider?: 'stripe' | 'transferencia' | 'contra_entrega' | 'coordinar';
  paymentStatus: PaymentStatus;
  transactionRef?: string;
  receiptUrl?: string;
  stripeSessionId?: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  instructions: string;
  enabled: boolean;
}

export interface BankAccountConfig {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  accountType: string;
  enabled: boolean;
}

export interface StoreSettings {
  storeName: string;
  slogan: string;
  country: string;
  currency: string;
  whatsappNumber: string;
  contactEmail: string;
  contactAddress: string;
  businessHours: string;
  shippingCoverage: string;
  shippingPolicy: string;
  returnPolicy: string;
  defaultShippingCost: number;
  freeShippingThreshold: number;
  paymentMethods: PaymentMethodConfig[];
  bankAccounts: BankAccountConfig[];
  managedBrands: string[];
  managedCategories: string[];
}

export interface CatalogMeta {
  totalWatches: number;
  totalPerfumes: number;
  totalAccessories: number;
  watchBrands: { name: string; count: number }[];
  watchCollections: { name: string; count: number }[];
  perfumeBrands: { name: string; count: number }[];
  perfumeSegments: string[];
  perfumeConcentrations: string[];
  perfumePresentations: string[];
  watchColors: string[];
  watchMaterials: string[];
  watchTypes: string[];
  watchStyles: string[];
  priceRange: { min: number; max: number };
}
