import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Truck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/currency';
import type { Order } from '../types';

const STATUS_LABELS: Record<string, string> = {
  placed: 'Order Placed',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return Requested',
  refunded: 'Refunded',
};

const TRACKING_MILESTONES = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export const AccountPage: React.FC = () => {
  const {
    user,
    userProfile,
    isAdmin,
    isEmailVerified,
    logout,
    resendVerification,
    refreshAuthUser,
    updateUserProfileData,
    addresses,
    saveAddress,
    deleteAddress,
    orders,
    wishlistIds,
  } = useStore();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [defaultLocation, setDefaultLocation] = useState(userProfile?.defaultLocation || 'San Francisco, CA 94107');
  const [savingProfile, setSavingProfile] = useState(false);

  const [addingAddr, setAddingAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
    isDefault: false,
  });

  useEffect(() => {
    setDisplayName(userProfile?.displayName || user?.displayName || '');
    setPhone(userProfile?.phone || '');
    if (userProfile?.defaultLocation) setDefaultLocation(userProfile.defaultLocation);
  }, [user, userProfile]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Sign in to view your account</h1>
        <Link to="/login?redirect=/account" className="inline-flex px-6 py-3 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfileData({ displayName, phone, defaultLocation });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddr = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveAddress(addrForm);
    if (res) {
      setAddingAddr(false);
      setAddrForm({
        label: 'Home',
        fullName: '',
        phone: '',
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        isDefault: false,
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">My Account</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user.email} · {isAdmin ? 'Administrator' : 'Customer Member'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to="/admin" className="px-4 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
              Open Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/orders" className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 hover:border-[#0F1E3C] transition-colors">
          <p className="text-xs text-slate-500 dark:text-slate-400">Orders Placed</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{orders.length}</p>
        </Link>
        <Link to="/wishlist" className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 hover:border-[#0F1E3C] transition-colors">
          <p className="text-xs text-slate-500 dark:text-slate-400">Saved Wishlist</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{wishlistIds.length}</p>
        </Link>
        <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">Email Verification</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className={`text-sm font-semibold ${isEmailVerified ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-600'}`}>
              {isEmailVerified ? 'Verified' : 'Pending Verification'}
            </span>
            {!isEmailVerified && (
              <div className="flex gap-2">
                <button type="button" onClick={resendVerification} className="text-xs text-[#EA580C] font-semibold hover:underline">
                  Resend
                </button>
                <button type="button" onClick={refreshAuthUser} className="text-xs text-slate-600 dark:text-slate-300 underline">
                  Refresh
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Details */}
        <section className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-[#EA580C]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Profile Details</h2>
          </div>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (415) 555-0192"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Default Delivery City / ZIP</label>
              <input
                type="text"
                value={defaultLocation}
                onChange={(e) => setDefaultLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>

        {/* Saved Addresses */}
        <section className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#EA580C]" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Saved Addresses</h2>
            </div>
            <button
              type="button"
              onClick={() => setAddingAddr((a) => !a)}
              className="text-xs font-semibold text-[#EA580C] hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> {addingAddr ? 'Cancel' : 'Add Address'}
            </button>
          </div>

          {addingAddr && (
            <form onSubmit={handleAddAddr} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <input type="text" required placeholder="Label (Home/Office)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              <input type="text" required placeholder="Recipient Name" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              <input type="tel" required placeholder="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              <input type="text" required placeholder="Country" value={addrForm.country} onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              <input type="text" required placeholder="Street Address" value={addrForm.street} onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })} className="sm:col-span-2 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              <input type="text" required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                <input type="text" required placeholder="ZIP" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              </div>
              <button type="submit" className="sm:col-span-2 py-2 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold">
                Save Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No saved addresses yet. Add one here or during checkout.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div key={addr.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{addr.label}</span>
                    <button type="button" onClick={() => deleteAddress(addr.id)} aria-label="Delete address" className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{addr.fullName}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                  </p>
                  <p className="text-xs text-slate-500">{addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export const OrdersPage: React.FC = () => {
  const { user, orders, ordersLoading, cancelCustomerOrder } = useStore();
  const [filter, setFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('Changed my mind');

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Sign in to view your orders</h1>
        <Link to="/login?redirect=/orders" className="inline-flex px-6 py-3 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  const filtered = orders.filter((o) => {
    if (filter === 'delivered') return o.status === 'delivered';
    if (filter === 'cancelled') return o.status === 'cancelled' || o.status === 'refunded';
    if (filter === 'active') return ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery'].includes(o.status);
    return true;
  });

  const handleConfirmCancel = async (orderId: string) => {
    await cancelCustomerOrder(orderId, cancelReason);
    setCancellingId(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">My Orders</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Track live shipments, download order details, or request cancellations and returns.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
          {(['all', 'active', 'delivered', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                filter === tab
                  ? 'bg-white dark:bg-[#0F1E3C] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {ordersLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-3">
          <Package className="w-10 h-10 mx-auto text-slate-400" />
          <p className="text-base font-semibold text-slate-900 dark:text-white">No orders found in this view</p>
          <Link to="/products" className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((order) => (
            <article key={order.id} className="rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{order.orderNumber}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-[#EA580C]">{STATUS_LABELS[order.status] || order.status}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' : `Razorpay (${order.paymentStatus})`}
                  </span>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatINR(order.total)}
                </span>
              </div>

              <div className="p-6 space-y-4">
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Qty {item.quantity} · {item.selectedColor} · {item.selectedSize}
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Tracking ID: {order.trackingNumber}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/track-order/${order.id}`}
                      className="px-3.5 py-2 rounded-lg bg-[#0F1E3C] dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      Track Shipment
                    </Link>
                    <Link
                      to={`/order-confirmation/${order.id}`}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      View Receipt
                    </Link>
                    {['placed', 'confirmed'].includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => setCancellingId(order.id)}
                        className="px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel Order
                      </button>
                    )}
                    {order.status === 'delivered' && (
                      <Link
                        to="/returns"
                        className="px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Request Return
                      </Link>
                    )}
                  </div>
                </div>

                {cancellingId === order.id && (
                  <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Reason for cancellation"
                      className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirmCancel(order.id)}
                      className="px-3.5 h-9 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      Confirm Cancellation
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancellingId(null)}
                      className="text-xs text-slate-600 dark:text-slate-300 px-2"
                    >
                      Keep Order
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const OrderTrackingPage: React.FC = () => {
  const { orderId } = useParams<{ orderId?: string }>();
  const { orders } = useStore();
  const [lookupInput, setLookupInput] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (orderId) {
      const found = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
      setSelectedOrder(found || null);
    } else if (orders.length > 0 && !selectedOrder) {
      setSelectedOrder(orders[0]);
    }
  }, [orderId, orders, selectedOrder]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupInput.trim().toLowerCase();
    const match = orders.find(
      (o) =>
        o.orderNumber.toLowerCase() === q ||
        o.trackingNumber.toLowerCase() === q ||
        o.id.toLowerCase() === q
    );
    if (match) {
      setSelectedOrder(match);
      setNotFound(false);
    } else {
      setNotFound(true);
    }
  };

  const currentStageIndex = selectedOrder
    ? Math.max(
        0,
        TRACKING_MILESTONES.findIndex((m) => m.key === selectedOrder.status)
      )
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Order Tracking</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Enter your Add to Cart Order Number (e.g. SN-2026-...) or courier Tracking ID.
        </p>
      </div>

      <form onSubmit={handleLookup} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Order Number or Tracking ID"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131C31] text-sm font-mono"
          />
        </div>
        <button type="submit" className="px-6 h-11 rounded-xl bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold">
          Track
        </button>
      </form>

      {notFound && (
        <p className="text-sm text-rose-600 dark:text-rose-400">
          No order matched &ldquo;{lookupInput}&rdquo; in your signed-in order history.
        </p>
      )}

      {selectedOrder ? (
        <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Order {selectedOrder.orderNumber} · Tracking {selectedOrder.trackingNumber}
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                Status: {STATUS_LABELS[selectedOrder.status] || selectedOrder.status}
              </h2>
            </div>
            <span className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
              {formatINR(selectedOrder.total)}
            </span>
          </div>

          {/* 5-Step Progress Rail */}
          {!['cancelled', 'refunded'].includes(selectedOrder.status) && (
            <div className="grid grid-cols-5 gap-2">
              {TRACKING_MILESTONES.map((step, idx) => {
                const done = idx <= currentStageIndex;
                return (
                  <div key={step.key} className="space-y-2">
                    <div className={`h-2 rounded-full ${done ? 'bg-[#EA580C]' : 'bg-slate-200 dark:bg-slate-800'}`} />
                    <p className={`text-xs font-semibold ${done ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Event Log */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Shipment Activity</h3>
            <div className="space-y-3">
              {selectedOrder.trackingSteps.map((ev, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{ev.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ev.location || 'Add to Cart Logistics'} · {new Date(ev.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <strong>Destination:</strong> {selectedOrder.shippingAddress.fullName}, {selectedOrder.shippingAddress.street},{' '}
            {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.postalCode}
          </div>
        </div>
      ) : (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <Truck className="w-10 h-10 mx-auto text-slate-400" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Place an order or sign in to track live delivery milestones here.
          </p>
        </div>
      )}
    </div>
  );
};

export const ReturnsPage: React.FC = () => {
  const { user, orders, requestOrderReturn } = useStore();
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [reason, setReason] = useState('Item does not match expectations');
  const [notes, setNotes] = useState('');

  const eligibleOrders = orders.filter((o) => o.status === 'delivered');
  const activeReturns = orders.filter((o) => o.status === 'return_requested' || o.status === 'refunded');

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) return;
    await requestOrderReturn(selectedOrderId, `${reason}${notes ? `: ${notes}` : ''}`);
    setSelectedOrderId('');
    setNotes('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Returns & Refunds</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          30-day hassle-free returns with free doorstep courier pickup and automated refund tracking.
        </p>
      </div>

      {!user ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">Sign in to initiate a return for delivered orders.</p>
          <Link to="/login?redirect=/returns" className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
            Sign In
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <section className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Start a Return Request</h2>
            {eligibleOrders.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                You have no delivered orders currently eligible for return. Once an order reaches &ldquo;Delivered&rdquo; status, it appears here automatically.
              </p>
            ) : (
              <form onSubmit={handleSubmitReturn} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Select Delivered Order</label>
                  <select
                    required
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="">Choose an order...</option>
                    {eligibleOrders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} — {formatINR(o.total)} ({o.items.length} items)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Primary Reason</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option>Item does not match expectations</option>
                    <option>Wrong size or color received</option>
                    <option>Damaged in transit</option>
                    <option>Defective / not functioning properly</option>
                    <option>Ordered by mistake</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Additional Notes (Optional)</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share details so our team can expedite your refund..."
                    className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
                  Submit Return Request
                </button>
              </form>
            )}
          </section>

          <section className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Returns ({activeReturns.length})</h2>
              {activeReturns.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No active return requests.</p>
              ) : (
                <div className="space-y-3">
                  {activeReturns.map((o) => (
                    <div key={o.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
                        <span className="font-mono">{o.orderNumber}</span>
                        <span className="text-[#EA580C]">{STATUS_LABELS[o.status]}</span>
                      </div>
                      <p className="text-slate-500">{o.returnReason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Return Policy Highlights</h3>
              <p>· Most items are eligible within 30 days of delivery in original condition and packaging.</p>
              <p>· Prepaid courier pickup is scheduled within 24 hours of request approval.</p>
              <p>· Refunds return to your original payment method within 3–5 business days after inspection.</p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
