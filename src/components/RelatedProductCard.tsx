import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Product } from '../types';
import { getMaxPurchasableQuantity } from '../utils/cart';
import { formatINR } from '../utils/formatters';
import { getProductImages } from '../utils/images';
import { ProductImage } from './ProductImage';

interface RelatedProductCardProps {
  product: Product;
}

export function RelatedProductCard({ product }: RelatedProductCardProps) {
  const thumbnail = getProductImages(product)[0] ?? product.image;
  const maxStock = getMaxPurchasableQuantity(product);
  const isAvailable = maxStock > 0;
  const hasConfiguredPrice = Number.isFinite(product.price) && product.price > 0;

  return (
    <Link
      to={`/products/${product.id}`}
      data-testid={`related-product-card-${product.id}`}
      className="bt-card-hover group flex flex-row items-stretch bg-white border border-[var(--bt-border)] rounded-xl overflow-hidden hover:border-[var(--bt-primary)]/40 focus-visible:outline-2 focus-visible:outline-[var(--bt-focus-ring)]"
    >
      {/* Left Thumbnail */}
      <div className="relative w-28 sm:w-36 md:w-32 lg:w-40 shrink-0 bg-[var(--bt-surface-subtle)] overflow-hidden">
        <ProductImage
          src={thumbnail}
          alt={product.name}
          category={product.category}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
        />
      </div>

      {/* Right Content */}
      <div className="flex-1 min-w-0 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="truncate font-medium">
              {product.brand} · {product.category}
            </span>
            <span
              className={`inline-flex items-center gap-1 shrink-0 font-semibold ${
                isAvailable ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isAvailable ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span>{isAvailable ? 'In Stock' : 'Out of Stock'}</span>
            </span>
          </div>

          <h3 className="text-sm sm:text-[15px] font-display font-semibold text-[var(--bt-heading)] leading-snug line-clamp-2 group-hover:text-[var(--bt-interactive)] transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--bt-border)]/70">
          <span className="text-sm sm:text-base font-mono font-semibold tabular-nums text-[var(--bt-heading)]">
            {hasConfiguredPrice ? formatINR(product.price) : 'Enquire'}
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[var(--bt-interactive)] bg-[var(--bt-surface-subtle)] group-hover:bg-[var(--bt-interactive)] group-hover:text-white border border-[var(--bt-border)] group-hover:border-[var(--bt-interactive)] rounded-lg transition-all duration-200 whitespace-nowrap">
            <span>View Product</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
