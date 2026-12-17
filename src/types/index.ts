export type ProductType = 
  | 'graphic_resource'
  | 'image'
  | 'poster'
  | 'calendar'
  | 'banner'
  | 'template' 
  | 'theme'
  | 'font' 
  | 'mockup' 
  | 'software' 
  | 'game' 
  | 'app' 
  | 'bundle' 
  | 'subscription' 
  | 'other';

export type DeliveryMethod = 'direct_upload' | 'google_drive' | 'subscription_access';

export interface ProductVersionOption {
  id: string;
  label: string; // e.g. "2024", "2025", "2026"
  downloadUrl: string; // Google Drive link for this version
  fileSize?: string; // Optional size e.g. "2.4 GB"
}

export interface ProductFileMetadata {
  name: string;
  size: number; // bytes
  mimeType: string;
  format: string; // AI, PSD, EPS, ZIP, etc.
  storagePath?: string; // Private path in Firebase Storage
  downloadUrl?: string; // Protected URL or external link
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategory?: string;
  productType: ProductType;
  subCategory?: string;
  
  // Pricing
  isFree: boolean;
  price: number; // in BDT (৳)
  comparePrice?: number; // discount comparison
  showDiscountBadge?: boolean; // toggle whether to show discount % OFF badge
  showFreeBadge?: boolean; // toggle whether to show green FREE badge on card
  
  // Media & Previews
  thumbnail: string;
  previews: string[];
  
  // File delivery
  deliveryMethod: DeliveryMethod;
  fileMetadata?: ProductFileMetadata;
  googleDriveUrl?: string; // only if deliveryMethod is google_drive
  hasMultipleVersions?: boolean; // only for software with multiple versions (e.g. Adobe 2024-2026)
  versions?: ProductVersionOption[];
  zipPassword?: string; // Optional password to extract/unzip the file (e.g. 4-digit code)
  customButtonText?: string; // e.g. 'Download Free Game', 'Download Software'
  downloadInstructions?: string; // Guidelines on how to use / extract / install the product
  subscriptionDuration?: string; // e.g. "1 Month", "6 Months", "1 Year", "Lifetime"
  subscriptionInstructions?: string; // Delivery note or credentials instructions for customer
  
  // Technical specs
  formats: string[]; // ['AI', 'EPS', 'PSD', 'PNG']
  fileSizeText?: string; // e.g. "45.2 MB"
  version?: string; // e.g. "v1.2"
  compatibility?: string; // e.g. "Photoshop CC 2020+, Illustrator"
  bundleContents?: string; // what's included in ZIP
  licenseTerms?: string; // personal / commercial terms
  
  // Metadata & Status
  tags: string[];
  isFeatured: boolean;
  isLatestArrival?: boolean;
  isTrending?: boolean;
  isPinned?: boolean;
  pinnedAt?: string;
  isNewArrival?: boolean;
  isActive: boolean;
  
  // Real stats
  downloadCount: number;
  purchaseCount: number;
  
  // SEO
  seoTitle?: string;
  seoDescription?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  icon?: string;
  isActive: boolean;
  order: number;
  formatOptions?: string[];
  compatibilityOptions?: string[];
  defaultFormats?: string[];
  defaultCompatibility?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  slug: string;
  thumbnail: string;
  price: number;
  isFree: boolean;
  formats: string[];
  deliveryMethod: DeliveryMethod;
  zipPassword?: string;
}

export type OrderPaymentStatus = 'pending' | 'verified' | 'failed' | 'cancelled' | 'refunded';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userEmail: string;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  currency: 'BDT';

  paymentStatus: OrderPaymentStatus;
  status?: string;
  hiddenByUser?: boolean;
  paymentMethod?: 'bKash' | 'Nagad' | 'Rocket' | 'bank_transfer' | 'manual' | 'free_checkout' | 'Free Download' | string;
  transactionId?: string;
  paymentNote?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DownloadEntitlement {
  id: string;
  userId: string;
  userEmail: string;
  productId: string;
  productName: string;
  productSlug: string;
  thumbnail: string;
  orderId?: string;
  isFree: boolean;
  zipPassword?: string;
  deliveryMethod?: DeliveryMethod;
  accessGrantedAt: string;
  downloadCount: number;
  lastDownloadedAt?: string;
  status: 'active' | 'revoked';
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minSubtotal?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  startDate?: string;
  expiryDate?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  userName: string;
  userEmail: string;
  rating: number; // 1 to 5
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  imageUrl: string;
  imageAlt?: string;
  isActive: boolean;
  order: number;
  placement?: 'slider' | 'side_top' | 'side_bottom_left' | 'side_bottom_right' | 'poster';
  enableHoverZoom?: boolean;
  createdAt: string;
}

export interface FooterFeatureBadge {
  id: string;
  title: string;
  subtitle: string;
  icon?: string;
}

export interface FooterLinkItem {
  id: string;
  label: string;
  url: string;
  isVisible: boolean;
}

export interface FooterColumn {
  id: string;
  title: string;
  links: FooterLinkItem[];
}

export interface SocialLink {
  id: string;
  name: string;
  url: string;
  icon: string;
  isVisible: boolean;
  order: number;
}

export interface SiteSettings {
  siteName: string;
  siteSubtitle?: string;
  siteTitle?: string;
  siteDescription: string;
  seoKeywords?: string;
  googleVerification?: string;
  allProductsImage?: string;
  heroTitlePrefix?: string;
  heroTitleHighlight?: string;
  heroSubtitle?: string;
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  bkashNumber?: string;
  nagadNumber?: string;
  currency: string;
  timezone: string;
  defaultLicensePolicy: string;
  defaultRefundPolicy: string;
  termsAndConditions: string;
  privacyPolicy: string;
  aboutText: string;
  faqList: Array<{ question: string; answer: string }>;
  socialLinks: SocialLink[];
  // Footer Customization
  footerBadges?: FooterFeatureBadge[];
  showFooterBadges?: boolean;
  footerColumns?: FooterColumn[];
  footerContactTitle?: string;
  footerCopyrightText?: string;
  footerDesignerPrefix?: string;
  footerDesignerName?: string;
  footerDesignerUrl?: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

export type AdminRole = 'owner' | 'manager' | 'viewer' | 'super_admin' | 'admin';

export interface AdminMember {
  id: string;
  uid: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  addedBy?: string;
  addedByEmail?: string;
  addedAt: string;
  status: 'active';
}

declare global {
  interface Window {
    google?: any;
  }
}


