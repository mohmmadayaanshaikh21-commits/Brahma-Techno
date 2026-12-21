import test from 'node:test';
import assert from 'node:assert/strict';
import { formatINR } from './formatters';
import {
  normalizeIndianMobile,
  validateIndianMobile,
  validateCustomerName,
  validateProductForm,
} from './validation';
import {
  buildProductWhatsAppMessage,
  buildWhatsAppEnquiryMessage,
  buildWhatsAppUrl,
} from './whatsapp';
import {
  buildEnquirySnapshots,
  categoriesMatch,
  computeDashboardStats,
  countProductsInCategory,
  deriveCustomersFromEnquiries,
  filterAndSortProducts,
} from './catalog';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_ENQUIRIES, SEED_PRODUCTS } from '../data/seedData';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import { STOREFRONT_THEME } from '../config/themeConfig';

test('formatINR formats Indian Rupees with en-IN grouping', () => {
  assert.equal(formatINR(78990), '₹78,990');
  assert.equal(formatINR(164990), '₹1,64,990');
  assert.equal(formatINR(0), '₹0');
});

test('validateIndianMobile accepts valid 10-digit numbers and rejects invalid ones', () => {
  assert.equal(normalizeIndianMobile('+91 98765 43210'), '9876543210');
  assert.equal(validateIndianMobile('9876543210').valid, true);
  assert.equal(validateIndianMobile('+91 98765 43210').valid, true);
  assert.equal(validateIndianMobile('09876543210').valid, true);
  assert.equal(validateIndianMobile('1234567890').valid, false);
  assert.equal(validateIndianMobile('98765').valid, false);
  assert.equal(validateIndianMobile('').valid, false);
});

test('validateCustomerName enforces non-empty names >= 2 chars', () => {
  assert.equal(validateCustomerName('').valid, false);
  assert.equal(validateCustomerName('A').valid, false);
  assert.equal(validateCustomerName('Priya Sharma').valid, true);
});

test('validateProductForm flags missing required specs, negative price, and invalid discounted price', () => {
  const errors = validateProductForm({
    name: 'HP',
    brand: '',
    sku: '',
    price: -10,
    discountedPrice: 5000,
    stockQuantity: -1,
    shortDescription: 'short',
    fullDescription: 'too short',
    processor: '',
    ram: '',
    storage: '',
  });
  assert.ok(errors.name);
  assert.ok(errors.brand);
  assert.ok(errors.price);
  assert.ok(errors.stockQuantity);
  assert.ok(errors.processor);

  const discountErr = validateProductForm({
    name: 'Dell Inspiron 15',
    brand: 'Dell',
    sku: 'DL-15',
    price: 50000,
    discountedPrice: 55000,
    shortDescription: 'Intel Core i5, 16GB RAM, 512GB NVMe SSD.',
    fullDescription: 'Reliable everyday laptop for office work and computing needs.',
    processor: 'Intel Core i5',
    ram: '16GB DDR4',
    storage: '512GB SSD',
  });
  assert.ok(discountErr.discountedPrice);
});

test('filterAndSortProducts filters by category, search, and sorts by price', () => {
  const laptops = filterAndSortProducts(SEED_PRODUCTS, {
    search: 'Dell',
    category: 'Laptops',
    sortBy: 'price-asc',
  });
  assert.equal(laptops.length, 2);
  assert.ok(laptops[0].price <= laptops[1].price);
  assert.equal(laptops.every((p) => p.category === 'Laptops'), true);
});

test('category matching and counting bridge legacy storefront names with admin categories', () => {
  assert.equal(categoriesMatch('Desktops', 'Desktop Computers'), true);
  assert.equal(categoriesMatch('Desktop Computers', 'Desktops'), true);
  assert.equal(categoriesMatch('Computer Accessories', 'Accessories'), true);
  assert.equal(categoriesMatch('Refurbished Laptops', 'Laptops'), true);
  assert.equal(countProductsInCategory(SEED_PRODUCTS, 'Desktop Computers'), 2);
  assert.equal(countProductsInCategory(SEED_PRODUCTS, 'Computer Accessories'), 2);
  assert.equal(countProductsInCategory(SEED_PRODUCTS, 'IT Solutions'), 0);
});

test('business config defines BRAHMA TECHNO, official email, and both business owners', () => {
  assert.equal(BUSINESS_CONFIG.businessName, 'BRAHMA TECHNO');
  assert.equal(BUSINESS_CONFIG.email, 'Brahmatechno.co@gmail.com');
  assert.equal(BUSINESS_OWNERS.length, 2);
  assert.equal(BUSINESS_OWNERS[0].name, 'Yash Bajaj');
  assert.equal(BUSINESS_OWNERS[0].displayName, 'Mr. Yash Bajaj');
  assert.equal(BUSINESS_OWNERS[0].whatsappNumber, '919819483989');
  assert.equal(BUSINESS_OWNERS[1].whatsappNumber, '917400061186');
});

test('buildEnquirySnapshots and WhatsApp message builder produce complete formatted quote', () => {
  const { items, estimatedTotal } = buildEnquirySnapshots(
    [
      { productId: 'prod-hp-pavilion-plus-14', quantity: 2 },
      { productId: 'prod-pro-desk-accessory-bundle', quantity: 1 },
    ],
    SEED_PRODUCTS
  );

  assert.equal(items.length, 2);
  assert.equal(estimatedTotal, 78990 * 2 + 12490);

  const msg = buildWhatsAppEnquiryMessage({
    enquiryId: 'ENQ-9001',
    customerName: 'Vikram Mehta',
    mobileNumber: '+91 98200 11223',
    items,
    estimatedTotal,
    notes: 'Mumbai pickup enquiry',
  });

  assert.match(msg, /Brahma Techno/);
  assert.match(msg, /Vikram Mehta/);
  assert.match(msg, /\+91 9820011223/);
  assert.match(msg, /HP Pavilion Plus 14 Ultra/);
  assert.match(msg, /Qty: 2/);
  assert.match(msg, /₹1,70,470/);

  const urlYash = buildWhatsAppUrl(msg, BUSINESS_OWNERS[0].whatsappNumber);
  assert.ok(urlYash.startsWith('https://wa.me/919819483989?text='));

  const urlOjus = buildWhatsAppUrl(msg, BUSINESS_OWNERS[1].whatsappNumber);
  assert.ok(urlOjus.startsWith('https://wa.me/917400061186?text='));
});

test('buildProductWhatsAppMessage includes product name, price or enquiry text, and availability', () => {
  const sampleProduct = SEED_PRODUCTS[0];
  const msg = buildProductWhatsAppMessage(sampleProduct, 2);
  assert.match(msg, /Brahma Techno/);
  assert.match(msg, new RegExp(sampleProduct.name));
  assert.match(msg, /In Stock/);
  assert.match(msg, /₹1,64,990/);

  const unpriced = { ...sampleProduct, price: 0 };
  const unpricedMsg = buildProductWhatsAppMessage(unpriced, 1);
  assert.match(unpricedMsg, /Price on enquiry/);
});

test('computeDashboardStats and deriveCustomersFromEnquiries compute accurate counts', () => {
  const stats = computeDashboardStats(SEED_PRODUCTS, SEED_ENQUIRIES);
  assert.equal(stats.totalProducts, SEED_PRODUCTS.length);
  assert.equal(stats.activeProducts + stats.outOfStockProducts, SEED_PRODUCTS.length);
  assert.equal(stats.totalEnquiries, SEED_ENQUIRIES.length);
  assert.equal(stats.pendingEnquiries, 1);
  assert.equal(stats.completedEnquiries, 0);

  const customers = deriveCustomersFromEnquiries([
    ...SEED_ENQUIRIES,
    {
      ...SEED_ENQUIRIES[1],
      id: 'ENQ-8412',
      customerEmail: 'ananya@example.com',
      status: 'New',
      createdAt: '2026-12-06T10:00:00.000Z',
    },
  ]);
  assert.equal(customers.length, 2);
  const ananya = customers.find((c) => c.name === 'Ananya Krishnan');
  assert.ok(ananya);
  assert.equal(ananya.totalEnquiries, 2);
  assert.equal(ananya.email, 'ananya@example.com');
  assert.equal(ananya.lastEnquiryId, 'ENQ-8412');
});

test('storefront theme enables purple-gold while preserving navy-blue and purple-yellow backups', () => {
  assert.equal(STOREFRONT_THEME, 'purple-gold');
  const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  assert.match(css, /\[data-theme="navy-blue"\]/);
  assert.match(css, /#0B1528/);
  assert.match(css, /#2563EB/);
  assert.match(css, /\[data-theme="purple-yellow"\]/);
  assert.match(css, /#5425A8/);
  assert.match(css, /#FFC928/);
  assert.match(css, /\[data-theme="purple-gold"\]/);
  assert.match(css, /#432477/);
  assert.match(css, /#DDBB62/);
  assert.match(css, /#F7F4FB/);
  assert.match(css, /#30204B/);
  assert.match(css, /#E9E3F2/);
  assert.match(css, /\.bt-reveal/);
  assert.match(css, /\.bt-nav-link/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

import {
  getProductImages,
  isValidImageSource,
  moveItemInArray,
  syncProductImageFields,
  validateImageFile,
} from './images';
import {
  clampQuantityInput,
  evaluateAddToCart,
  evaluateUpdateCartQuantity,
  getMaxPurchasableQuantity,
  revalidateCartAgainstProducts,
} from './cart';
import { SEED_HERO_BANNERS } from '../data/seedData';

test('getProductImages and syncProductImageFields maintain backward compatibility and ordering', () => {
  const legacy = {
    image: '/img/a.jpg',
    additionalImages: ['/img/b.jpg', '/img/a.jpg', '/img/c.jpg'],
  };
  assert.deepEqual(getProductImages(legacy), ['/img/a.jpg', '/img/b.jpg', '/img/c.jpg']);

  const reordered = moveItemInArray(['/img/a.jpg', '/img/b.jpg', '/img/c.jpg'], 2, 0);
  const synced = syncProductImageFields(reordered);
  assert.equal(synced.image, '/img/c.jpg');
  assert.deepEqual(synced.additionalImages, ['/img/a.jpg', '/img/b.jpg']);
  assert.deepEqual(synced.images, ['/img/c.jpg', '/img/a.jpg', '/img/b.jpg']);

  const single = syncProductImageFields(['/img/only.jpg']);
  assert.equal(single.image, '/img/only.jpg');
  assert.equal(single.additionalImages, undefined);
});

test('validateImageFile and isValidImageSource validate MIME type, size, and URL schemes', () => {
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 150000, name: 'ok.jpg' }).valid, true);
  assert.equal(validateImageFile({ type: 'image/webp', size: 300000, name: 'ok.webp' }).valid, true);
  assert.equal(validateImageFile({ type: 'application/pdf', size: 1000, name: 'bad.pdf' }).valid, false);
  assert.equal(validateImageFile({ type: 'image/png', size: 2 * 1024 * 1024, name: 'big.png' }).valid, false);

  assert.equal(isValidImageSource('/src/assets/images/test.jpg'), true);
  assert.equal(isValidImageSource('https://example.com/photo.jpg'), true);
  assert.equal(isValidImageSource('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidImageSource('javascript:alert(1)'), false);
  assert.equal(isValidImageSource(''), false);
});

test('evaluateAddToCart enforces strict stock limits, partial clamping, and out-of-stock blocking', () => {
  const product20 = { name: 'Laptop 20', availability: 'In Stock' as const, stockQuantity: 20 };

  const add20 = evaluateAddToCart(product20, 0, 20);
  assert.equal(add20.allowed, true);
  assert.equal(add20.nextQty, 20);
  assert.equal(add20.addedQty, 20);
  assert.equal(add20.clamped, false);

  const add21 = evaluateAddToCart(product20, 20, 1);
  assert.equal(add21.allowed, false);
  assert.equal(add21.reason, 'max_reached');
  assert.equal(add21.message, 'Maximum available stock reached.');

  const addPartial = evaluateAddToCart(product20, 15, 10);
  assert.equal(addPartial.allowed, true);
  assert.equal(addPartial.addedQty, 5);
  assert.equal(addPartial.nextQty, 20);
  assert.equal(addPartial.clamped, true);
  assert.match(addPartial.message, /Only 5 more unit\(s\) available/);

  const zeroStock = { name: 'Zero Stock', availability: 'In Stock' as const, stockQuantity: 0 };
  assert.equal(getMaxPurchasableQuantity(zeroStock), 0);
  assert.equal(evaluateAddToCart(zeroStock, 0, 1).allowed, false);

  const oos = { name: 'OOS', availability: 'Out of Stock' as const, stockQuantity: 10 };
  assert.equal(getMaxPurchasableQuantity(oos), 0);
  assert.equal(evaluateAddToCart(oos, 0, 1).reason, 'out_of_stock');

  assert.equal(clampQuantityInput(50, 12), 12);
  assert.equal(clampQuantityInput(-3, 12), 1);
});

test('evaluateUpdateCartQuantity and revalidateCartAgainstProducts handle stock drops and deletions', () => {
  const base = SEED_PRODUCTS[0];
  const updatedProduct = { ...base, stockQuantity: 3, availability: 'In Stock' as const };
  const updClamp = evaluateUpdateCartQuantity(updatedProduct, 8);
  assert.equal(updClamp.nextQty, 3);
  assert.equal(updClamp.clamped, true);
  assert.equal(updClamp.message, 'Maximum available stock reached.');

  const oosProduct = { ...SEED_PRODUCTS[1], availability: 'Out of Stock' as const, stockQuantity: 0 };
  const reval = revalidateCartAgainstProducts(
    [
      { productId: base.id, quantity: 6 },
      { productId: oosProduct.id, quantity: 2 },
      { productId: 'deleted-id', quantity: 1 },
    ],
    [updatedProduct, oosProduct]
  );

  assert.equal(reval.changed, true);
  assert.deepEqual(reval.nextCart, [{ productId: base.id, quantity: 3 }]);
  assert.equal(reval.adjustments.length, 2);
});

test('SEED_HERO_BANNERS provides multiple valid ordered hero slides using local assets', () => {
  assert.ok(SEED_HERO_BANNERS.length >= 3);
  for (const banner of SEED_HERO_BANNERS) {
    assert.ok(banner.heading.length > 5);
    assert.ok(banner.imageUrl.startsWith('/src/assets/images/'));
    assert.equal(isValidImageSource(banner.imageUrl), true);
  }
});
