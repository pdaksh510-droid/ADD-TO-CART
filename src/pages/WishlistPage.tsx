import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductMedia } from '../components/ProductMedia';
import { formatINR } from '../utils/currency';

export const WishlistPage: React.FC = () => {
  const { products, wishlistIds, toggleWishlist, addToCart } = useStore();
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Saved Wishlist
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>
        <Link to="/products" className="text-sm font-semibold text-[#EA580C] hover:underline">
          Continue Shopping
        </Link>
      </div>

      {savedProducts.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31]">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            Your wishlist is empty
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
            Save favorite items while browsing to compare prices and move them straight to your cart when ready.
          </p>
          <Link
            to="/products"
            className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <div
              key={product.id}
              className="flex flex-col bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              <Link to={`/product/${product.slug}`}>
                <ProductMedia
                  src={product.images[0]}
                  alt={product.title}
                  preset={product.visualPreset}
                  category={product.category}
                  aspectClass="aspect-[4/3]"
                />
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {product.brand} · {product.category}
                </p>
                <Link
                  to={`/product/${product.slug}`}
                  className="text-sm font-semibold text-slate-900 dark:text-white hover:text-[#EA580C] line-clamp-2 mb-3"
                >
                  {product.title}
                </Link>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mb-4">
                  {formatINR(product.price)}
                </p>
                <div className="mt-auto flex items-center gap-2">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={async () => {
                      await addToCart(product, 1);
                      await toggleWishlist(product.id);
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="Remove from wishlist"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
