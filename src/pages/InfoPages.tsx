import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, ChevronDown, Mail, MapPin, Phone, Search } from 'lucide-react';
import { db } from '../firebase';
import { useStore } from '../context/StoreContext';

export const ContactPage: React.FC = () => {
  const { user, isEmailVerified, notify } = useStore();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || subject.trim().length < 3 || message.trim().length < 10) {
      notify('Please complete all required fields (message minimum 10 characters).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, orderNumber, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not submit inquiry.', 'error');
        return;
      }

      // Also persist in Firestore when signed in & verified
      if (user && isEmailVerified) {
        const msgId = `msg_${Date.now().toString(36)}`;
        await setDoc(doc(db, 'contactMessages', msgId), {
          id: msgId,
          userId: user.uid,
          name: name.trim().slice(0, 120),
          email: email.trim().slice(0, 200),
          subject: subject.trim().slice(0, 160),
          ...(orderNumber.trim() ? { orderNumber: orderNumber.trim().slice(0, 40) } : {}),
          message: message.trim().slice(0, 2500),
          status: 'open',
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }

      setTicketId(data.ticketId);
      setSubject('');
      setOrderNumber('');
      setMessage('');
      notify('Support message received.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-10">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Contact Support</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Questions about an order, product specifications, or enterprise procurement? Our specialists respond within 4 business hours.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
          {ticketId ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Inquiry Received</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Reference ticket <span className="font-mono font-semibold text-slate-900 dark:text-white">{ticketId}</span>. We will reply to your email shortly.
              </p>
              <button
                type="button"
                onClick={() => setTicketId(null)}
                className="mt-4 px-5 py-2 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Email</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Subject</label>
                  <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Order delivery / Product inquiry" className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Order Number (Optional)</label>
                  <input type="text" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="SN-2026-..." className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Message</label>
                <textarea rows={5} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
              </div>
              <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold disabled:opacity-50">
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-4 text-sm">
            <h2 className="font-bold text-slate-900 dark:text-white">Direct Channels</h2>
            <div className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
              <Mail className="w-4 h-4 text-[#EA580C] mt-1 shrink-0" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Customer Care</p>
                <p className="text-xs">support@addtocart.commerce</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
              <Phone className="w-4 h-4 text-[#EA580C] mt-1 shrink-0" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Toll-Free Desk</p>
                <p className="text-xs">+1 (800) 555-0199 · Mon–Sat, 8 AM – 8 PM PT</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
              <MapPin className="w-4 h-4 text-[#EA580C] mt-1 shrink-0" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Headquarters</p>
                <p className="text-xs">548 Market Street, Suite 4200, San Francisco, CA 94104</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

const FAQ_ITEMS = [
  {
    category: 'Shipping & Delivery',
    q: 'When do I qualify for free standard shipping?',
    a: 'All orders with a merchandise subtotal of ₹4,999 or more automatically qualify for free standard ground shipping. You can also use promo code FREESHIP on orders above ₹2,500.',
  },
  {
    category: 'Shipping & Delivery',
    q: 'How can I track my shipment?',
    a: 'Visit the Track Order page and enter your Add to Cart Order Number (SN-...) or courier Tracking ID, or click "Track Shipment" directly inside My Orders.',
  },
  {
    category: 'Payments & Security',
    q: 'Which payment methods does Add to Cart accept?',
    a: 'We support online checkout via Razorpay (Cards, UPI, NetBanking — currently running in verified Test Mode) as well as Cash on Delivery with doorstep confirmation.',
  },
  {
    category: 'Payments & Security',
    q: 'Are prices and discounts verified securely?',
    a: 'Yes. Every cart total, promotional discount, shipping rate, and tax calculation is validated on the Add to Cart server before payment authorization, and every online payment signature is verified via HMAC-SHA256.',
  },
  {
    category: 'Returns & Refunds',
    q: 'What is the return window for delivered items?',
    a: 'You may initiate a return within 30 days of delivery from the Returns & Refunds page. Once picked up and inspected, refunds issue within 3–5 business days.',
  },
  {
    category: 'Account & Promo Codes',
    q: 'Which promo codes are currently active?',
    a: 'Try NOVA10 (10% off ₹4,000+), WELCOME15 (15% off ₹8,000+), FLASH20 (₹1,500 off ₹12,000+), or FREESHIP (free shipping on ₹2,500+).',
  },
];

export const FaqPage: React.FC = () => {
  const [queryText, setQueryText] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(queryText.toLowerCase()) ||
      item.a.toLowerCase().includes(queryText.toLowerCase()) ||
      item.category.toLowerCase().includes(queryText.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Clear answers on shipping, Razorpay test payments, returns, and account management.
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search help topics..."
          className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131C31] text-sm"
        />
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#131C31] overflow-hidden">
        {filtered.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div>
                  <span className="block text-[11px] font-medium text-[#EA580C] mb-0.5">{item.category}</span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{item.q}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => (
  <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
    <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
    <p className="text-xs text-slate-500">Effective Date: December 2026 · Add to Cart Commerce Inc.</p>
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Data We Collect</h2>
      <p>We collect account identity details (name, email, verified authentication tokens), delivery addresses you choose to save, order history, and product reviews you publish on Add to Cart.</p>
    </section>
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. How We Protect Your Information</h2>
      <p>All customer profiles, shipping addresses, and order records are isolated via per-user Firestore Security Rules so only the owning verified account or authorized fulfillment administrators can access them. Payment card credentials are never stored on Add to Cart servers.</p>
    </section>
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Your Rights & Controls</h2>
      <p>You may update your profile, delete saved addresses, or request account data export at any time through My Account or by contacting support@addtocart.commerce.</p>
    </section>
  </article>
);

export const TermsPage: React.FC = () => (
  <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
    <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Terms of Service</h1>
    <p className="text-xs text-slate-500">Effective Date: December 2026 · Add to Cart Commerce Inc.</p>
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Marketplace Orders & Pricing</h2>
      <p>All item prices, promotional codes, shipping fees, and taxes are verified on the Add to Cart server prior to order confirmation. Orders are protected against duplicate billing via idempotent transaction identifiers.</p>
    </section>
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Cancellations & 30-Day Returns</h2>
      <p>Orders in Placed or Confirmed status may be cancelled directly from My Orders. Delivered merchandise in unused original packaging may be returned within 30 days for a full refund.</p>
    </section>
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Account Responsibilities</h2>
      <p>Users are responsible for safeguarding account credentials and ensuring accurate delivery recipient information for Cash on Delivery and courier shipments.</p>
    </section>
  </article>
);
