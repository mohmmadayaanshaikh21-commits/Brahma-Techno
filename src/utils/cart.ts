import type { CartItem, Product } from '../types';

export const DEFAULT_UNBOUNDED_MAX_QTY = 99;

export function getMaxPurchasableQuantity(
  product: Pick<Product, 'availability' | 'stockQuantity'>
): number {
  if (product.availability === 'Out of Stock') {
    return 0;
  }
  if (typeof product.stockQuantity === 'number' && Number.isFinite(product.stockQuantity)) {
    return Math.max(0, Math.floor(product.stockQuantity));
  }
  return DEFAULT_UNBOUNDED_MAX_QTY;
}

export function clampQuantityInput(rawValue: number, maxQty: number): number {
  if (maxQty <= 0) return 0;
  if (!Number.isFinite(rawValue)) return 1;
  return Math.max(1, Math.min(maxQty, Math.floor(rawValue)));
}

export interface AddToCartEvaluation {
  allowed: boolean;
  nextQty: number;
  addedQty: number;
  maxQty: number;
  clamped: boolean;
  reason: 'ok' | 'clamped' | 'max_reached' | 'out_of_stock';
  message: string;
}

export function evaluateAddToCart(
  product: Pick<Product, 'name' | 'availability' | 'stockQuantity'>,
  currentCartQty: number,
  requestedQty: number
): AddToCartEvaluation {
  const safeCurrent = Math.max(0, Math.floor(Number.isFinite(currentCartQty) ? currentCartQty : 0));
  const safeRequested = Math.max(1, Math.floor(Number.isFinite(requestedQty) ? requestedQty : 1));
  const maxQty = getMaxPurchasableQuantity(product);

  if (maxQty === 0) {
    return {
      allowed: false,
      nextQty: safeCurrent,
      addedQty: 0,
      maxQty: 0,
      clamped: false,
      reason: 'out_of_stock',
      message: 'This product is currently out of stock.',
    };
  }

  const remaining = Math.max(0, maxQty - safeCurrent);
  if (remaining === 0) {
    return {
      allowed: false,
      nextQty: maxQty,
      addedQty: 0,
      maxQty,
      clamped: false,
      reason: 'max_reached',
      message: 'Maximum available stock reached.',
    };
  }

  if (safeRequested > remaining) {
    return {
      allowed: true,
      nextQty: maxQty,
      addedQty: remaining,
      maxQty,
      clamped: true,
      reason: 'clamped',
      message: `Only ${remaining} more unit(s) available — added ${remaining} to cart. Maximum available stock reached.`,
    };
  }

  return {
    allowed: true,
    nextQty: safeCurrent + safeRequested,
    addedQty: safeRequested,
    maxQty,
    clamped: false,
    reason: 'ok',
    message: `Added ${safeRequested} × "${product.name}" to enquiry cart.`,
  };
}

export interface UpdateCartEvaluation {
  nextQty: number;
  removed: boolean;
  clamped: boolean;
  maxQty: number;
  message?: string;
}

export function evaluateUpdateCartQuantity(
  product: Pick<Product, 'name' | 'availability' | 'stockQuantity'>,
  desiredQty: number
): UpdateCartEvaluation {
  const maxQty = getMaxPurchasableQuantity(product);
  const safeDesired = Math.floor(Number.isFinite(desiredQty) ? desiredQty : 0);

  if (safeDesired <= 0) {
    return {
      nextQty: 0,
      removed: true,
      clamped: false,
      maxQty,
    };
  }

  if (maxQty === 0) {
    return {
      nextQty: 0,
      removed: true,
      clamped: true,
      maxQty: 0,
      message: `"${product.name}" is out of stock and was removed from your cart.`,
    };
  }

  if (safeDesired > maxQty) {
    return {
      nextQty: maxQty,
      removed: false,
      clamped: true,
      maxQty,
      message: 'Maximum available stock reached.',
    };
  }

  return {
    nextQty: safeDesired,
    removed: false,
    clamped: false,
    maxQty,
  };
}

export interface CartRevalidationResult {
  nextCart: CartItem[];
  changed: boolean;
  adjustments: string[];
}

/**
 * Revalidates cart items whenever products or stock counts change.
 * Removes deleted or out-of-stock products and clamps quantities above available stock.
 */
export function revalidateCartAgainstProducts(
  cart: readonly CartItem[],
  products: readonly Product[]
): CartRevalidationResult {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const nextCart: CartItem[] = [];
  const adjustments: string[] = [];
  let changed = false;

  for (const item of cart) {
    const product = productMap.get(item.productId);
    if (!product) {
      changed = true;
      continue;
    }

    const maxQty = getMaxPurchasableQuantity(product);
    if (maxQty === 0) {
      changed = true;
      adjustments.push(`Removed "${product.name}" (out of stock).`);
      continue;
    }

    const normalizedQty = Math.max(1, Math.floor(item.quantity));
    if (normalizedQty > maxQty) {
      changed = true;
      nextCart.push({ productId: item.productId, quantity: maxQty });
      adjustments.push(`Adjusted "${product.name}" quantity to ${maxQty} (available stock).`);
    } else if (normalizedQty !== item.quantity) {
      changed = true;
      nextCart.push({ productId: item.productId, quantity: normalizedQty });
    } else {
      nextCart.push(item);
    }
  }

  return { nextCart, changed, adjustments };
}
