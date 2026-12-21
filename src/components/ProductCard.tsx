import { useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../utils/formatters';
import { getMaxPurchasableQuantity } from '../utils/cart';
import { getProductImages } from '../utils/images';
import { useStore } from '../context/StoreContext';
import { ProductImage } from './ProductImage';
import { QuantitySelector } from './QuantitySelector';

interface ProductCardProps {
  product: Product;
  staggerIndex?: number;
}

export function ProductCard({ product, staggerIndex }: ProductCardProps) {
  const { addToCart, cart } = useStore();
  const navigate = useNavigate();

  const imageList = getProductImages(product);
  const thumbnailSrc = imageList[0] ?? product.image;
  const maxStock = getMaxPurchasableQuantity(product);
  const existingInCart = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
  const remainingStock = Math.max(0, maxStock - existingInCart);
  const isAvailable = maxStock > 0;
  const hasConfiguredPrice = Number.isFinite(product.price) && product.price > 0;
  const hasExplicitStock = typeof product.stockQuantity === 'number' && Number.isFinite(product.stockQuantity);

  const [selectedQty, setSelectedQty] = useState(1);
  const effectiveQty = isAvailable ? Math.max(1, Math.min(maxStock, selectedQty)) : 0;

  const staggerStyle: CSSProperties | undefined =
    typeof staggerIndex === 'number'
      ? ({ '--bt-stagger-idx': staggerIndex } as CSSProperties)
      : undefined;

  const handleAddToCart = () => {
    if (!isAvailable) {
      addToCart(product.id, 1);
      return;
    }
    addToCart(product.id, effectiveQty);
  };

  const handleBuyNow = () => {
    if (!isAvailable) {
      addToCart(product.id, 1);
      return;
    }
    const result = addToCart(product.id, effectiveQty);
    if (result.ok || existingInCart > 0) {
      navigate('/enquiry-cart');
    }
  };

  return (
    <article
      style={staggerStyle}
      className={`group bg-white border border-[var(--bt-border)] hover:border-[var(--bt-primary)]/35 rounded-xl overflow-hidden flex flex-col bt-card-hover ${
        typeof staggerIndex === 'number' ? 'bt-stagger-item' : ''
      }`}
    >
      <Link
        to={`/products/${product.id}`}
        className="relative block aspect-[4/3] bg-[var(--bt-surface-subtle)] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--bt-focus-ring)]"
      >
        <ProductImage
          src={thumbnailSrc}
          alt={product.name}
          category={product.category}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
        {imageList.length > 1 && (
          <span
            aria-label={`${imageList.length} images available`}
            className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-[var(--bt-dark)]/75 text-white text-[10px] font-mono tabular-nums"
          >
            {imageList.length} photos
          </span>
        )}
      </Link>

      <div className="p-5 flex flex-col flex-1">
        {/* Clean unboxed metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 font-medium truncate">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 font-medium shrink-0 ${
              isAvailable ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {isAvailable ? (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {isAvailable
                ? hasExplicitStock
                  ? `In Stock (${maxStock})`
                  : 'In Stock'
                : 'Out of Stock'}
            </span>
          </span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="mt-2 text-base font-display font-semibold text-[var(--bt-ink)] hover:text-[var(--bt-heading)] transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
          {product.shortDescription}
        </p>

        <div className="mt-4 pt-3.5 border-t border-[var(--bt-border)]/70 flex items-baseline justify-between gap-2">
          <div>
            <span className="text-xs text-slate-500 block">
              {hasConfiguredPrice ? 'Price' : 'Pricing'}
            </span>
            <span className="text-lg font-mono font-semibold tabular-nums text-[var(--bt-heading)]">
              {hasConfiguredPrice ? formatINR(product.price) : 'Enquire for Price'}
            </span>
          </div>
          <Link
            to={`/products/${product.id}`}
            className="text-xs font-semibold text-[var(--bt-interactive)] hover:text-[var(--bt-interactive-hover)] whitespace-nowrap"
          >
            View Details →
          </Link>
        </div>

        {/* Quantity Selector + Cart Status */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <QuantitySelector
            size="sm"
            value={effectiveQty}
            max={isAvailable ? maxStock : 0}
            disabled={!isAvailable}
            onChange={setSelectedQty}
            ariaLabelPrefix={`quantity for ${product.name}`}
            testId={`card-qty-${product.id}`}
          />
          {existingInCart > 0 ? (
            <span className="text-[11px] font-mono tabular-nums text-slate-600 text-right">
              {existingInCart} in cart
              {hasExplicitStock && remainingStock === 0 ? ' (Max)' : ''}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-400 truncate">{product.sku}</span>
          )}
        </div>

        {/* Separate Add to Cart & Buy Now Actions */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isAvailable}
            onClick={handleAddToCart}
            data-testid={`card-add-${product.id}`}
            aria-label={`Add ${product.name} to cart`}
            className={`bt-btn inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
              isAvailable
                ? 'bg-[var(--bt-surface-subtle)] hover:bg-[var(--bt-surface-subtle-hover)] text-[var(--bt-heading)] border border-[var(--bt-border)] cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAvailable ? 'Add to Cart' : 'Out of Stock'}</span>
          </button>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={handleBuyNow}
            data-testid={`card-buy-${product.id}`}
            aria-label={`Buy ${product.name} now`}
            className={`bt-btn inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
              isAvailable
                ? 'bg-[var(--bt-interactive)] hover:bg-[var(--bt-interactive-hover)] text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Buy Now</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
