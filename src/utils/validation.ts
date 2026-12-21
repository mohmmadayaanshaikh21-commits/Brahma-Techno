export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Normalizes and validates an Indian mobile number.
 * Accepts 10 digits starting with 6-9, optionally prefixed with +91 or 0.
 */
export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function validateIndianMobile(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Mobile number is required.' };
  }
  const normalized = normalizeIndianMobile(trimmed);
  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return {
      valid: false,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    };
  }
  return { valid: true };
}

export function validateCustomerName(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Customer name is required.' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'Name must be at least 2 characters.' };
  }
  return { valid: true };
}

export function validateEmail(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Email address is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true };
}

export interface ProductFormInput {
  name: string;
  brand: string;
  sku: string;
  price: number;
  discountedPrice?: number;
  stockQuantity?: number;
  shortDescription: string;
  fullDescription: string;
  processor: string;
  ram: string;
  storage: string;
}

export function validateProductForm(input: ProductFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim() || input.name.trim().length < 3) {
    errors.name = 'Product name must be at least 3 characters.';
  }
  if (!input.brand.trim()) {
    errors.brand = 'Brand name is required.';
  }
  if (!input.sku.trim()) {
    errors.sku = 'SKU code is required.';
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    errors.price = 'Price cannot be negative (use 0 for Price on Enquiry).';
  }
  if (input.discountedPrice !== undefined) {
    if (!Number.isFinite(input.discountedPrice) || input.discountedPrice < 0) {
      errors.discountedPrice = 'Discounted price cannot be negative.';
    } else if (
      input.discountedPrice > 0 &&
      input.price > 0 &&
      input.discountedPrice >= input.price
    ) {
      errors.discountedPrice = 'Discounted price must be lower than regular price.';
    }
  }
  if (input.stockQuantity !== undefined) {
    if (!Number.isFinite(input.stockQuantity) || input.stockQuantity < 0) {
      errors.stockQuantity = 'Stock quantity cannot be negative.';
    }
  }
  if (!input.shortDescription.trim() || input.shortDescription.trim().length < 10) {
    errors.shortDescription = 'Short description must be at least 10 characters.';
  }
  if (!input.fullDescription.trim() || input.fullDescription.trim().length < 15) {
    errors.fullDescription = 'Full description must be at least 15 characters.';
  }
  if (!input.processor.trim()) {
    errors.processor = 'Processor / hardware specification is required.';
  }
  if (!input.ram.trim()) {
    errors.ram = 'Memory / compatibility specification is required.';
  }
  if (!input.storage.trim()) {
    errors.storage = 'Storage / capacity specification is required.';
  }
  return errors;
}
