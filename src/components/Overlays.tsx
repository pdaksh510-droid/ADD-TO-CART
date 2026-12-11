import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductMedia } from './ProductMedia';
import { formatINR, FREE_SHIPPING_THRESHOLD } from '../utils/currency';

export const Overlays: React.FC = () => {
  const navigate = useNavigate();
  const {
    products,
    cartItems,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    wishlistIds,
    compareIds,
    toggleCompare,
    clearCompare,
    compareDrawerOpen,
    setCompareDrawerOpen,
    toasts,
    dismissToast,
  } = useStore();

  const [qvColor, setQvColor] = useState('');
  const [qvSize, setQvSize] = useState('');
  const [qvQty, setQvQty] = useState(1);

  const comparedProducts = products.filter((p) => compareIds.includes(p.id));

  return (
    <>
      {/* Slide-Over Cart Drawer */}
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-950/55" onClick={() => setCartDrawerOpen(false)} />
          <aside className="relative w-full max-w-md bg-white dark:bg-[#0F172A] h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#EA580C]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Shopping Cart ({cartItems.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Close cart drawer"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-4">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <p className="text-base font-semibold text-slate-900 dark:text-white mb-1">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                    Explore our curated electronics, apparel, and home collections.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('/products');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-medium"
                  >
                    Browse Products
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cartItems.map((item) => {
                    const prod = products.find((p) => p.id === item.productId);
                    if (!prod) return null;
                    return (
                      <div key={item.id} className="py-4 flex gap-4">
                        <Link
                          to={`/product/${prod.slug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="shrink-0"
                        >
                          <ProductMedia
                            src={prod.images[0]}
                            alt={prod.title}
                            preset={prod.visualPreset}
                            category={prod.category}
                            aspectClass="w-20 h-16 rounded-lg"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${prod.slug}`}
                            onClick={() => setCartDrawerOpen(false)}
                            className="text-sm font-semibold text-slate-900 dark:text-white hover:text-[#EA580C] line-clamp-1"
                          >
                            {prod.title}
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {item.selectedColor} · {item.selectedSize}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() =>
                                  item.quantity <= 1
                                    ? removeFromCart(item.id)
                                    : updateCartQuantity(item.id, item.quantity - 1)
                                }
                                className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => updateCartQuantity(item.id, Math.min(prod.stock, item.quantity + 1))}
                                className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                                {formatINR(prod.price * item.quantity)}
                              </span>
                              <button
                                type="button"
                                aria-label="Remove item"
                                onClick={() => removeFromCart(item.id)}
                                className="text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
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

            {cartItems.length > 0 && (
              <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131C31] space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
                  <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatINR(cartSubtotal)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {cartSubtotal >= FREE_SHIPPING_THRESHOLD
                    ? 'You unlocked free standard shipping.'
                    : `Add ${formatINR(FREE_SHIPPING_THRESHOLD - cartSubtotal)} more for free standard shipping.`}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('/cart');
                    }}
                    className="py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    View Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('/checkout');
                    }}
                    className="py-2.5 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    Checkout
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65">
          <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
            <ProductMedia
              src={quickViewProduct.images[0]}
              alt={quickViewProduct.title}
              preset={quickViewProduct.visualPreset}
              category={quickViewProduct.category}
              aspectClass="aspect-[4/3] md:aspect-auto md:h-full"
            />
            <div className="p-6 flex flex-col">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {quickViewProduct.brand} · {quickViewProduct.category}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {quickViewProduct.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickViewProduct(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-2">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {quickViewProduct.rating.toFixed(1)}
                </span>
                <span>({quickViewProduct.reviewCount} reviews)</span>
                <span>·</span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {quickViewProduct.stock > 0 ? `${quickViewProduct.stock} in stock` : 'Out of stock'}
                </span>
              </div>

              <div className="flex items-baseline gap-2.5 mt-4">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatINR(quickViewProduct.price)}
                </span>
                {quickViewProduct.originalPrice > quickViewProduct.price && (
                  <>
                    <span className="text-sm text-slate-400 line-through font-mono tabular-nums">
                      {formatINR(quickViewProduct.originalPrice)}
                    </span>
                    <span className="text-xs font-semibold text-[#EA580C]">
                      Save {quickViewProduct.discountPercent}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 line-clamp-3">
                {quickViewProduct.description}
              </p>

              {/* Variants */}
              <div className="mt-4 space-y-3">
                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Color: {qvColor || quickViewProduct.colors[0]}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {quickViewProduct.colors.map((c) => {
                      const active = (qvColor || quickViewProduct.colors[0]) === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setQvColor(c)}
                          className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                            active
                              ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white dark:border-[#EA580C] dark:bg-[#EA580C]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Option / Size: {qvSize || quickViewProduct.sizes[0]}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {quickViewProduct.sizes.map((s) => {
                      const active = (qvSize || quickViewProduct.sizes[0]) === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setQvSize(s)}
                          className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                            active
                              ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white dark:border-[#EA580C] dark:bg-[#EA580C]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-auto pt-5 flex items-center gap-2.5">
                <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg h-10">
                  <button
                    type="button"
                    onClick={() => setQvQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-full flex items-center justify-center text-slate-600 dark:text-slate-300"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-mono tabular-nums">{qvQty}</span>
                  <button
                    type="button"
                    onClick={() => setQvQty((q) => Math.min(quickViewProduct.stock, q + 1))}
                    className="w-8 h-full flex items-center justify-center text-slate-600 dark:text-slate-300"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={quickViewProduct.stock <= 0}
                  onClick={() => {
                    addToCart(
                      quickViewProduct,
                      qvQty,
                      qvColor || quickViewProduct.colors[0],
                      qvSize || quickViewProduct.sizes[0]
                    );
                    setQuickViewProduct(null);
                    setQvColor('');
                    setQvSize('');
                    setQvQty(1);
                  }}
                  className="flex-1 h-10 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold disabled:opacity-45"
                >
                  Add to Cart
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(quickViewProduct.id)}
                  aria-label="Toggle wishlist"
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center ${
                    wishlistIds.includes(quickViewProduct.id)
                      ? 'border-[#EA580C] text-[#EA580C]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlistIds.includes(quickViewProduct.id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              <Link
                to={`/product/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="mt-3 text-center text-xs font-semibold text-[#0F1E3C] dark:text-orange-400 hover:underline"
              >
                View full specifications, gallery & customer reviews
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Price & Spec Comparison Modal */}
      {compareDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65">
          <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Product Price & Spec Comparison
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Comparing {comparedProducts.length} selected products side by side
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearCompare}
                  className="text-xs font-medium text-rose-600 hover:underline"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setCompareDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-auto p-6">
              {comparedProducts.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Select the scale icon on any product card to compare prices and specifications.
                </p>
              ) : (
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <th className="py-3 pr-4 text-left text-xs font-semibold text-slate-500 w-36">Attribute</th>
                      {comparedProducts.map((p) => (
                        <th key={p.id} className="py-3 px-4 text-left align-top min-w-[200px]">
                          <div className="flex justify-between items-start gap-2 mb-2">
                            <Link
                              to={`/product/${p.slug}`}
                              onClick={() => setCompareDrawerOpen(false)}
                              className="font-semibold text-slate-900 dark:text-white hover:text-[#EA580C] line-clamp-2"
                            >
                              {p.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleCompare(p.id)}
                              className="text-slate-400 hover:text-rose-600 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <ProductMedia
                            src={p.images[0]}
                            alt={p.title}
                            preset={p.visualPreset}
                            category={p.category}
                            aspectClass="aspect-[4/3] rounded-lg"
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-500">Price</td>
                      {comparedProducts.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatINR(p.price)}{' '}
                          {p.discountPercent > 0 && (
                            <span className="text-xs font-normal text-[#EA580C]">(-{p.discountPercent}%)</span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-500">Brand</td>
                      {comparedProducts.map((p) => (
                        <td key={p.id} className="py-3 px-4 text-slate-700 dark:text-slate-300">{p.brand}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-500">Rating</td>
                      {comparedProducts.map((p) => (
                        <td key={p.id} className="py-3 px-4 tabular-nums">
                          {p.rating.toFixed(1)} ★ ({p.reviewCount} reviews)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-500">Availability</td>
                      {comparedProducts.map((p) => (
                        <td key={p.id} className="py-3 px-4 text-slate-700 dark:text-slate-300">
                          {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'} · {p.deliveryEstimate}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-500">Action</td>
                      {comparedProducts.map((p) => (
                        <td key={p.id} className="py-3 px-4">
                          <button
                            type="button"
                            disabled={p.stock <= 0}
                            onClick={() => addToCart(p, 1)}
                            className="px-3.5 py-2 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-xs font-semibold disabled:opacity-45"
                          >
                            Add to Cart
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-[#0F1E3C] dark:bg-slate-800 text-white shadow-xl border border-slate-700/70 text-sm"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-orange-400 shrink-0" />
            )}
            <span className="flex-1 text-xs sm:text-sm">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
};
