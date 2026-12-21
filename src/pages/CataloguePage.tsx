import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { ProductCategory, SortOption } from '../types';
import { filterAndSortProducts } from '../utils/catalog';
import { ProductCard } from '../components/ProductCard';

const CATEGORY_OPTIONS: Array<{ label: string; value: 'All' | ProductCategory }> = [
  { label: 'All Products', value: 'All' },
  { label: 'Laptops', value: 'Laptops' },
  { label: 'Desktops', value: 'Desktops' },
  { label: 'Accessories', value: 'Accessories' },
];

export function CataloguePage() {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCatParam = searchParams.get('category');
  const validInitialCategory: 'All' | ProductCategory =
    initialCatParam === 'Laptops' ||
    initialCatParam === 'Desktops' ||
    initialCatParam === 'Accessories'
      ? initialCatParam
      : 'All';

  const initialBrandParam = searchParams.get('brand') ?? 'All';

  const [category, setCategory] = useState<'All' | ProductCategory>(validInitialCategory);
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState(initialBrandParam);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [onlyInStock, setOnlyInStock] = useState(false);

  useEffect(() => {
    const param = searchParams.get('category');
    if (param === 'Laptops' || param === 'Desktops' || param === 'Accessories') {
      setCategory(param);
    } else if (!param) {
      setCategory('All');
    }

    const brandParam = searchParams.get('brand');
    if (brandParam) {
      setBrand(brandParam);
    } else {
      setBrand('All');
    }
  }, [searchParams]);

  const handleCategoryChange = (nextCategory: 'All' | ProductCategory) => {
    setCategory(nextCategory);
    if (nextCategory === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', nextCategory);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleBrandChange = (nextBrand: string) => {
    setBrand(nextBrand);
    if (nextBrand === 'All') {
      searchParams.delete('brand');
    } else {
      searchParams.set('brand', nextBrand);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const brands = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.brand))).sort();
    return ['All', ...unique];
  }, [products]);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        search,
        category,
        sortBy,
        brand,
        onlyInStock,
      }),
    [products, search, category, sortBy, brand, onlyInStock]
  );

  const hasActiveFilters =
    search.trim().length > 0 || category !== 'All' || brand !== 'All' || onlyInStock;

  const clearFilters = () => {
    setSearch('');
    setBrand('All');
    setSortBy('featured');
    setOnlyInStock(false);
    searchParams.delete('category');
    searchParams.delete('brand');
    setCategory('All');
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div>
      <div className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
            Products
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Browse laptops, desktop computers, and accessories. Add items to your cart to submit a
            WhatsApp enquiry.
          </p>
        </div>
      </div>

      <div className="bg-[var(--bt-section-lavender)]/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          {/* Category Segmented Tabs + Search/Sort Controls */}
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div
                role="group"
                aria-label="Filter by product category"
                className="inline-flex items-center gap-1 p-1 bg-[var(--bt-segmented-bg)] rounded-lg self-start max-w-full overflow-x-auto"
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleCategoryChange(opt.value)}
                      className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[var(--bt-primary)] text-white shadow-sm'
                          : 'text-[var(--bt-ink)] hover:text-[var(--bt-heading)] hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative flex-1 max-w-md">
                <label htmlFor="catalogue-search" className="sr-only">
                  Search products by model, brand, processor, or SKU
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="catalogue-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search model, brand, CPU, or SKU..."
                  className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[var(--bt-border)] rounded-lg text-[var(--bt-ink)] placeholder:text-slate-400 focus:outline-none focus:border-[var(--bt-focus-ring)] focus:ring-2 focus:ring-[var(--bt-focus-ring)]/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Secondary Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[var(--bt-border)] rounded-xl px-4 py-3">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--bt-interactive)]" aria-hidden="true" />
                  <span>Refine:</span>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="brand-filter" className="text-xs font-medium text-slate-600">
                    Brand
                  </label>
                  <select
                    id="brand-filter"
                    value={brand}
                    onChange={(e) => handleBrandChange(e.target.value)}
                    className="text-sm bg-[var(--bt-surface-subtle)] border border-[var(--bt-border)] rounded-lg px-2.5 py-1.5 text-[var(--bt-ink)] focus:outline-none focus:border-[var(--bt-focus-ring)]"
                  >
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b === 'All' ? 'All Brands' : b}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 accent-[var(--bt-interactive)]"
                  />
                  <span>In Stock Only</span>
                </label>
              </div>

              <div className="flex items-center gap-4 ml-auto">
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Showing {filteredProducts.length} of {products.length}
                </span>

                <div className="flex items-center gap-2">
                  <label htmlFor="sort-select" className="text-xs font-medium text-slate-600">
                    Sort
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="text-sm bg-[var(--bt-surface-subtle)] border border-[var(--bt-border)] rounded-lg px-2.5 py-1.5 text-[var(--bt-ink)] focus:outline-none focus:border-[var(--bt-focus-ring)]"
                  >
                    <option value="featured">Featured First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name-asc">Name: A to Z</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Results Grid or Empty State */}
          {filteredProducts.length === 0 ? (
            <div className="mt-10 bg-white border border-[var(--bt-border)] rounded-xl p-12 text-center">
              <h2 className="text-lg font-display font-semibold text-[var(--bt-ink)]">
                No matching products found
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                Try adjusting your search keywords, switching categories, or clearing active filters.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="bt-btn mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[var(--bt-interactive)] hover:bg-[var(--bt-interactive-hover)] rounded-lg"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div
              data-testid="catalogue-grid"
              className="bt-stagger-ready mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredProducts.map((product, idx) => (
                <ProductCard key={product.id} product={product} staggerIndex={idx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
