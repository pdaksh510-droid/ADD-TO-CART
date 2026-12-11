import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck, Truck, RotateCcw, CreditCard } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_SHOWCASES, IMG_HERO } from '../data/seedCatalog';
import { ProductCard } from '../components/ProductCard';
import { ProductMedia } from '../components/ProductMedia';
import { formatINR } from '../utils/currency';

type ShowcaseTab = 'trending' | 'bestsellers' | 'toprated' | 'recommended';

function useFlashCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);
  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export const HomePage: React.FC = () => {
  const { products, categories, recentlyViewedIds, catalogLoading } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('trending');
  const countdown = useFlashCountdown();

  const flashSaleProducts = useMemo(
    () => products.filter((p) => p.isFlashSale).slice(0, 4),
    [products]
  );

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4);
  }, [products, recentlyViewedIds]);

  const personalizedProducts = useMemo(() => {
    const viewedCategories = new Set(
      recentlyViewedProducts.map((p) => p.category)
    );
    const scored = [...products].sort((a, b) => {
      const scoreA = (viewedCategories.has(a.category) ? 2 : 0) + a.rating * 0.4 + (a.isFeatured ? 0.5 : 0);
      const scoreB = (viewedCategories.has(b.category) ? 2 : 0) + b.rating * 0.4 + (b.isFeatured ? 0.5 : 0);
      return scoreB - scoreA;
    });
    return scored.slice(0, 8);
  }, [products, recentlyViewedProducts]);

  const displayedShowcase = useMemo(() => {
    if (activeTab === 'trending') return products.filter((p) => p.isTrending).slice(0, 8);
    if (activeTab === 'bestsellers') return products.filter((p) => p.isBestSeller).slice(0, 8);
    if (activeTab === 'toprated') return [...products].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount).slice(0, 8);
    return personalizedProducts;
  }, [activeTab, personalizedProducts, products]);

  return (
    <div className="space-y-16 pb-8">
      {/* 1. Hero Flagship Campaign */}
      <section className="relative bg-[#081020] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium text-orange-400 tracking-wide mb-3">
                Add to Cart Curated Marketplace · Season Collection
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white mb-5">
                Discover More. Shop Smarter.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed mb-8 max-w-lg">
                Flagship acoustics, creator ultrabooks, tailored merino outerwear, and architectural home pieces — verified for craftsmanship and shipped with transparent pricing.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/products"
                  className="px-6 py-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Shop All Products
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/products?deals=true"
                  className="px-5 py-3 rounded-lg border border-white/20 hover:bg-white/10 text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Explore Flash Deals
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/10 min-h-[260px] lg:min-h-[380px]">
              <img
                src={IMG_HERO}
                alt="Add to Cart curated flagship headphones, laptop, ceramic lamp, and navy leather accessories"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#081020]/90 via-[#081020]/40 to-transparent p-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-orange-300 font-medium">Featured Launch</p>
                  <p className="text-base font-semibold text-white">
                    Aether PX9 Titanium & Kestrel Air 14 OLED
                  </p>
                </div>
                <Link
                  to="/category/electronics"
                  className="text-xs font-semibold text-white hover:text-orange-300 inline-flex items-center gap-1"
                >
                  View Electronics <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Service Commitments Strip */}
          <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div className="flex items-start gap-3">
              <Truck className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Free Shipping Over ₹4,999</p>
                <p className="text-xs text-slate-400">Next-day express in metro zones</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Verified Authentic Goods</p>
                <p className="text-xs text-slate-400">Direct partner warranty coverage</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Flexible Payments</p>
                <p className="text-xs text-slate-400">Razorpay Test Mode & Cash on Delivery</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RotateCcw className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">30-Day Easy Returns</p>
                <p className="text-xs text-slate-400">Instant pickup & transparent refunds</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Department (All 14 Categories Accessible) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Shop by Category
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Explore 14 specialized departments across technology, wardrobe, living, and everyday essentials.
            </p>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-[#0F1E3C] dark:text-orange-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group p-4 rounded-xl bg-slate-50 dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 hover:border-[#0F1E3C] dark:hover:border-orange-500 transition-colors flex flex-col justify-between min-h-[92px]"
            >
              <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#EA580C] transition-colors">
                {cat.name}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                {cat.description}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Curated Collections (Trending / Best Sellers / Top Rated / Recommended) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Curated Marketplace Picks
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Switch between trending arrivals, best sellers, top-rated classics, and personalized recommendations.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 self-start overflow-x-auto max-w-full">
            {(
              [
                { id: 'trending', label: 'Trending' },
                { id: 'bestsellers', label: 'Best Sellers' },
                { id: 'toprated', label: 'Top Rated' },
                { id: 'recommended', label: 'Recommended' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-[#0F1E3C] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {catalogLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full" />
                  <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded w-full mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedShowcase.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Limited-Time Flash Deals */}
      <section className="bg-slate-50 dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Flash Deals & Seasonal Savings
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Verified markdowns up to 27% off — combine with code <span className="font-mono font-semibold text-slate-900 dark:text-white">FLASH20</span> on orders over ₹12,000.
              </p>
            </div>
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#0F1E3C] text-white text-sm self-start">
              <Clock className="w-4 h-4 text-orange-400" />
              <span className="text-xs text-slate-300">Ends in</span>
              <span className="font-mono font-bold tabular-nums tracking-wider">{countdown}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {flashSaleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Brand Showcases & Recently Viewed */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        <div>
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Featured Partner Brands
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Direct-from-studio collections curated for durability and design integrity.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BRAND_SHOWCASES.map((brand) => (
              <Link
                key={brand.name}
                to={`/category/${brand.categorySlug}`}
                className="group p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 hover:border-[#0F1E3C] dark:hover:border-orange-500 transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{brand.specialty}</p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#EA580C] transition-colors mt-0.5">
                    {brand.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{brand.tagline}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>

        {recentlyViewedProducts.length > 0 && (
          <div>
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Recently Viewed
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Pick up right where you left off.
                </p>
              </div>
              <Link to="/products" className="text-sm font-semibold text-[#0F1E3C] dark:text-orange-400 hover:underline">
                Keep exploring
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {recentlyViewedProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  className="group flex items-center gap-3.5 p-3 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 hover:border-[#0F1E3C] dark:hover:border-orange-500 transition-colors"
                >
                  <ProductMedia
                    src={p.images[0]}
                    alt={p.title}
                    preset={p.visualPreset}
                    category={p.category}
                    aspectClass="w-20 h-16 rounded-lg shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{p.brand}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#EA580C] line-clamp-1">
                      {p.title}
                    </p>
                    <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                      {formatINR(p.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
