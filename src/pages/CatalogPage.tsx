import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'discount_desc';

const ITEMS_PER_PAGE = 9;

export const CatalogPage: React.FC<{ isSearchMode?: boolean }> = ({ isSearchMode = false }) => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, catalogLoading } = useStore();

  const urlQuery = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || '';
  const urlDeals = searchParams.get('deals') === 'true';

  const activeCategoryFromSlug = useMemo(() => {
    if (!slug) return '';
    return categories.find((c) => c.slug === slug)?.name || '';
  }, [categories, slug]);

  const [selectedCategory, setSelectedCategory] = useState<string>(activeCategoryFromSlug || urlCategory || 'All');
  const [localQuery, setLocalQuery] = useState<string>(urlQuery);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number>(0);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [dealsOnly, setDealsOnly] = useState<boolean>(urlDeals);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCategory(activeCategoryFromSlug || urlCategory || 'All');
    setLocalQuery(urlQuery);
    setDealsOnly(urlDeals);
    setPage(1);
  }, [activeCategoryFromSlug, urlCategory, urlQuery, urlDeals]);

  const availableBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : 0;
    const maxP = maxPrice !== '' ? Number(maxPrice) : Infinity;

    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (dealsOnly && !p.isFlashSale && p.discountPercent < 20) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (p.price < minP || p.price > maxP) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (p.rating < minRating) return false;
      if (p.discountPercent < minDiscount) return false;
      if (q) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.subCategory || ''} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating_desc') return [...list].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    if (sortBy === 'discount_desc') return [...list].sort((a, b) => b.discountPercent - a.discountPercent);
    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.reviewCount - a.reviewCount);
  }, [dealsOnly, inStockOnly, localQuery, maxPrice, minDiscount, minPrice, minRating, products, selectedBrands, selectedCategory, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const paginatedProducts = filteredProducts.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const toggleBrand = (brand: string) => {
    setPage(1);
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategory('All');
    setLocalQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSelectedBrands([]);
    setMinRating(0);
    setMinDiscount(0);
    setInStockOnly(false);
    setDealsOnly(false);
    setSortBy('featured');
    setPage(1);
    if (isSearchMode) setSearchParams({});
  };

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (minPrice !== '' || maxPrice !== '' ? 1 : 0) +
    selectedBrands.length +
    (minRating > 0 ? 1 : 0) +
    (minDiscount > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (dealsOnly ? 1 : 0);

  const pageTitle = isSearchMode
    ? localQuery
      ? `Search Results for "${localQuery}"`
      : 'Search Catalog'
    : dealsOnly
    ? 'Flash Deals & Seasonal Offers'
    : selectedCategory !== 'All'
    ? selectedCategory
    : 'All Marketplace Products';

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Filters</h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[#EA580C] hover:underline"
          >
            Clear all ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">Category</h3>
        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setPage(1);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm transition-colors ${
              selectedCategory === 'All'
                ? 'bg-[#0F1E3C] text-white font-medium dark:bg-[#EA580C]'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.name);
                setPage(1);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm transition-colors ${
                selectedCategory === cat.name
                  ? 'bg-[#0F1E3C] text-white font-medium dark:bg-[#EA580C]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">Price Range (₹ INR)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
          />
        </div>
      </div>

      {/* Rating Filter */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">Customer Rating</h3>
        <div className="space-y-1.5">
          {[4.5, 4.0, 3.0].map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="ratingFilter"
                checked={minRating === r}
                onChange={() => {
                  setMinRating(r);
                  setPage(1);
                }}
                className="accent-[#EA580C]"
              />
              <span className="tabular-nums">{r.toFixed(1)}★ & above</span>
            </label>
          ))}
          {minRating > 0 && (
            <button type="button" onClick={() => setMinRating(0)} className="text-xs text-[#EA580C] hover:underline">
              Any rating
            </button>
          )}
        </div>
      </div>

      {/* Discount Filter */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">Minimum Discount</h3>
        <div className="flex flex-wrap gap-1.5">
          {[0, 15, 20, 25].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => {
                setMinDiscount(pct);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                minDiscount === pct
                  ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white dark:border-[#EA580C] dark:bg-[#EA580C]'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {pct === 0 ? 'Any' : `${pct}%+ off`}
            </button>
          ))}
        </div>
      </div>

      {/* Brand Filter */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">Brands</h3>
        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          {availableBrands.map((brand) => (
            <label key={brand} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand)}
                onChange={() => toggleBrand(brand)}
                className="accent-[#EA580C] rounded"
              />
              <span className="truncate">{brand}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability & Deals */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-[#EA580C] rounded"
          />
          In stock only
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={dealsOnly}
            onChange={(e) => {
              setDealsOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-[#EA580C] rounded"
          />
          Flash deals & 20%+ off
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb & Header */}
      <div className="mb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-2">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">Home</Link>
          <span>/</span>
          <span className="text-slate-900 dark:text-white font-medium">{pageTitle}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {pageTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
              Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Inline quick search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={localQuery}
                onChange={(e) => {
                  setLocalQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Refine results..."
                className="h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131C31] text-sm text-slate-900 dark:text-white w-48 sm:w-56"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2 text-slate-800 dark:text-slate-100"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </button>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131C31] text-sm text-slate-900 dark:text-white"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Highest Rated</option>
              <option value="discount_desc">Biggest Savings</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-32 p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
            {filterSidebarContent}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31]">
              <p className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                No products match your current filters
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
                Try broadening your price range, clearing brand filters, or searching another term.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const num = idx + 1;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`w-9 h-9 rounded-lg text-sm font-mono font-semibold tabular-nums ${
                          page === num
                            ? 'bg-[#0F1E3C] dark:bg-[#EA580C] text-white'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white dark:bg-[#0F172A] h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-white">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        </div>
      )}
    </div>
  );
};
