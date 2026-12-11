import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CreditCard,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/currency';
import type { CheckoutSummary, PaymentMethod, ShippingMethod } from '../types';

interface CheckoutDraft {
  address: {
    label: string;
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  shippingMethod: ShippingMethod;
  couponCode: string;
  summary: CheckoutSummary;
  idempotencyKey: string;
}

interface PaymentConfig {
  razorpayConfigured: boolean;
  razorpayKeyId: string | null;
  mode: 'razorpay_api' | 'sandbox_test';
}

export const PaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, userProfile, isEmailVerified, createOrderRecord, notify } = useStore();

  const [draft] = useState<CheckoutDraft | null>(() => {
    const raw = sessionStorage.getItem('shopnova_checkout_draft');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as CheckoutDraft;
    } catch {
      return null;
    }
  });

  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [codConfirmed, setCodConfirmed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Interactive Razorpay Test Sandbox Modal state
  const [sandboxModal, setSandboxModal] = useState<{
    orderId: string;
    amountCents: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((res) => res.json())
      .then((cfg) => setPaymentConfig(cfg as PaymentConfig))
      .catch(() => {});
  }, []);

  if (!user || !draft) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Checkout session expired
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Return to checkout to confirm your delivery address and shipping method.
        </p>
        <Link to="/checkout" className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] text-white text-sm font-semibold">
          Back to Checkout
        </Link>
      </div>
    );
  }

  const finalizeOrderInFirestore = async (
    method: PaymentMethod,
    paymentStatus: 'paid' | 'cod_due',
    paymentReference: string
  ) => {
    const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `SN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = `TRK${Date.now().toString().slice(-8)}`;

    // Enforce server idempotency lock to prevent duplicate orders
    const idemRes = await fetch('/api/orders/check-idempotency', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idempotencyKey: draft.idempotencyKey, orderId }),
    });
    if (idemRes.status === 409) {
      const dup = (await idemRes.json()) as { existingOrderId?: string };
      notify('Order already placed — redirecting to confirmation.', 'info');
      navigate(`/order-confirmation/${dup.existingOrderId || orderId}`);
      return;
    }

    const orderPayload = {
      id: orderId,
      orderNumber,
      userId: user.uid,
      customerEmail: (user.email || '').slice(0, 200),
      customerName: (draft.address.fullName || userProfile?.displayName || 'Customer').slice(0, 120),
      items: draft.summary.items,
      shippingAddress: draft.address,
      shippingMethod: draft.shippingMethod,
      subtotal: draft.summary.subtotal,
      discount: draft.summary.discount,
      ...(draft.summary.couponApplied ? { couponCode: draft.summary.couponApplied } : {}),
      shippingCost: draft.summary.shippingCost,
      tax: draft.summary.tax,
      total: draft.summary.total,
      paymentMethod: method,
      paymentStatus,
      paymentReference,
      idempotencyKey: draft.idempotencyKey,
      status: 'placed' as const,
      trackingNumber,
      trackingSteps: [
        {
          status: 'placed',
          label: 'Order Placed & Verified',
          timestamp: new Date().toISOString(),
          completed: true,
          location: 'Add to Cart Checkout',
        },
      ],
    };

    await createOrderRecord(orderPayload);
    sessionStorage.removeItem('shopnova_checkout_draft');
    sessionStorage.removeItem('shopnova_coupon');
    notify(`Order ${orderNumber} confirmed!`, 'success');
    navigate(`/order-confirmation/${orderId}`);
  };

  const handlePayNow = async () => {
    setErrorMsg(null);
    if (!isEmailVerified) {
      setErrorMsg('Please verify your email address before placing an order.');
      return;
    }

    if (paymentMethod === 'cod') {
      if (!codConfirmed) {
        setErrorMsg('Please confirm the Cash on Delivery verification checkbox.');
        return;
      }
      setProcessing(true);
      try {
        await finalizeOrderInFirestore('cod', 'cod_due', `COD-${Date.now().toString(36).toUpperCase()}`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to place COD order.');
      } finally {
        setProcessing(false);
      }
      return;
    }

    // Razorpay Test Mode Flow
    setProcessing(true);
    try {
      const createRes = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: draft.summary.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedColor: i.selectedColor,
            selectedSize: i.selectedSize,
            fallbackPrice: i.unitPrice,
            fallbackTitle: i.title,
            fallbackBrand: i.brand,
            fallbackCategory: i.category,
          })),
          shippingMethod: draft.shippingMethod,
          couponCode: draft.couponCode,
          idempotencyKey: draft.idempotencyKey,
        }),
      });
      const orderResp = await createRes.json();
      if (!createRes.ok) {
        setErrorMsg(orderResp.error || 'Could not initialize payment order.');
        return;
      }

      if (orderResp.mode === 'razorpay_api' && orderResp.keyId) {
        // Dynamically load Razorpay official checkout script when credentials are configured
        const loadScript = () =>
          new Promise<boolean>((resolve) => {
            if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
          });

        const loaded = await loadScript();
        if (!loaded) {
          setErrorMsg('Could not load Razorpay Checkout script. Check network settings.');
          return;
        }

        const RazorpayCtor = (window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }).Razorpay;
        const rzp = new RazorpayCtor({
          key: orderResp.keyId,
          amount: orderResp.amountCents,
          currency: orderResp.currency,
          name: 'Add to Cart',
          description: 'Order Payment (Test Mode)',
          order_id: orderResp.orderId,
          prefill: {
            name: draft.address.fullName,
            email: user.email || '',
            contact: draft.address.phone,
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await verifyAndCompleteRazorpay(response);
          },
          theme: { color: '#0F1E3C' },
        });
        rzp.open();
      } else {
        // Explicit server-signed Razorpay Test Mode Sandbox dialog (requires real authorization + HMAC verification)
        setSandboxModal({
          orderId: orderResp.orderId,
          amountCents: orderResp.amountCents,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment initialization failed.');
    } finally {
      setProcessing(false);
    }
  };

  const verifyAndCompleteRazorpay = async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    setProcessing(true);
    setErrorMsg(null);
    try {
      const verifyRes = await fetch('/api/payments/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.verified) {
        setErrorMsg(verifyData.error || 'Server payment signature verification failed.');
        return;
      }
      setSandboxModal(null);
      await finalizeOrderInFirestore('razorpay', 'paid', verifyData.paymentReference);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment verification error.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSandboxDecision = async (simulateFailure: boolean) => {
    if (!sandboxModal) return;
    setProcessing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/payments/razorpay/sandbox-authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: sandboxModal.orderId,
          simulateFailure,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSandboxModal(null);
        setErrorMsg(data.error || 'Test payment declined. No order was created.');
        return;
      }
      await verifyAndCompleteRazorpay(data);
    } catch {
      setErrorMsg('Failed communicating with payment verification endpoint.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
          Step 2 of 2 · Payment & Order Placement
        </p>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Select Payment Method
        </h1>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Razorpay Test Mode Option */}
          <label
            className={`block p-5 rounded-2xl border cursor-pointer transition-colors bg-white dark:bg-[#131C31] ${
              paymentMethod === 'razorpay'
                ? 'border-[#0F1E3C] dark:border-[#EA580C]'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <input
                type="radio"
                name="payMethod"
                checked={paymentMethod === 'razorpay'}
                onChange={() => setPaymentMethod('razorpay')}
                className="mt-1 accent-[#EA580C]"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#EA580C]" />
                    Razorpay Secure Checkout (Cards, UPI, NetBanking — Test Mode)
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {paymentConfig?.razorpayConfigured
                    ? 'Connected to Razorpay Test API with server-side HMAC-SHA256 signature verification.'
                    : 'Running in server-signed Razorpay Test Sandbox. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment secrets to launch live Razorpay Checkout.'}
                </p>
              </div>
            </div>
          </label>

          {/* Cash on Delivery Option */}
          <label
            className={`block p-5 rounded-2xl border cursor-pointer transition-colors bg-white dark:bg-[#131C31] ${
              paymentMethod === 'cod'
                ? 'border-[#0F1E3C] dark:border-[#EA580C]'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <input
                type="radio"
                name="payMethod"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="mt-1 accent-[#EA580C]"
              />
              <div className="flex-1">
                <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-emerald-600" />
                  Cash on Delivery (Pay upon Arrival)
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
                  Pay <strong className="font-mono text-slate-900 dark:text-white">{formatINR(draft.summary.total)}</strong> in cash or mobile card reader when your package arrives at {draft.address.street}, {draft.address.postalCode}.
                </p>
                {paymentMethod === 'cod' && (
                  <label className="mt-3 flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <input
                      type="checkbox"
                      checked={codConfirmed}
                      onChange={(e) => setCodConfirmed(e.target.checked)}
                      className="mt-0.5 accent-[#EA580C]"
                    />
                    <span>
                      I confirm recipient {draft.address.fullName} ({draft.address.phone}) will be available to pay {formatINR(draft.summary.total)} upon delivery.
                    </span>
                  </label>
                )}
              </div>
            </div>
          </label>

          <div className="pt-2 flex items-center justify-between gap-4">
            <Link to="/checkout" className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:underline">
              Back to Shipping
            </Link>
            <button
              type="button"
              disabled={processing}
              onClick={handlePayNow}
              className="px-7 py-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {processing
                ? 'Processing...'
                : paymentMethod === 'cod'
                ? `Place COD Order (${formatINR(draft.summary.total)})`
                : `Pay ${formatINR(draft.summary.total)} via Razorpay Test`}
            </button>
          </div>
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-5 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Delivery & Total</h2>
          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pb-4 border-b border-slate-200 dark:border-slate-800">
            <p className="font-semibold text-slate-900 dark:text-white">{draft.address.fullName}</p>
            <p>{draft.address.street}</p>
            <p>
              {draft.address.city}, {draft.address.state} {draft.address.postalCode}, {draft.address.country}
            </p>
            <p>Phone: {draft.address.phone}</p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Items ({draft.summary.items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span className="font-mono tabular-nums">{formatINR(draft.summary.subtotal)}</span>
            </div>
            {draft.summary.discount > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatINR(draft.summary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Shipping ({draft.shippingMethod.replace('_', ' ')})</span>
              <span className="font-mono tabular-nums">
                {draft.summary.shippingCost === 0 ? 'FREE' : formatINR(draft.summary.shippingCost)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Tax</span>
              <span className="font-mono tabular-nums">{formatINR(draft.summary.tax)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-white">Amount Due</span>
              <span className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatINR(draft.summary.total)}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Protected against duplicate submissions via unique idempotency token.
          </p>
        </aside>
      </div>

      {/* Server-Signed Razorpay Test Sandbox Modal */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
          <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#0F1E3C] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-orange-300 font-medium">Razorpay Test Sandbox</p>
                <h3 className="text-base font-bold">Add to Cart Order Authorization</h3>
              </div>
              <button
                type="button"
                onClick={() => setSandboxModal(null)}
                className="p-1.5 rounded text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex justify-between items-baseline pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {sandboxModal.orderId}
                </span>
                <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatINR(sandboxModal.amountCents / 100)}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                No real money is charged. Choose whether to authorize this test transaction (generates a server-signed HMAC-SHA256 payment receipt verified on <code className="font-mono">/api/payments/razorpay/verify</code>) or simulate a declined card.
              </p>
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => handleSandboxDecision(false)}
                  className="w-full py-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold disabled:opacity-50"
                >
                  {processing ? 'Verifying Signature...' : 'Authorize Test Payment (Success)'}
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => handleSandboxDecision(true)}
                  className="w-full py-2.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  Simulate Payment Failure (Declined Card)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
