import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useNavigationType, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  MessageCircle,
  ShoppingBag,
} from 'lucide-react';
import { BUSINESS_OWNERS } from '../config/businessConfig';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { getMaxPurchasableQuantity } from '../utils/cart';
import { formatINR } from '../utils/formatters';
import { getRelatedProducts } from '../utils/catalog';
import { getProductImages } from '../utils/images';
import { buildProductWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { ProductImageGallery } from '../components/ProductImageGallery';
import { QuantitySelector } from '../components/QuantitySelector';
import { RelatedProductCard } from '../components/RelatedProductCard';

const INITIAL_SPEC_COUNT = 5;
const TRANSITION_DURATION_MS = 440;

type TransitionDirection = 'forward' | 'back' | 'idle';

interface ExitingSnapshot {
  productId: string;
  direction: 'forward' | 'back';
  key: number;
}

function getHistoryIdx(): number | null {
  if (typeof window === 'undefined') return null;
  const state = window.history.state as { idx?: unknown } | null;
  return typeof state?.idx === 'number' ? state.idx : null;
}

function buildSpecRows(product: Product): Array<{ label: string; value: string }> {
  const candidates: Array<{ label: string; value?: string }> = [
    { label: 'Processor / Core', value: product.specs.processor },
    { label: 'Memory (RAM)', value: product.specs.ram },
    { label: 'Storage', value: product.specs.storage },
    { label: 'Display', value: product.specs.display },
    { label: 'Graphics', value: product.specs.graphics },
    { label: 'Operating System', value: product.specs.os },
    { label: 'Ports & Connectivity', value: product.specs.ports },
    { label: 'Weight / Form Factor', value: product.specs.weight },
    { label: 'Warranty / Notes', value: product.specs.warranty },
  ];

  return candidates.filter(
    (row): row is { label: string; value: string } =>
      typeof row.value === 'string' && row.value.trim().length > 0
  );
}

interface ProductDetailPanelProps {
  product: Product | undefined;
  products: Product[];
  isExiting?: boolean;
}

function ProductDetailPanel({ product, products, isExiting = false }: ProductDetailPanelProps) {
  const navigate = useNavigate();
  const { addToCart, cart } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [selectedOwnerId, setSelectedOwnerId] = useState<'yash' | 'ojus'>('yash');
  const [specsExpanded, setSpecsExpanded] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-[var(--bt-border)] rounded-xl p-10">
          <h1 className="text-2xl font-display font-bold text-[var(--bt-heading)]">
            Product Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This hardware model may have been removed or the link is incorrect.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[var(--bt-interactive)] hover:bg-[var(--bt-interactive-hover)] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
        </div>
      </div>
    );
  }

  const galleryImages = getProductImages(product);
  const maxStock = getMaxPurchasableQuantity(product);
  const isAvailable = maxStock > 0;
  const hasExplicitStock =
    typeof product.stockQuantity === 'number' && Number.isFinite(product.stockQuantity);
  const hasConfiguredPrice = Number.isFinite(product.price) && product.price > 0;
  const existingInCart = cart.find((item) => item.productId === product.id)?.quantity ?? 0;
  const remainingStock = Math.max(0, maxStock - existingInCart);
  const effectiveQuantity = isAvailable ? Math.max(1, Math.min(maxStock, quantity)) : 0;
  const relatedProducts = getRelatedProducts(product, products, 4);

  const selectedOwner =
    BUSINESS_OWNERS.find((owner) => owner.id === selectedOwnerId) ?? BUSINESS_OWNERS[0];

  const productWhatsAppMessage = buildProductWhatsAppMessage(product, Math.max(1, effectiveQuantity));
  const productWhatsAppUrl = buildWhatsAppUrl(
    productWhatsAppMessage,
    selectedOwner.whatsappNumber
  );

  const handleAddToCart = () => {
    if (!isAvailable) {
      addToCart(product.id, 1);
      return;
    }
    const result = addToCart(product.id, effectiveQuantity);
    if (result.ok) {
      setJustAdded(true);
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
      addedTimerRef.current = window.setTimeout(() => {
        setJustAdded(false);
        addedTimerRef.current = null;
      }, 1400);
    }
  };

  const handleBuyNow = () => {
    if (!isAvailable) {
      addToCart(product.id, 1);
      return;
    }
    const result = addToCart(product.id, effectiveQuantity);
    if (result.ok || existingInCart > 0) {
      navigate('/enquiry-cart');
    }
  };

  const specRows = buildSpecRows(product);
  const primarySpecs = specRows.slice(0, INITIAL_SPEC_COUNT);
  const extraSpecs = specRows.slice(INITIAL_SPEC_COUNT);
  const hasExtraSpecs = extraSpecs.length > 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 mb-5">
        <Link to="/" className="hover:text-[var(--bt-heading)] transition-colors">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/products" className="hover:text-[var(--bt-heading)] transition-colors">
          Products
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          to={`/products?category=${encodeURIComponent(product.category)}`}
          className="hover:text-[var(--bt-heading)] transition-colors"
        >
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--bt-ink)] font-medium truncate max-w-[200px] sm:max-w-[320px]">
          {product.name}
        </span>
      </nav>

      {/* Main Contiguous PDP Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
        {/* Left: Interactive Multi-Image Gallery */}
        <div className="lg:col-span-6">
          <ProductImageGallery
            images={galleryImages}
            productName={product.name}
            category={product.category}
            disableAutoSlide={isExiting}
          />
        </div>

        {/* Right: Product Info, Pricing & Purchase Actions */}
        <div className="lg:col-span-6 bg-white border border-[var(--bt-border)] rounded-xl p-5 sm:p-7 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
              <span className="text-[var(--bt-primary)] font-semibold">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">SKU: {product.sku}</span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                isAvailable ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isAvailable ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span>
                {isAvailable
                  ? hasExplicitStock
                    ? `In Stock (${maxStock} available)`
                    : 'In Stock'
                  : 'Out of Stock'}
              </span>
            </span>
          </div>

          <div className={isExiting ? '' : 'bt-pdp-soft-in'}>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight text-balance">
              {product.name}
            </h1>
            <div className="mt-2.5 flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-[var(--bt-heading)]">
                {hasConfiguredPrice ? formatINR(product.price) : 'Enquire for Price'}
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            {product.fullDescription}
          </p>

          {/* Quantity, Add to Cart & Buy Now */}
          <div className="pt-4 border-t border-[var(--bt-border)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-600">Quantity</span>
                <QuantitySelector
                  value={effectiveQuantity}
                  max={isAvailable ? maxStock : 0}
                  disabled={!isAvailable}
                  onChange={setQuantity}
                  ariaLabelPrefix="product quantity"
                  testId="pdp-quantity"
                />
              </div>
              {hasExplicitStock && isAvailable && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Available stock:{' '}
                  <strong className="text-[var(--bt-heading)]">{maxStock}</strong>
                  {existingInCart > 0 ? ` · ${remainingStock} remaining` : ''}
                </span>
              )}
            </div>

            {isAvailable && hasExplicitStock && remainingStock === 0 && (
              <div
                role="status"
                className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2"
              >
                Maximum available stock reached. You already have all {maxStock} unit(s) in your
                cart.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleAddToCart}
                data-testid="pdp-add-to-cart"
                className={`bt-btn inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg transition-all duration-200 ${
                  isAvailable
                    ? justAdded
                      ? 'bg-emerald-600 text-white border border-emerald-600 cursor-pointer'
                      : 'bg-[var(--bt-surface-subtle)] hover:bg-[var(--bt-surface-subtle-hover)] text-[var(--bt-heading)] border border-[var(--bt-border)] hover:border-[var(--bt-primary)]/40 cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                {justAdded ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {!isAvailable ? 'Out of Stock' : justAdded ? 'Added to Cart' : 'Add to Cart'}
                </span>
              </button>

              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleBuyNow}
                data-testid="pdp-buy-now"
                className={`bt-btn group inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg transition-all duration-200 ${
                  isAvailable
                    ? 'bg-[var(--bt-interactive)] hover:bg-[var(--bt-interactive-hover)] text-white cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span>Buy Now</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Owner selector + direct WhatsApp enquiry */}
            <div className="bg-[var(--bt-surface-subtle)] border border-[var(--bt-border)] rounded-lg p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--bt-ink)]">Direct WhatsApp Enquiry</span>
                <div className="flex items-center gap-1.5">
                  {BUSINESS_OWNERS.map((owner) => (
                    <button
                      key={owner.id}
                      type="button"
                      onClick={() => setSelectedOwnerId(owner.id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                        selectedOwnerId === owner.id
                          ? 'bg-[var(--bt-primary)] text-white'
                          : 'bg-white border border-[var(--bt-border)] text-slate-700 hover:bg-[var(--bt-surface-subtle-hover)]'
                      }`}
                    >
                      {owner.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
              <a
                href={productWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="pdp-whatsapp-btn"
                className="bt-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>
                  Enquire with {selectedOwner.name} ({selectedOwner.phoneDisplay})
                </span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            {existingInCart > 0 && (
              <div className="flex items-center justify-between text-xs sm:text-sm bg-[var(--bt-surface-subtle)] border border-[var(--bt-border)] rounded-lg px-4 py-2.5">
                <span className="text-[var(--bt-ink)]">
                  In your enquiry cart:{' '}
                  <strong className="font-mono tabular-nums">{existingInCart}</strong> unit(s)
                </span>
                <Link
                  to="/enquiry-cart"
                  className="font-semibold text-[var(--bt-interactive)] hover:text-[var(--bt-interactive-hover)] whitespace-nowrap"
                >
                  Open Enquiry Cart →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Collapsible Technical Specifications */}
      {specRows.length > 0 && (
        <section
          aria-labelledby={`pdp-specs-heading-${product.id}`}
          className="mt-8 bg-white border border-[var(--bt-border)] rounded-xl overflow-hidden shadow-xs"
        >
          <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--bt-border)] bg-[var(--bt-surface-subtle)] flex items-center justify-between gap-3">
            <h2
              id={`pdp-specs-heading-${product.id}`}
              className="text-base sm:text-lg font-display font-semibold text-[var(--bt-heading)]"
            >
              Technical Specifications
            </h2>
            {hasExtraSpecs && (
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                Showing {specsExpanded ? specRows.length : primarySpecs.length} of {specRows.length}
              </span>
            )}
          </div>

          <dl className="divide-y divide-[var(--bt-border)]/70" data-testid="pdp-primary-specs">
            {primarySpecs.map((row) => (
              <div
                key={row.label}
                className="px-5 sm:px-6 py-3 grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-6 text-sm"
              >
                <dt className="font-medium text-slate-500">{row.label}</dt>
                <dd className="sm:col-span-2 text-[var(--bt-ink)] font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>

          {hasExtraSpecs && (
            <>
              <div
                id={`pdp-extra-specs-${product.id}`}
                data-testid="pdp-extra-specs"
                data-open={specsExpanded}
                aria-hidden={!specsExpanded}
                className="bt-specs-collapse"
              >
                <div className="bt-specs-collapse-inner">
                  <dl className="divide-y divide-[var(--bt-border)]/70 border-t border-[var(--bt-border)]/70">
                    {extraSpecs.map((row) => (
                      <div
                        key={row.label}
                        className="px-5 sm:px-6 py-3 grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-6 text-sm"
                      >
                        <dt className="font-medium text-slate-500">{row.label}</dt>
                        <dd className="sm:col-span-2 text-[var(--bt-ink)] font-medium">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="px-5 sm:px-6 py-3 border-t border-[var(--bt-border)] bg-[var(--bt-surface-subtle)]/55">
                <button
                  type="button"
                  onClick={() => setSpecsExpanded((prev) => !prev)}
                  aria-expanded={specsExpanded}
                  aria-controls={`pdp-extra-specs-${product.id}`}
                  data-testid="specs-toggle-btn"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--bt-interactive)] hover:text-[var(--bt-interactive-hover)] transition-colors cursor-pointer"
                >
                  <span>
                    {specsExpanded
                      ? 'Show Less'
                      : `View All Specifications (+${extraSpecs.length} more)`}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-300 ease-out ${
                      specsExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Related Products — Horizontal Cards Directly Below Compact Specs */}
      {relatedProducts.length > 0 && (
        <section className="mt-10 pt-8 border-t border-[var(--bt-border)]">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <div
                className="h-[2px] w-8 bg-[var(--bt-gold)] rounded-full mb-2"
                aria-hidden="true"
              />
              <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--bt-heading)]">
                Related Products
              </h2>
            </div>
            <Link
              to="/products"
              className="text-sm font-semibold text-[var(--bt-interactive)] hover:text-[var(--bt-interactive-hover)] whitespace-nowrap"
            >
              View all →
            </Link>
          </div>
          <div
            data-testid="pdp-related-grid"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {relatedProducts.map((related) => (
              <RelatedProductCard key={related.id} product={related} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigationType = useNavigationType();
  const { products } = useStore();

  const [activeProductId, setActiveProductId] = useState<string>(id ?? '');
  const [activeKey, setActiveKey] = useState(0);
  const [activeDirection, setActiveDirection] = useState<TransitionDirection>('forward');
  const [exitingState, setExitingState] = useState<ExitingSnapshot | null>(null);

  const historyIdxRef = useRef<number | null>(getHistoryIdx());
  const transitionKeyRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  // Clear initial mount enter animation after it completes without remounting.
  useEffect(() => {
    timerRef.current = window.setTimeout(() => {
      setActiveDirection('idle');
      timerRef.current = null;
    }, TRANSITION_DURATION_MS);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  // Trigger dual-panel horizontal slide whenever the route :id changes.
  useEffect(() => {
    const nextId = id ?? '';
    if (!nextId || nextId === activeProductId) return;

    const currentHistoryIdx = getHistoryIdx();
    let direction: 'forward' | 'back' = 'forward';

    if (navigationType === 'POP') {
      if (currentHistoryIdx !== null && historyIdxRef.current !== null) {
        direction = currentHistoryIdx < historyIdxRef.current ? 'back' : 'forward';
      } else {
        direction = 'back';
      }
    }

    historyIdxRef.current = currentHistoryIdx;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const nextKey = ++transitionKeyRef.current;

    setExitingState({
      productId: activeProductId,
      direction,
      key: nextKey,
    });
    setActiveProductId(nextId);
    setActiveKey(nextKey);
    setActiveDirection(direction);

    timerRef.current = window.setTimeout(() => {
      setExitingState(null);
      setActiveDirection('idle');
      timerRef.current = null;
    }, TRANSITION_DURATION_MS);
  }, [id, activeProductId, navigationType]);

  const activeProduct = products.find((p) => p.id === activeProductId);
  const exitingProduct = exitingState
    ? products.find((p) => p.id === exitingState.productId)
    : undefined;

  const activeAnimClass =
    activeDirection === 'forward'
      ? 'bt-pdp-panel-enter-forward'
      : activeDirection === 'back'
        ? 'bt-pdp-panel-enter-back'
        : '';

  const exitAnimClass =
    exitingState?.direction === 'back'
      ? 'bt-pdp-panel-exit-back'
      : 'bt-pdp-panel-exit-forward';

  return (
    <div
      data-testid="pdp-stage"
      data-transition-direction={activeDirection}
      className={`bt-pdp-stage ${exitingState ? 'overflow-y-clip' : ''}`}
    >
      {exitingState && exitingProduct && (
        <div
          key={`exit-${exitingState.key}`}
          data-testid="pdp-exiting-panel"
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 pointer-events-none select-none z-0 ${exitAnimClass}`}
        >
          <ProductDetailPanel product={exitingProduct} products={products} isExiting />
        </div>
      )}

      <div
        key={`active-${activeProductId}-${activeKey}`}
        data-testid="pdp-active-panel"
        className={`relative z-10 ${activeAnimClass}`}
      >
        <ProductDetailPanel product={activeProduct} products={products} />
      </div>
    </div>
  );
}
