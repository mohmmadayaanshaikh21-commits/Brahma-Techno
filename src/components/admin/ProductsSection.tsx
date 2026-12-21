import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { CategoryItem, Product } from '../../types';
import { categoriesMatch, normalizeCategoryForDisplay } from '../../utils/catalog';
import { getProductImages } from '../../utils/images';
import { formatINR } from '../../utils/formatters';
import { ProductImage } from '../ProductImage';

interface ProductsSectionProps {
  products: Product[];
  categories: CategoryItem[];
  onOpenAdd: () => void;
  onOpenEdit: (product: Product) => void;
  onToggleAvailability: (product: Product) => void;
  onToggleFeatured: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onResetDemoCatalog: () => void;
}

export function ProductsSection({
  products,
  categories,
  onOpenAdd,
  onOpenEdit,
  onToggleAvailability,
  onToggleFeatured,
  onDeleteProduct,
  onResetDemoCatalog,
}: ProductsSectionProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [brandFilter, setBrandFilter] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const brandOptions = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.brand))).sort();
    return ['All', ...unique];
  }, [products]);

  const categoryFilterOptions = useMemo(() => {
    const names = categories.map((c) => c.name);
    for (const p of products) {
      const norm = normalizeCategoryForDisplay(p.category);
      if (!names.some((n) => n.toLowerCase() === norm.toLowerCase())) {
        names.push(norm);
      }
    }
    return ['All', ...names];
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && !categoriesMatch(p.category, categoryFilter)) {
        return false;
      }
      if (brandFilter !== 'All' && p.brand !== brandFilter) {
        return false;
      }
      if (!q) return true;
      return [
        p.name,
        p.brand,
        p.sku,
        p.category,
        p.specs.processor,
        p.specs.ram,
        p.specs.storage,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [products, search, categoryFilter, brandFilter]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative max-w-xs w-full">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, brand, SKU, specs..."
              aria-label="Search admin product list"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            aria-label="Filter products by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          >
            {categoryFilterOptions.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter products by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          >
            {brandOptions.map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All Brands' : b}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {confirmResetOpen ? (
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg text-xs">
              <span className="text-amber-900 font-medium">Restore sample items?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDemoCatalog();
                  setConfirmResetOpen(false);
                }}
                className="px-2 py-1 bg-amber-700 text-white font-semibold rounded cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-2 py-1 bg-white border border-slate-300 text-slate-700 rounded cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore Sample Products</span>
            </button>
          )}
        </div>
      </div>

      <div className="text-xs font-mono tabular-nums text-slate-500">
        Showing {filteredProducts.length} of {products.length} product(s)
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">No products match your search or filter.</p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold text-right">Price (₹)</th>
                  <th className="px-4 py-3 font-semibold text-right">Stock</th>
                  <th className="px-4 py-3 font-semibold">Availability</th>
                  <th className="px-4 py-3 font-semibold text-center">Featured</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const inStock = product.availability === 'In Stock';
                  const hasDiscount =
                    product.discountedPrice !== undefined &&
                    product.discountedPrice > 0 &&
                    product.discountedPrice < product.price;

                  const imageList = getProductImages(product);
                  const mainImg = imageList[0] ?? product.image;

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[240px]">
                          <div className="relative w-12 h-9 rounded overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                            <ProductImage
                              src={mainImg}
                              alt={product.name}
                              category={product.category}
                            />
                            {imageList.length > 1 && (
                              <span
                                title={`${imageList.length} images`}
                                className="absolute bottom-0.5 right-0.5 px-1 text-[9px] font-mono font-bold bg-[#0B1528]/85 text-white rounded leading-tight"
                              >
                                {imageList.length}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-[#0F172A]">{product.name}</div>
                            <div className="text-xs text-slate-500 font-mono">
                              {product.brand} · {product.sku}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {normalizeCategoryForDisplay(product.category)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {hasDiscount ? (
                          <div>
                            <div className="font-semibold text-[#0B1528]">
                              {formatINR(product.discountedPrice!)}
                            </div>
                            <div className="text-[11px] text-slate-400 line-through">
                              {formatINR(product.price)}
                            </div>
                          </div>
                        ) : (
                          <span className="font-semibold text-[#0B1528]">
                            {product.price > 0 ? formatINR(product.price) : 'Enquire'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {product.stockQuantity !== undefined ? product.stockQuantity : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleAvailability(product)}
                          aria-label={`Toggle availability for ${product.name}`}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                            inStock
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                              : 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {inStock ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{product.availability}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleFeatured(product)}
                          aria-label={
                            product.featured
                              ? `Remove ${product.name} from featured`
                              : `Mark ${product.name} as featured`
                          }
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            product.featured
                              ? 'text-amber-600 bg-amber-50 border-amber-200'
                              : 'text-slate-300 bg-white border-slate-200 hover:text-slate-500'
                          }`}
                        >
                          <Star
                            className="w-4 h-4"
                            fill={product.featured ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === product.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(product.id);
                                setConfirmDeleteId(null);
                              }}
                              aria-label={`Confirm delete ${product.name}`}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenEdit(product)}
                              aria-label={`Edit ${product.name}`}
                              className="p-2 text-slate-600 hover:text-[#2563EB] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Delete ${product.name}`}
                              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
