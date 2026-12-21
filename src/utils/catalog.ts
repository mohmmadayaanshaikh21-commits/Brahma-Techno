import type {
  CartItem,
  CategoryItem,
  CustomerRecord,
  Enquiry,
  EnquiryItemSnapshot,
  Product,
  ProductCategory,
  SortOption,
} from '../types';
import { normalizeIndianMobile } from './validation';

export interface FilterCatalogOptions {
  search: string;
  category: 'All' | ProductCategory;
  sortBy: SortOption;
  brand?: string;
  onlyInStock?: boolean;
}

export const DEFAULT_ADMIN_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-laptops',
    name: 'Laptops',
    description: 'Business, creator, and everyday notebooks from leading brands.',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-refurbished-laptops',
    name: 'Refurbished Laptops',
    description: 'Tested commercial and corporate refurbished laptops.',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-desktop-computers',
    name: 'Desktop Computers',
    description: 'Tower desktops, mini PCs, and monitor workstation bundles.',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-computer-accessories',
    name: 'Computer Accessories',
    description: 'USB-C hubs, docking stations, keyboards, mice, and peripherals.',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-it-solutions',
    name: 'IT Solutions',
    description: 'Bulk enterprise hardware sourcing and office computing deployments.',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

export function normalizeCategoryForDisplay(category: string): string {
  if (category === 'Desktops') return 'Desktop Computers';
  if (category === 'Accessories') return 'Computer Accessories';
  return category;
}

export function categoriesMatch(productCategory: string, filterCategory: string): boolean {
  if (filterCategory === 'All') return true;
  if (productCategory === filterCategory) return true;
  const normalizedProduct = normalizeCategoryForDisplay(productCategory);
  const normalizedFilter = normalizeCategoryForDisplay(filterCategory);
  if (normalizedProduct === normalizedFilter) return true;
  if (filterCategory === 'Laptops' && productCategory === 'Refurbished Laptops') return true;
  return false;
}

export function countProductsInCategory(products: Product[], categoryName: string): number {
  const normalizedTarget = normalizeCategoryForDisplay(categoryName).toLowerCase();
  return products.filter(
    (p) => normalizeCategoryForDisplay(p.category).toLowerCase() === normalizedTarget
  ).length;
}

export function filterAndSortProducts(
  products: Product[],
  options: FilterCatalogOptions
): Product[] {
  const query = options.search.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (!categoriesMatch(product.category, options.category)) {
      return false;
    }
    if (options.brand && options.brand !== 'All' && product.brand !== options.brand) {
      return false;
    }
    if (options.onlyInStock && product.availability !== 'In Stock') {
      return false;
    }
    if (query.length > 0) {
      const searchable = [
        product.name,
        product.brand,
        product.sku,
        product.category,
        product.shortDescription,
        product.specs.processor,
        product.specs.ram,
        product.specs.storage,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'name-asc':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        if (a.availability !== b.availability) {
          return a.availability === 'In Stock' ? -1 : 1;
        }
        return 0;
      });
      break;
  }

  return sorted;
}

export function buildEnquirySnapshots(
  cartItems: CartItem[],
  products: Product[]
): { items: EnquiryItemSnapshot[]; estimatedTotal: number } {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const items: EnquiryItemSnapshot[] = [];

  for (const cartItem of cartItems) {
    const product = productMap.get(cartItem.productId);
    if (!product || cartItem.quantity <= 0) continue;
    const effectiveUnitPrice =
      product.discountedPrice && product.discountedPrice > 0 && product.discountedPrice < product.price
        ? product.discountedPrice
        : product.price;
    const lineTotal = effectiveUnitPrice * cartItem.quantity;
    items.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      unitPrice: effectiveUnitPrice,
      quantity: cartItem.quantity,
      lineTotal,
    });
  }

  const estimatedTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, estimatedTotal };
}

export function getRelatedProducts(
  currentProduct: Product,
  allProducts: Product[],
  limit = 3
): Product[] {
  return allProducts
    .filter((p) => p.id !== currentProduct.id)
    .sort((a, b) => {
      const aSameCat = a.category === currentProduct.category ? 1 : 0;
      const bSameCat = b.category === currentProduct.category ? 1 : 0;
      if (aSameCat !== bSameCat) return bSameCat - aSameCat;
      const aSameBrand = a.brand === currentProduct.brand ? 1 : 0;
      const bSameBrand = b.brand === currentProduct.brand ? 1 : 0;
      return bSameBrand - aSameBrand;
    })
    .slice(0, limit);
}

export function computeDashboardStats(products: Product[], enquiries: Enquiry[]) {
  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.availability === 'In Stock').length;
  const outOfStockProducts = products.filter((p) => p.availability === 'Out of Stock').length;
  const totalEnquiries = enquiries.length;
  const newEnquiries = enquiries.filter((e) => e.status === 'New').length;
  const pendingEnquiries = enquiries.filter(
    (e) =>
      e.status === 'Pending' ||
      e.status === 'Follow-up Required' ||
      e.status === 'Quotation Sent'
  ).length;
  const contactedEnquiries = enquiries.filter((e) => e.status === 'Contacted').length;
  const completedEnquiries = enquiries.filter(
    (e) =>
      e.status === 'Completed' || e.status === 'Converted' || e.status === 'Closed'
  ).length;

  return {
    totalProducts,
    activeProducts,
    availableProducts: activeProducts,
    outOfStockProducts,
    totalEnquiries,
    newEnquiries,
    pendingEnquiries,
    contactedEnquiries,
    completedEnquiries,
  };
}

export function deriveCustomersFromEnquiries(enquiries: Enquiry[]): CustomerRecord[] {
  const map = new Map<string, Enquiry[]>();
  const sorted = [...enquiries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  for (const enq of sorted) {
    const normalizedPhone = normalizeIndianMobile(enq.mobileNumber || '');
    const key =
      normalizedPhone.length >= 10
        ? `phone:${normalizedPhone}`
        : enq.customerEmail?.trim()
          ? `email:${enq.customerEmail.trim().toLowerCase()}`
          : `name:${enq.customerName.trim().toLowerCase()}`;
    const existing = map.get(key) ?? [];
    existing.push(enq);
    map.set(key, existing);
  }

  const customers: CustomerRecord[] = [];
  for (const [key, list] of map.entries()) {
    const latest = list[0];
    const emailEntry = list.find((e) => e.customerEmail && e.customerEmail.trim().length > 0);
    customers.push({
      key,
      name: latest.customerName,
      phone: latest.mobileNumber,
      email: emailEntry?.customerEmail,
      totalEnquiries: list.length,
      lastEnquiryAt: latest.createdAt,
      lastEnquiryId: latest.id,
      lastStatus: latest.status,
      enquiries: list,
    });
  }

  return customers;
}
