import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../../config/businessConfig';
import type { AvailabilityStatus, CategoryItem, Product, ProductCategory } from '../../types';
import { normalizeCategoryForDisplay } from '../../utils/catalog';
import {
  getProductImages,
  isValidImageSource,
  moveItemInArray,
  syncProductImageFields,
  validateImageFile,
} from '../../utils/images';
import { validateProductForm } from '../../utils/validation';
import { ProductImage } from '../ProductImage';

interface ProductFormModalProps {
  initialProduct?: Product | null;
  categories: CategoryItem[];
  onClose: () => void;
  onSave: (
    data: Omit<Product, 'id' | 'updatedAt'>
  ) => Promise<{ ok: boolean; error?: string }>;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read file.'));
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function ProductFormModal({
  initialProduct,
  categories,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const isEditing = Boolean(initialProduct);

  const initialCategoryValue = initialProduct
    ? normalizeCategoryForDisplay(initialProduct.category)
    : categories[0]?.name ?? 'Laptops';

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [brand, setBrand] = useState(initialProduct?.brand ?? 'Dell');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [category, setCategory] = useState<ProductCategory>(initialCategoryValue);
  const [price, setPrice] = useState(initialProduct ? String(initialProduct.price) : '');
  const [discountedPrice, setDiscountedPrice] = useState(
    initialProduct?.discountedPrice !== undefined ? String(initialProduct.discountedPrice) : ''
  );
  const [stockQuantity, setStockQuantity] = useState(
    initialProduct?.stockQuantity !== undefined ? String(initialProduct.stockQuantity) : ''
  );
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    initialProduct?.availability ?? 'In Stock'
  );
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);

  const [productImages, setProductImages] = useState<string[]>(() =>
    initialProduct ? getProductImages(initialProduct) : []
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [editingImageIdx, setEditingImageIdx] = useState<number | null>(null);
  const [editingImageValue, setEditingImageValue] = useState('');

  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? ''
  );
  const [fullDescription, setFullDescription] = useState(
    initialProduct?.fullDescription ?? ''
  );

  const [processor, setProcessor] = useState(initialProduct?.specs.processor ?? '');
  const [ram, setRam] = useState(initialProduct?.specs.ram ?? '');
  const [storage, setStorage] = useState(initialProduct?.specs.storage ?? '');
  const [display, setDisplay] = useState(initialProduct?.specs.display ?? '');
  const [graphics, setGraphics] = useState(initialProduct?.specs.graphics ?? '');
  const [os, setOs] = useState(initialProduct?.specs.os ?? 'Windows 11 Pro');
  const [ports, setPorts] = useState(initialProduct?.specs.ports ?? '');
  const [weight, setWeight] = useState(initialProduct?.specs.weight ?? '');
  const [warranty, setWarranty] = useState(
    initialProduct?.specs.warranty ?? 'Contact Brahma Techno for warranty terms'
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const categoryOptions = Array.from(
    new Set([
      ...categories.map((c) => c.name),
      ...(category ? [String(category)] : []),
    ])
  );

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const validFiles: File[] = [];
    const fileErrors: string[] = [];

    for (const file of files) {
      const check = validateImageFile(file);
      if (!check.valid) {
        fileErrors.push(check.error ?? `"${file.name}" is invalid.`);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length > 0) {
      try {
        const dataUrls = await Promise.all(validFiles.map((f) => readFileAsDataUrl(f)));
        setProductImages((prev) => [...prev, ...dataUrls]);
        setSubmitError(null);
      } catch {
        fileErrors.push('Could not read one or more selected image files.');
      }
    }

    setImageError(fileErrors.length > 0 ? fileErrors.join(' ') : null);
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) {
      setImageError('Enter an image URL or path before adding.');
      return;
    }
    if (!isValidImageSource(trimmed)) {
      setImageError('Enter a valid image URL (https://, http://, or local /path).');
      return;
    }
    if (productImages.includes(trimmed)) {
      setImageError('This image URL is already in the product gallery.');
      return;
    }
    setProductImages((prev) => [...prev, trimmed]);
    setNewImageUrl('');
    setImageError(null);
  };

  const handleRemoveImage = (idx: number) => {
    setProductImages((prev) => prev.filter((_, i) => i !== idx));
    if (editingImageIdx === idx) {
      setEditingImageIdx(null);
      setEditingImageValue('');
    } else if (editingImageIdx !== null && idx < editingImageIdx) {
      setEditingImageIdx(editingImageIdx - 1);
    }
  };

  const handleMoveImage = (fromIdx: number, toIdx: number) => {
    setProductImages((prev) => moveItemInArray(prev, fromIdx, toIdx));
    setEditingImageIdx(null);
  };

  const handleSetAsMain = (idx: number) => {
    if (idx === 0) return;
    setProductImages((prev) => moveItemInArray(prev, idx, 0));
    setEditingImageIdx(null);
  };

  const handleStartEditImage = (idx: number) => {
    setEditingImageIdx(idx);
    setEditingImageValue(productImages[idx]);
    setImageError(null);
  };

  const handleSaveEditImage = (idx: number) => {
    const trimmed = editingImageValue.trim();
    if (!isValidImageSource(trimmed)) {
      setImageError('Please enter a valid image URL or path.');
      return;
    }
    setProductImages((prev) => prev.map((img, i) => (i === idx ? trimmed : img)));
    setEditingImageIdx(null);
    setEditingImageValue('');
    setImageError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  const numericPrice = price.trim() === '' ? 0 : Number(price);
  const numericDiscount =
    discountedPrice.trim() === '' ? undefined : Number(discountedPrice);
  const numericStock =
    stockQuantity.trim() === '' ? undefined : Number(stockQuantity);

  const validationErrors = validateProductForm({
    name,
    brand,
    sku,
    price: numericPrice,
    discountedPrice: numericDiscount,
    stockQuantity: numericStock,
    shortDescription,
    fullDescription,
    processor,
    ram,
    storage,
  });

  if (productImages.length === 0) {
    validationErrors.images = 'Please add at least one product image.';
  }

  if (Object.keys(validationErrors).length > 0) {
    setErrors(validationErrors);
    if (validationErrors.images) {
      setImageError(validationErrors.images);
    }
    return;
  }

  setErrors({});
  setImageError(null);
  setSubmitError(null);

  const syncedImages = syncProductImageFields(productImages);

  try {
    const result = await onSave({
      name: name.trim(),
      brand: brand.trim(),
      sku: sku.trim().toUpperCase(),
      category,
      price: Math.round(numericPrice),
      discountedPrice:
        numericDiscount !== undefined && numericDiscount > 0
          ? Math.round(numericDiscount)
          : undefined,
      stockQuantity:
        numericStock !== undefined
          ? Math.max(0, Math.floor(numericStock))
          : undefined,
      availability,
      featured,
      isDemo: false,
      image: syncedImages.image,
      additionalImages: syncedImages.additionalImages,
      images: syncedImages.images,
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      specs: {
        processor: processor.trim(),
        ram: ram.trim(),
        storage: storage.trim(),
        display: display.trim() || 'Standard Configuration',
        graphics: graphics.trim() || 'Integrated Graphics',
        os: os.trim() || 'Windows 11',
        warranty: warranty.trim() || 'Contact Brahma Techno for warranty terms',
        ports: ports.trim() || undefined,
        weight: weight.trim() || undefined,
      },
    });

    if (!result.ok) {
      setSubmitError(result.error || 'Failed to save product.');
      return;
    }

    onClose();
  } catch (error) {
    setSubmitError(
      error instanceof Error
        ? error.message
        : 'Failed to save product.'
    );
  }
};

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-xl bt-modal-enter">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="product-modal-title" className="text-lg font-display font-bold text-[#0B1528]">
            {isEditing ? `Edit Product — ${initialProduct?.name}` : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 overflow-y-auto space-y-6">
          {submitError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {submitError}
            </div>
          )}

          {/* Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prod-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Product Name <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. HP EliteBook 840 G10"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="prod-brand" className="block text-xs font-semibold text-slate-700 mb-1">
                Brand <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-brand"
                type="text"
                list="brahma-brand-options"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Dell / HP / Lenovo / ASUS / Acer"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <datalist id="brahma-brand-options">
                {BUSINESS_CONFIG.popularBrands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
              {errors.brand && <p className="mt-1 text-xs text-red-600">{errors.brand}</p>}
            </div>

            <div>
              <label htmlFor="prod-sku" className="block text-xs font-semibold text-slate-700 mb-1">
                SKU Code <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. HP-EB840-G10"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.sku && <p className="mt-1 text-xs text-red-600">{errors.sku}</p>}
            </div>

            <div>
              <label htmlFor="prod-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Product Category
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prod-availability" className="block text-xs font-semibold text-slate-700 mb-1">
                Availability Status
              </label>
              <select
                id="prod-availability"
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="In Stock">In Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold text-slate-700 mb-1">
                Price in INR (₹) <span className="text-slate-400 font-normal">(0 = Enquire)</span>
              </label>
              <input
                id="prod-price"
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 92500"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price}</p>}
            </div>

            <div>
              <label
                htmlFor="prod-discount-price"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Discounted Price in INR (₹) <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="prod-discount-price"
                type="number"
                min="0"
                step="1"
                value={discountedPrice}
                onChange={(e) => setDiscountedPrice(e.target.value)}
                placeholder="Optional offer price"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.discountedPrice && (
                <p className="mt-1 text-xs text-red-600">{errors.discountedPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-stock-qty" className="block text-xs font-semibold text-slate-700 mb-1">
                Stock Quantity <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="prod-stock-qty"
                type="number"
                min="0"
                step="1"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="e.g. 12"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.stockQuantity && (
                <p className="mt-1 text-xs text-red-600">{errors.stockQuantity}</p>
              )}
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#2563EB]"
                />
                <span>Featured Product (Show on Homepage)</span>
              </label>
            </div>
          </div>

          {/* Dynamic Unlimited Product Image Manager */}
          <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50/70 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                  Product Images ({productImages.length})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Add as many images as needed. The first image is automatically used as the main product thumbnail.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1528] hover:bg-[#162744] rounded-lg cursor-pointer self-start transition-colors shrink-0">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Images</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  onChange={(e) => void handleMultiFileUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>

            {/* Add by URL Row */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="prod-new-image-url"
                type="text"
                value={newImageUrl}
                onChange={(e) => {
                  setNewImageUrl(e.target.value);
                  if (imageError) setImageError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddImageUrl();
                  }
                }}
                placeholder="Paste image URL (https://...) or local path (/src/assets/...)"
                aria-label="Add product image URL"
                className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B1528] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer whitespace-nowrap transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Image</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-500">
              Accepted formats: JPG, PNG, WebP, GIF · Max 1.2 MB per uploaded file. No fixed image count limit.
            </div>

            {(imageError || errors.images) && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
              >
                {imageError || errors.images}
              </div>
            )}

            {/* Empty State */}
            {productImages.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-lg bg-white p-6 text-center space-y-2">
                <ImagePlus className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-xs font-medium text-slate-600">
                  No images added yet. Upload files from your device or paste an image URL above.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {productImages.map((imgSrc, idx) => {
                  const isMain = idx === 0;
                  const isDataUrl = imgSrc.startsWith('data:image/');
                  const isEditingThis = editingImageIdx === idx;

                  return (
                    <div
                      key={`${idx}-${imgSrc.slice(0, 28)}`}
                      className={`rounded-lg border bg-white overflow-hidden flex flex-col transition-shadow ${
                        isMain ? 'border-[#2563EB] ring-1 ring-[#2563EB]/25' : 'border-slate-200'
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                        <ProductImage
                          src={imgSrc}
                          alt={isMain ? 'Main product thumbnail' : `Product image ${idx + 1}`}
                          category={category}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-1.5 left-1.5 px-2 py-0.5 text-[10px] font-semibold rounded shadow-sm ${
                            isMain
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#0B1528]/80 text-white'
                          }`}
                        >
                          {isMain ? 'Main Thumbnail' : `Image #${idx + 1}`}
                        </span>
                      </div>

                      <div className="p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                        {isEditingThis ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={editingImageValue}
                              onChange={(e) => setEditingImageValue(e.target.value)}
                              aria-label={`Edit URL for image ${idx + 1}`}
                              className="w-full px-2 py-1 text-[11px] font-mono border border-[#2563EB] rounded bg-white focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSaveEditImage(idx)}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingImageIdx(null)}
                                className="px-2 py-1 text-[11px] text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            className="text-[11px] font-mono text-slate-500 truncate"
                            title={isDataUrl ? 'Uploaded local image' : imgSrc}
                          >
                            {isDataUrl ? 'Uploaded image file' : imgSrc}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveImage(idx, idx - 1)}
                              aria-label={`Move image ${idx + 1} earlier`}
                              title="Move earlier"
                              className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === productImages.length - 1}
                              onClick={() => handleMoveImage(idx, idx + 1)}
                              aria-label={`Move image ${idx + 1} later`}
                              title="Move later"
                              className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            {!isMain && (
                              <button
                                type="button"
                                onClick={() => handleSetAsMain(idx)}
                                aria-label={`Set image ${idx + 1} as main image`}
                                title="Set as Main Thumbnail"
                                className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded border border-blue-200 bg-blue-50 text-[#2563EB] hover:bg-blue-100 text-[10px] font-semibold cursor-pointer"
                              >
                                <Star className="w-3 h-3" />
                                <span>Main</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEditImage(idx)}
                              aria-label={`Edit image ${idx + 1} URL`}
                              title="Edit image URL"
                              className="p-1 rounded border border-slate-200 text-slate-600 hover:text-[#2563EB] hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              aria-label={`Remove image ${idx + 1}`}
                              title="Remove image"
                              className="p-1 rounded border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Descriptions */}
          <div className="space-y-4">
            <div>
              <label htmlFor="prod-short-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Short Description (Card Summary) <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-short-desc"
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="e.g. Intel Core i7, 16GB RAM, 512GB NVMe SSD, 14-inch IPS."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.shortDescription && (
                <p className="mt-1 text-xs text-red-600">{errors.shortDescription}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-full-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Product Description <span className="text-red-600">*</span>
              </label>
              <textarea
                id="prod-full-desc"
                rows={3}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Detailed hardware overview, build quality, and ideal use cases..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              {errors.fullDescription && (
                <p className="mt-1 text-xs text-red-600">{errors.fullDescription}</p>
              )}
            </div>
          </div>

          {/* Technical Specifications */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Technical Specifications
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="spec-processor" className="block text-xs font-semibold text-slate-700 mb-1">
                  Processor / Core <span className="text-red-600">*</span>
                </label>
                <input
                  id="spec-processor"
                  type="text"
                  value={processor}
                  onChange={(e) => setProcessor(e.target.value)}
                  placeholder="e.g. Intel Core Ultra 7 155H"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {errors.processor && <p className="mt-1 text-xs text-red-600">{errors.processor}</p>}
              </div>

              <div>
                <label htmlFor="spec-ram" className="block text-xs font-semibold text-slate-700 mb-1">
                  Memory (RAM / Compatibility) <span className="text-red-600">*</span>
                </label>
                <input
                  id="spec-ram"
                  type="text"
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  placeholder="e.g. 16GB LPDDR5x"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {errors.ram && <p className="mt-1 text-xs text-red-600">{errors.ram}</p>}
              </div>

              <div>
                <label htmlFor="spec-storage" className="block text-xs font-semibold text-slate-700 mb-1">
                  Storage / Capacity <span className="text-red-600">*</span>
                </label>
                <input
                  id="spec-storage"
                  type="text"
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder="e.g. 512GB PCIe Gen 4 SSD"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {errors.storage && <p className="mt-1 text-xs text-red-600">{errors.storage}</p>}
              </div>

              <div>
                <label htmlFor="spec-display" className="block text-xs font-semibold text-slate-700 mb-1">
                  Display
                </label>
                <input
                  id="spec-display"
                  type="text"
                  value={display}
                  onChange={(e) => setDisplay(e.target.value)}
                  placeholder="e.g. 14-inch WUXGA IPS Anti-Glare"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="spec-graphics" className="block text-xs font-semibold text-slate-700 mb-1">
                  Graphics
                </label>
                <input
                  id="spec-graphics"
                  type="text"
                  value={graphics}
                  onChange={(e) => setGraphics(e.target.value)}
                  placeholder="e.g. Intel Arc Graphics"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="spec-os" className="block text-xs font-semibold text-slate-700 mb-1">
                  Operating System
                </label>
                <input
                  id="spec-os"
                  type="text"
                  value={os}
                  onChange={(e) => setOs(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="spec-ports" className="block text-xs font-semibold text-slate-700 mb-1">
                  Ports &amp; Connectivity
                </label>
                <input
                  id="spec-ports"
                  type="text"
                  value={ports}
                  onChange={(e) => setPorts(e.target.value)}
                  placeholder="e.g. 2× Thunderbolt 4, HDMI 2.1"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="spec-weight" className="block text-xs font-semibold text-slate-700 mb-1">
                  Weight / Form Factor
                </label>
                <input
                  id="spec-weight"
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g. 1.42 kg"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="spec-warranty" className="block text-xs font-semibold text-slate-700 mb-1">
                  Warranty / Notes
                </label>
                <input
                  id="spec-warranty"
                  type="text"
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
