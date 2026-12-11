import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, MapPin, Plus, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  EXPRESS_SHIPPING_FEE,
  formatINR,
  FREE_SHIPPING_THRESHOLD,
  SAME_DAY_SHIPPING_FEE,
  STANDARD_SHIPPING_FEE,
} from '../utils/currency';
import type { Address, CheckoutSummary, ShippingMethod } from '../types';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    userProfile,
    isEmailVerified,
    products,
    cartItems,
    addresses,
    saveAddress,
    notify,
  } = useStore();

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddressForm, setShowAddressForm] = useState<boolean>(false);
  const [editingAddressId, setEditingAddressId] = useState<string | undefined>(undefined);

  const [formState, setFormState] = useState({
    label: 'Home',
    fullName: userProfile?.displayName || user?.displayName || '',
    phone: userProfile?.phone || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
    isDefault: true,
  });

  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [couponInput, setCouponInput] = useState(() => sessionStorage.getItem('shopnova_coupon') || '');
  const [appliedCoupon, setAppliedCoupon] = useState(() => sessionStorage.getItem('shopnova_coupon') || '');
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(def.id);
    } else if (addresses.length === 0) {
      setShowAddressForm(true);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (cartItems.length === 0) return;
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
        shippingMethod,
        couponCode: appliedCoupon,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && !data.error) {
          setSummary(data as CheckoutSummary);
        }
      })
      .finally(() => {
        if (!cancelled) setValidating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appliedCoupon, cartItems, products, shippingMethod]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Sign in to complete checkout
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your shopping cart is preserved. Sign in so we can save your delivery address and order history securely.
          </p>
          <Link
            to="/login?redirect=/checkout"
            className="inline-flex px-6 py-3 rounded-lg bg-[#EA580C] text-white text-sm font-semibold"
          >
            Sign In to Continue
          </Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-3">
          No items ready for checkout
        </h1>
        <Link to="/products" className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] text-white text-sm font-semibold">
          Browse Products
        </Link>
      </div>
    );
  }

  const handleSaveAddressForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      formState.fullName.trim().length < 2 ||
      formState.phone.trim().length < 6 ||
      formState.street.trim().length < 4 ||
      formState.city.trim().length < 2 ||
      formState.postalCode.trim().length < 3
    ) {
      notify('Please fill out all required shipping address fields.', 'error');
      return;
    }
    const saved = await saveAddress(formState, editingAddressId);
    if (saved) {
      setSelectedAddressId(saved.id);
      setShowAddressForm(false);
      setEditingAddressId(undefined);
    }
  };

  const startEditAddress = (addr: Address) => {
    setEditingAddressId(addr.id);
    setFormState({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
      isDefault: addr.isDefault,
    });
    setShowAddressForm(true);
  };

  const handleContinueToPayment = () => {
    if (!isEmailVerified) {
      notify('Please verify your email address before placing an order.', 'error');
      return;
    }
    const chosenAddress = addresses.find((a) => a.id === selectedAddressId);
    if (!chosenAddress) {
      notify('Please select or save a delivery address first.', 'error');
      return;
    }
    if (!summary || summary.stockIssues.length > 0) {
      notify('Please resolve inventory availability issues before continuing.', 'error');
      return;
    }

    const checkoutDraft = {
      address: {
        label: chosenAddress.label,
        fullName: chosenAddress.fullName,
        phone: chosenAddress.phone,
        street: chosenAddress.street,
        city: chosenAddress.city,
        state: chosenAddress.state,
        postalCode: chosenAddress.postalCode,
        country: chosenAddress.country,
      },
      shippingMethod,
      couponCode: appliedCoupon,
      summary,
      idempotencyKey: `idem_${user.uid.slice(0, 8)}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    };
    sessionStorage.setItem('shopnova_checkout_draft', JSON.stringify(checkoutDraft));
    navigate('/payment');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
          Step 1 of 2 · Shipping & Review
        </p>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Secure Checkout
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery Address & Shipping Method */}
        <div className="lg:col-span-8 space-y-6">
          {/* Address Section */}
          <section className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#EA580C]" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Delivery Address</h2>
              </div>
              {addresses.length > 0 && !showAddressForm && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddressId(undefined);
                    setFormState({
                      label: 'Home',
                      fullName: userProfile?.displayName || user.displayName || '',
                      phone: userProfile?.phone || '',
                      street: '',
                      city: '',
                      state: '',
                      postalCode: '',
                      country: 'United States',
                      isDefault: false,
                    });
                    setShowAddressForm(true);
                  }}
                  className="text-xs font-semibold text-[#EA580C] hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Address
                </button>
              )}
            </div>

            {addresses.length > 0 && !showAddressForm && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#0F1E3C] dark:border-[#EA580C] bg-slate-50 dark:bg-slate-800/60'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {addr.label} {addr.isDefault ? '· Default' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditAddress(addr);
                          }}
                          className="text-xs font-medium text-[#EA580C] hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{addr.fullName}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {addr.country} · {addr.phone}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {showAddressForm && (
              <form onSubmit={handleSaveAddressForm} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Label</label>
                  <input
                    type="text"
                    required
                    value={formState.label}
                    onChange={(e) => setFormState({ ...formState, label: e.target.value })}
                    placeholder="Home / Office"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formState.fullName}
                    onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    placeholder="+1 (415) 555-0192"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={formState.country}
                    onChange={(e) => setFormState({ ...formState, country: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    value={formState.street}
                    onChange={(e) => setFormState({ ...formState, street: e.target.value })}
                    placeholder="742 Market St, Suite 400"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">State / Region</label>
                    <input
                      type="text"
                      required
                      value={formState.state}
                      onChange={(e) => setFormState({ ...formState, state: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Postal / ZIP</label>
                    <input
                      type="text"
                      required
                      value={formState.postalCode}
                      onChange={(e) => setFormState({ ...formState, postalCode: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold"
                  >
                    Save & Use This Address
                  </button>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>

          {/* Shipping Method Section */}
          <section className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#EA580C]" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Shipping Method</h2>
            </div>

            <div className="space-y-3">
              {(
                [
                  {
                    id: 'standard',
                    title: 'Standard Ground Delivery',
                    eta: '3–5 business days',
                    costLabel: (summary?.subtotal ?? 0) >= FREE_SHIPPING_THRESHOLD ? 'FREE' : formatINR(STANDARD_SHIPPING_FEE),
                  },
                  {
                    id: 'express',
                    title: 'Priority Express Air',
                    eta: '1–2 business days',
                    costLabel: formatINR(EXPRESS_SHIPPING_FEE),
                  },
                  {
                    id: 'same_day',
                    title: 'Same-Day Metro Courier',
                    eta: 'Delivered by 9 PM today',
                    costLabel: formatINR(SAME_DAY_SHIPPING_FEE),
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
                    shippingMethod === opt.id
                      ? 'border-[#0F1E3C] dark:border-[#EA580C] bg-slate-50 dark:bg-slate-800/60'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === opt.id}
                      onChange={() => setShippingMethod(opt.id)}
                      className="accent-[#EA580C]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{opt.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{opt.eta}</p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {opt.costLabel}
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Server-Verified Order Summary */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 lg:sticky lg:top-32">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Order Summary</h2>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto pr-1">
            {(summary?.items || []).map((item, idx) => (
              <div key={idx} className="py-2.5 flex justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">{item.title}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Qty {item.quantity} · {item.selectedColor} · {item.selectedSize}
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
                  {formatINR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon (e.g. NOVA10)"
              className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono uppercase"
            />
            <button
              type="button"
              onClick={() => {
                setAppliedCoupon(couponInput.trim().toUpperCase());
                sessionStorage.setItem('shopnova_coupon', couponInput.trim().toUpperCase());
              }}
              className="px-3.5 h-9 rounded-lg bg-[#0F1E3C] dark:bg-slate-700 text-white text-xs font-semibold"
            >
              Apply
            </button>
          </div>
          {summary?.couponMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> {summary.couponMessage}
            </p>
          )}

          <div className="space-y-2 text-sm pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(summary?.subtotal ?? 0)}</span>
            </div>
            {summary && summary.discount > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Promo Savings</span>
                <span className="font-mono tabular-nums">-{formatINR(summary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">
                {summary?.shippingCost === 0 ? 'FREE' : formatINR(summary?.shippingCost ?? 0)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Tax (8%)</span>
              <span className="font-mono tabular-nums">{formatINR(summary?.tax ?? 0)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-white">Server-Verified Total</span>
              <span className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                {validating ? '...' : formatINR(summary?.total ?? 0)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={validating || !selectedAddressId}
            onClick={handleContinueToPayment}
            className="w-full py-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            Continue to Payment
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Prices & inventory validated on the server
          </p>
        </aside>
      </div>
    </div>
  );
};
