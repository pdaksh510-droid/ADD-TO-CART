import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2, Package, Truck } from 'lucide-react';
import { db } from '../firebase';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/currency';
import type { Order } from '../types';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { orders } = useStore();
  const [order, setOrder] = useState<Order | null>(
    () => orders.find((o) => o.id === orderId) || null
  );
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    const found = orders.find((o) => o.id === orderId);
    if (found) {
      setOrder(found);
      setLoading(false);
      return;
    }
    if (!orderId) return;
    getDoc(doc(db, 'orders', orderId))
      .then((snap) => {
        if (snap.exists()) setOrder(snap.data() as Order);
      })
      .finally(() => setLoading(false));
  }, [orderId, orders]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Loading order confirmation...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Order receipt not found
        </h1>
        <Link to="/orders" className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] text-white text-sm font-semibold">
          View My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Order {order.orderNumber} Confirmed
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Thank you, {order.customerName}. Your items are being prepared for dispatch.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-4 text-xs font-mono text-slate-600 dark:text-slate-300">
          <span>Tracking: {order.trackingNumber}</span>
          <span>·</span>
          <span>Payment: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : `Razorpay (${order.paymentStatus})`}</span>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Package className="w-4 h-4 text-[#EA580C]" />
          Order Receipt
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {order.items.map((item, idx) => (
            <div key={idx} className="py-3 flex justify-between gap-4 text-sm">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Qty {item.quantity} · {item.selectedColor} · {item.selectedSize}
                </p>
              </div>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatINR(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">{formatINR(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>Discount</span>
              <span className="font-mono tabular-nums">-{formatINR(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Shipping</span>
            <span className="font-mono tabular-nums">
              {order.shippingCost === 0 ? 'FREE' : formatINR(order.shippingCost)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Tax</span>
            <span className="font-mono tabular-nums">{formatINR(order.tax)}</span>
          </div>
          <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
            <span>Total Paid / Due</span>
            <span className="font-mono tabular-nums">{formatINR(order.total)}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white mb-1">Shipping Destination</p>
          <p>
            {order.shippingAddress.fullName} — {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
            {order.shippingAddress.state} {order.shippingAddress.postalCode}, {order.shippingAddress.country}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          to={`/track-order/${order.id}`}
          className="px-6 py-3 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          <Truck className="w-4 h-4" />
          Track Shipment
        </Link>
        <Link
          to="/orders"
          className="px-6 py-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100"
        >
          View Order History
        </Link>
        <Link
          to="/products"
          className="px-6 py-3 rounded-lg text-sm font-semibold text-[#EA580C] hover:underline"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};
