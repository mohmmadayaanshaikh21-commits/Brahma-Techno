export type ProductCategory =
  | 'Laptops'
  | 'Refurbished Laptops'
  | 'Desktops'
  | 'Desktop Computers'
  | 'Accessories'
  | 'Computer Accessories'
  | 'IT Solutions'
  | (string & {});

export type AvailabilityStatus = 'In Stock' | 'Out of Stock';

export type EnquiryStatus =
  | 'New'
  | 'Pending'
  | 'Contacted'
  | 'Follow-up Required'
  | 'Quotation Sent'
  | 'Converted'
  | 'Completed'
  | 'Closed';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export interface ProductSpecs {
  processor: string;
  ram: string;
  storage: string;
  display: string;
  graphics: string;
  os: string;
  warranty: string;
  ports?: string;
  weight?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  discountedPrice?: number;
  stockQuantity?: number;
  shortDescription: string;
  fullDescription: string;
  image: string;
  additionalImages?: string[];
  images?: string[];
  availability: AvailabilityStatus;
  featured: boolean;
  isDemo?: boolean;
  specs: ProductSpecs;
  updatedAt: string;
}

export interface HeroBanner {
  id: string;
  imageUrl: string;
  eyebrow?: string;
  heading: string;
  description: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText?: string;
  secondaryButtonLink?: string;
  order: number;
  updatedAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface EnquiryItemSnapshot {
  productId: string;
  sku: string;
  name: string;
  brand: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Enquiry {
  id: string;
  customerName: string;
  mobileNumber: string;
  customerEmail?: string;
  notes?: string;
  internalNotes?: string;
  assignedOwner?: string;
  items: EnquiryItemSnapshot[];
  estimatedTotal: number;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface CustomerRecord {
  key: string;
  name: string;
  phone: string;
  email?: string;
  totalEnquiries: number;
  lastEnquiryAt: string;
  lastEnquiryId: string;
  lastStatus: EnquiryStatus;
  enquiries: Enquiry[];
}

export interface EditableOwnerInfo {
  id: 'yash' | 'ojus';
  name: string;
  displayName: string;
  initials: string;
  role: string;
  phoneDisplay: string;
  whatsappNumber: string;
}

export interface EditableBusinessInfo {
  businessName: string;
  businessType: string;
  tagline: string;
  email: string;
  address: string;
  shortLocation: string;
  owners: EditableOwnerInfo[];
  updatedAt?: string;
}

export interface AdminUser {
  name: string;
  email: string;
  role: 'admin';
}

export interface AdminSessionMeta {
  expiresAt: string;
  issuedAt: string;
  rememberMe: boolean;
  sessionHours: number;
  tokenVersion: number;
}
