import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductMedia } from '../components/ProductMedia';
import { formatINR } from '../utils/currency';
import type { CheckoutSummary } from '../types';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    products,
    cartItems,
    savedItems,
    updateCartQuantity,
    removeFromCart,
    toggleSaveForLater,
  } = useStore();

  const [couponInput, setCouponInput] = useState(() => sessionStorage.getItem('shopnova_coupon') || '');
  const [appliedCoupon, setAppliedCoupon] = useState(() => sessionStorage.getItem('shopnova_coupon') || '');
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    if (cartItems.length === 0) {
      setSummary(null);
      return;
    }
    let cancelled = false;
    setValidating(true);

    const payloadItems = cartItems.map((ci) => {
      const prod = products.find((p) => p.id === ci.productId);
      return {
        productId: ci.productId,
        quantity: ci.quantity,
        selectedColor: ci.selectedColor,
        selectedSize: ci.selectedSize,
        fallbackPrice: prod?.price || 0,
        fallbackTitle: prod?.title || '',
        fallbackBrand: prod?.brand || '',
        fallbackCategory: prod?.category || '',
      };
    });

    fetch('/api/checkout/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: payloadItems,
        shippingMethod: 'standard',
        couponCode: appliedCoupon,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && !data.error) {
          setSummary(data as CheckoutSummary);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setValidating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appliedCoupon, cartItems, products]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    setAppliedCoupon(cleaned);
    sessionStorage.setItem('shopnova_coupon', cleaned);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Shopping Cart
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {cartItems.reduce((s, i) => s + i.quantity, 0)} active items in your cart
          </p>
        </div>
        <Link to="/products" className="text-sm font-semibold text-[#EA580C] hover:underline">
          Continue Shopping
        </Link>
      </div>

      {cartItems.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31]">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Your shopping cart is empty</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Add curated items from the storefront or move items up from Saved for Later below.
          </p>
          <Link
            to="/products"
            className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold"
          >
            Shop Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Active Cart Items */}
          <div className="lg:col-span-8 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800">
            {cartItems.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              if (!prod) return null;
              return (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row gap-5">
                  <Link to={`/product/${prod.slug}`} className="shrink-0">
                    <ProductMedia
                      src={prod.images[0]}
                      alt={prod.title}
                      preset={prod.visualPreset}
                      category={prod.category}
                      aspectClass="w-full sm:w-32 h-28 sm:h-24 rounded-xl"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {prod.brand} · {prod.category}
                          </p>
                          <Link
                            to={`/product/${prod.slug}`}
                            className="text-base font-semibold text-slate-900 dark:text-white hover:text-[#EA580C]"
                          >
                            {prod.title}
                          </Link>
                        </div>
                        <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                          {formatINR(prod.price * item.quantity)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Color: {item.selectedColor} · Option: {item.selectedSize} · {formatINR(prod.price)} each
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-lg">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            item.quantity <= 1
                              ? removeFromCart(item.id)
                              : updateCartQuantity(item.id, item.quantity - 1)
                          }
                          className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-mono font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQuantity(item.id, Math.min(prod.stock, item.quantity + 1))}
                          className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => toggleSaveForLater(item.id)}
                          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#0F1E3C] dark:hover:text-white"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          Save for later
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Server-Validated Order Summary */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 lg:sticky lg:top-32">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Order Summary</h2>

            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label htmlFor="cart-coupon" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Promo Code (Try NOVA10, WELCOME15, FLASH20, FREESHIP)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="cart-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono uppercase"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 h-10 rounded-lg bg-[#0F1E3C] dark:bg-slate-700 text-white text-xs font-semibold"
                >
                  Apply
                </button>
              </div>
              {summary?.couponMessage && (
                <p
                  className={`text-xs ${
                    summary.couponApplied
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {summary.couponMessage}
                </p>
              )}
            </form>

            {summary?.stockIssues && summary.stockIssues.length > 0 && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                {summary.stockIssues[0]}
              </div>
            )}

            <div className="space-y-2.5 text-sm pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(summary?.subtotal ?? 0)}</span>
              </div>
              {summary && summary.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount ({summary.couponApplied})</span>
                  <span className="font-mono tabular-nums">-{formatINR(summary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Standard Shipping</span>
                <span className="font-mono tabular-nums">
                  {summary?.shippingCost === 0 ? 'FREE' : formatINR(summary?.shippingCost ?? 0)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Estimated Tax (8%)</span>
                <span className="font-mono tabular-nums">{formatINR(summary?.tax ?? 0)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-900 dark:text-white">Total</span>
                <span className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {validating ? '...' : formatINR(summary?.total ?? 0)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={validating || (summary?.stockIssues?.length ?? 0) > 0}
              onClick={() => navigate('/checkout')}
              className="w-full py-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}

      {/* Saved For Later Section */}
      {savedItems.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Saved for Later ({savedItems.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {savedItems.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              if (!prod) return null;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 flex flex-col gap-3"
                >
                  <ProductMedia
                    src={prod.images[0]}
                    alt={prod.title}
                    preset={prod.visualPreset}
                    category={prod.category}
                    aspectClass="aspect-[4/3] rounded-lg"
                  />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">{prod.title}</p>
                  <p className="text-sm font-bold font-mono tabular-nums">{formatINR(prod.price)}</p>
                  <div className="flex items-center gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => toggleSaveForLater(item.id)}
                      className="flex-1 py-2 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-xs font-semibold"
                    >
                      Move to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
