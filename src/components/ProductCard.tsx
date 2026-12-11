import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Scale, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductMedia } from './ProductMedia';
import { formatINR } from '../utils/currency';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlist, wishlistIds, setQuickViewProduct, compareIds, toggleCompare } =
    useStore();

  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-white dark:bg-[#131C31] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-black/30">
      {/* Media Zone */}
      <div className="relative">
        <Link to={`/product/${product.slug}`} className="block focus:outline-none">
          <ProductMedia
            src={product.images[0]}
            alt={product.title}
            preset={product.visualPreset}
            category={product.category}
            aspectClass="aspect-[4/3]"
          />
        </Link>

        {/* Subtle single corner text marker when discounted or out of stock */}
        {outOfStock ? (
          <span className="absolute top-3 left-3 px-2 py-0.5 text-[11px] font-medium bg-slate-900/90 text-white rounded">
            Out of stock
          </span>
        ) : product.discountPercent >= 15 ? (
          <span className="absolute top-3 left-3 px-2 py-0.5 text-[11px] font-semibold bg-[#EA580C] text-white rounded tabular-nums">
            -{product.discountPercent}%
          </span>
        ) : null}

        {/* Functional Action Overlay Buttons */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center backdrop-blur-sm border transition-colors ${
              isWishlisted
                ? 'bg-[#EA580C] border-[#EA580C] text-white'
                : 'bg-white/90 dark:bg-slate-900/85 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#EA580C]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view product"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/90 dark:bg-slate-900/85 backdrop-blur-sm border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#0F1E3C] dark:hover:text-white transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            aria-label={isCompared ? 'Remove from comparison' : 'Compare product'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center backdrop-blur-sm border transition-colors ${
              isCompared
                ? 'bg-[#0F1E3C] border-[#0F1E3C] text-white'
                : 'bg-white/90 dark:bg-slate-900/85 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#0F1E3C] dark:hover:text-white'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content Zone */}
      <div className="flex flex-col flex-1 p-4">
        {/* Clean unboxed metadata with typographic separator */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1.5 truncate">
          <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{product.brand}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.category}</span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-[15px] font-semibold leading-snug text-slate-900 dark:text-white hover:text-[#EA580C] dark:hover:text-orange-400 transition-colors line-clamp-2 min-h-[2.6rem] mb-2"
        >
          {product.title}
        </Link>

        {/* Rating & Availability */}
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mb-3">
          <span className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-slate-100 tabular-nums">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            {product.rating.toFixed(1)}
          </span>
          <span className="tabular-nums">({product.reviewCount})</span>
          <span aria-hidden="true">·</span>
          <span className={outOfStock ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}>
            {outOfStock ? 'Unavailable' : product.stock <= 10 ? `Only ${product.stock} left` : 'In stock'}
          </span>
        </div>

        {/* Price Baseline & CTA */}
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-xs text-slate-400 line-through font-mono tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {product.deliveryEstimate}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className="w-full py-2.5 px-4 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap bg-[#0F1E3C] hover:bg-[#172B52] dark:bg-[#EA580C] dark:hover:bg-[#C2410C] text-white disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            {outOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
};
