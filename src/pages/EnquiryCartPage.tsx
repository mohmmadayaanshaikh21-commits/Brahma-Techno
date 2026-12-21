import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import { useStore } from '../context/StoreContext';
import { buildEnquirySnapshots } from '../utils/catalog';
import { getMaxPurchasableQuantity } from '../utils/cart';
import { formatINR } from '../utils/formatters';
import { getProductImages } from '../utils/images';
import { validateCustomerName, validateIndianMobile } from '../utils/validation';
import { buildWhatsAppEnquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { ProductImage } from '../components/ProductImage';

interface SubmittedQuoteState {
  enquiryId: string;
  whatsappUrl: string;
  recipientDisplay: string;
  messagePreview: string;
}

export function EnquiryCartPage() {
  const {
    products,
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    createEnquiry,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<'yash' | 'ojus'>('yash');
  const [errors, setErrors] = useState<{ name?: string; mobile?: string }>({});
  const [submittedQuote, setSubmittedQuote] = useState<SubmittedQuoteState | null>(null);
  const [copied, setCopied] = useState(false);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const { items: snapshotItems, estimatedTotal } = useMemo(
    () => buildEnquirySnapshots(cart, products),
    [cart, products]
  );

  const selectedOwner =
    BUSINESS_OWNERS.find((owner) => owner.id === selectedOwnerId) ?? BUSINESS_OWNERS[0];
  const totalUnits = snapshotItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
  e.preventDefault();

  if (snapshotItems.length === 0) return;

  const nameResult = validateCustomerName(customerName);
  const mobileResult = validateIndianMobile(mobileNumber);

  if (!nameResult.valid || !mobileResult.valid) {
    setErrors({
      name: nameResult.error,
      mobile: mobileResult.error,
    });
    return;
  }

  setErrors({});

  try {
    // Save the enquiry to MongoDB first.
    const saved = await createEnquiry({
      customerName,
      mobileNumber,
      notes,
      items: snapshotItems,
      estimatedTotal,
    });

    const formattedMessage = buildWhatsAppEnquiryMessage({
      enquiryId: saved.id,
      customerName,
      mobileNumber,
      items: snapshotItems,
      estimatedTotal,
      notes,
    });

    const whatsappUrl = buildWhatsAppUrl(
      formattedMessage,
      selectedOwner.whatsappNumber
    );

    setSubmittedQuote({
      enquiryId: saved.id,
      whatsappUrl,
      recipientDisplay: `${selectedOwner.name} (${selectedOwner.phoneDisplay})`,
      messagePreview: formattedMessage,
    });

    const link = document.createElement('a');
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(
      `Enquiry ${saved.id} saved and ready on WhatsApp.`,
      'success'
    );
  } catch {
    // createEnquiry already displays the error toast.
    // Do not open WhatsApp if saving to MongoDB fails.
  }
};

  const handleCopyMessage = async () => {
    if (!submittedQuote) return;
    try {
      await navigator.clipboard.writeText(submittedQuote.messagePreview);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed. Please copy the message manually.', 'error');
    }
  };

  if (snapshotItems.length === 0 && !submittedQuote) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[var(--bt-border)] rounded-xl p-10 sm:p-14 text-center">
          <div className="w-12 h-12 rounded-xl bg-[var(--bt-surface-subtle)] text-[var(--bt-heading)] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-display font-bold text-[var(--bt-heading)]">
            Your Enquiry Cart is Empty
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Browse laptops, desktop computers, and accessories to build an enquiry for{' '}
            {BUSINESS_CONFIG.businessTitleCase}.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[var(--bt-interactive)] hover:bg-[var(--bt-interactive-hover)] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Explore Products</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--bt-section-lavender)]/60 min-h-full">
      <div className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
              Enquiry Cart
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Review selected models, adjust quantities, and send your enquiry to{' '}
              {BUSINESS_CONFIG.businessTitleCase} on WhatsApp.
            </p>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-[var(--bt-interactive)] hover:text-[var(--bt-interactive-hover)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Continue Browsing</span>
          </Link>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">

      {/* Confirmation State After Submitting */}
      {submittedQuote && (
        <div
          data-testid="whatsapp-quote-result"
          className="mt-8 bg-white border border-emerald-300 rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono font-semibold text-emerald-700">
                ENQUIRY SAVED (STATUS: PENDING) · REF {submittedQuote.enquiryId}
              </p>
              <h2 className="mt-1 text-xl font-display font-bold text-[var(--bt-heading)]">
                Your WhatsApp Enquiry is Ready
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Recipient:{' '}
                <span className="font-medium text-[var(--bt-ink)]">{submittedQuote.recipientDisplay}</span>.
                If WhatsApp did not open automatically, click below.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={submittedQuote.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[var(--bt-heading)] bg-[var(--bt-surface-subtle)] hover:bg-[var(--bt-surface-subtle-hover)] rounded-lg transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>
          </div>

          <div className="bg-[var(--bt-surface-subtle)] border border-[var(--bt-border)] rounded-lg p-4">
            <div className="text-xs font-medium text-slate-500 mb-2">
              Formatted WhatsApp Message Preview
            </div>
            <pre className="text-xs sm:text-sm font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
              {submittedQuote.messagePreview}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Enquiry reference {submittedQuote.enquiryId} has been recorded locally.
            </span>
            <button
              type="button"
              onClick={() => {
                clearCart();
                setSubmittedQuote(null);
                setCustomerName('');
                setMobileNumber('');
                setNotes('');
              }}
              className="text-xs font-semibold text-slate-600 hover:text-[var(--bt-heading)] underline"
            >
              Clear cart and start new enquiry
            </button>
          </div>
        </div>
      )}

      {snapshotItems.length > 0 && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Selected Items List */}
          <div className="lg:col-span-7 space-y-4">
            {snapshotItems.map((item) => {
              const product = productMap.get(item.productId);
              if (!product) return null;
              const maxQty = getMaxPurchasableQuantity(product);
              const atMax = item.quantity >= maxQty;
              const thumbSrc = getProductImages(product)[0] ?? product.image;
              const hasExplicitStock =
                typeof product.stockQuantity === 'number' && Number.isFinite(product.stockQuantity);

              return (
                <div
                  key={item.productId}
                  className="bg-white border border-[var(--bt-border)] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center transition-shadow hover:shadow-sm"
                >
                  <Link
                    to={`/products/${product.id}`}
                    className="w-full sm:w-28 aspect-[4/3] rounded-lg overflow-hidden bg-[var(--bt-surface-subtle)] shrink-0"
                  >
                    <ProductImage
                      src={thumbSrc}
                      alt={product.name}
                      category={product.category}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-500 font-medium">
                      {product.brand} · {product.sku}
                    </div>
                    <Link
                      to={`/products/${product.id}`}
                      className="mt-0.5 block text-base font-display font-semibold text-[var(--bt-ink)] hover:text-[var(--bt-heading)] line-clamp-2 leading-snug"
                    >
                      {product.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-mono tabular-nums text-slate-600">
                      <span>
                        {product.price > 0 ? `Unit: ${formatINR(product.price)}` : 'Price on enquiry'}
                      </span>
                      {hasExplicitStock && (
                        <span className="text-[11px] text-slate-500">
                          · Stock: {maxQty}
                        </span>
                      )}
                    </div>
                    {atMax && hasExplicitStock && (
                      <div className="mt-1 text-[11px] font-medium text-amber-700">
                        Maximum available stock reached.
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="flex items-center border border-slate-300 rounded-lg bg-[var(--bt-surface-subtle)]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, item.quantity - 1)}
                        aria-label={`Decrease quantity for ${product.name}`}
                        className="w-9 h-9 inline-flex items-center justify-center text-slate-700 hover:bg-[var(--bt-surface-subtle-hover)] rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span
                        data-testid={`cart-item-qty-${product.id}`}
                        className="w-9 text-center text-sm font-mono font-semibold tabular-nums"
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={atMax}
                        onClick={() => updateCartQuantity(product.id, item.quantity + 1)}
                        aria-label={`Increase quantity for ${product.name}`}
                        className="w-9 h-9 inline-flex items-center justify-center text-slate-700 hover:bg-[var(--bt-surface-subtle-hover)] disabled:opacity-35 disabled:cursor-not-allowed rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[96px]">
                      <div className="text-sm font-mono font-semibold tabular-nums text-[var(--bt-heading)]">
                        {item.lineTotal > 0 ? formatINR(item.lineTotal) : 'Enquire'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name} from enquiry`}
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary & Customer Details Form */}
          <div className="lg:col-span-5 bg-white border border-[var(--bt-border)] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-lg font-display font-bold text-[var(--bt-heading)]">Enquiry Summary</h2>
              <div className="mt-4 space-y-2.5 text-sm border-b border-[var(--bt-border)] pb-4">
                <div className="flex justify-between text-slate-600">
                  <span>Selected Models</span>
                  <span className="font-mono tabular-nums font-medium text-[var(--bt-ink)]">
                    {snapshotItems.length}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Total Units</span>
                  <span className="font-mono tabular-nums font-medium text-[var(--bt-ink)]">
                    {totalUnits}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
                  <span className="font-semibold text-[var(--bt-ink)]">Estimated Total</span>
                  <span
                    data-testid="enquiry-estimated-total"
                    className="text-xl font-mono font-bold tabular-nums text-[var(--bt-heading)]"
                  >
                    {estimatedTotal > 0 ? formatINR(estimatedTotal) : 'On Enquiry'}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitEnquiry} noValidate className="space-y-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select WhatsApp Recipient
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {BUSINESS_OWNERS.map((owner) => (
                    <button
                      key={owner.id}
                      type="button"
                      onClick={() => setSelectedOwnerId(owner.id)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        selectedOwnerId === owner.id
                          ? 'bg-[var(--bt-primary)] text-white border-[var(--bt-primary)]'
                          : 'bg-[var(--bt-surface-subtle)] text-slate-700 border-[var(--bt-border)] hover:bg-[var(--bt-surface-subtle-hover)]'
                      }`}
                    >
                      <div className="font-semibold">{owner.name}</div>
                      <div className="font-mono opacity-80 mt-0.5">{owner.phoneDisplay}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Customer / Company Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="customer-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="e.g. Priya Sharma"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-[var(--bt-ink)] focus:outline-none focus:ring-2 ${
                    errors.name
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-300 focus:border-[var(--bt-focus-ring)] focus:ring-[var(--bt-focus-ring)]/20'
                  }`}
                />
                {errors.name && (
                  <p role="alert" className="mt-1 text-xs text-red-600">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="customer-mobile"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Mobile Number (India, 10 digits) <span className="text-red-600">*</span>
                </label>
                <input
                  id="customer-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value);
                    if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
                  }}
                  placeholder="e.g. 9876543210"
                  className={`w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border bg-white text-[var(--bt-ink)] focus:outline-none focus:ring-2 ${
                    errors.mobile
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-300 focus:border-[var(--bt-focus-ring)] focus:ring-[var(--bt-focus-ring)]/20'
                  }`}
                />
                {errors.mobile && (
                  <p role="alert" className="mt-1 text-xs text-red-600">
                    {errors.mobile}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="customer-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Additional Notes (Optional)
                </label>
                <textarea
                  id="customer-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Configuration preferences or bulk enquiry"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white text-[var(--bt-ink)] focus:outline-none focus:border-[var(--bt-focus-ring)] focus:ring-2 focus:ring-[var(--bt-focus-ring)]/20"
                />
              </div>

              <button
                type="submit"
                className="bt-btn w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[var(--bt-interactive)] hover:bg-[var(--bt-interactive-hover)] rounded-lg cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Send Enquiry on WhatsApp</span>
              </button>

              <p className="text-xs text-slate-500 leading-relaxed">
                Sends to <span className="font-medium">{selectedOwner.name}</span> (
                <span className="font-mono">{selectedOwner.phoneDisplay}</span>). Pricing and
                stock availability are confirmed directly on reply.
              </p>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
