import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { notify } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      notify('Please enter a valid email address.', 'error');
      return;
    }
    setSubscribed(true);
    setEmail('');
    notify('Subscribed to Add to Cart seasonal drops and deals.', 'success');
  };

  return (
    <footer className="bg-[#0F1E3C] text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          {/* Brand & Newsletter */}
          <div className="lg:col-span-5 space-y-4">
            <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-white inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#EA580C]" aria-hidden="true" />
              ADD TO CART
            </Link>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Discover More. Shop Smarter. Curated electronics, architectural furniture, tailored apparel, and everyday essentials backed by verified quality and fast fulfillment.
            </p>
            <form onSubmit={handleSubscribe} className="pt-2 max-w-md">
              <label htmlFor="footer-newsletter" className="block text-xs font-medium text-slate-300 mb-2">
                Member Dispatch — Early access to seasonal releases and promo codes
              </label>
              {subscribed ? (
                <div className="flex items-center gap-2 text-sm text-emerald-400 py-2">
                  <Check className="w-4 h-4" />
                  You are subscribed. Watch your inbox for code WELCOME15.
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="footer-newsletter"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 h-10 px-3.5 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-400"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    Join
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Shop */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-white mb-4">Departments</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/category/electronics" className="hover:text-white transition-colors">Electronics</Link></li>
              <li><Link to="/category/laptops" className="hover:text-white transition-colors">Laptops & Mobiles</Link></li>
              <li><Link to="/category/fashion" className="hover:text-white transition-colors">Fashion</Link></li>
              <li><Link to="/category/home-kitchen" className="hover:text-white transition-colors">Home & Kitchen</Link></li>
              <li><Link to="/category/furniture" className="hover:text-white transition-colors">Furniture</Link></li>
              <li><Link to="/products" className="hover:text-white transition-colors">All Products</Link></li>
            </ul>
          </div>

          {/* Account & Orders */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-white mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/account" className="hover:text-white transition-colors">My Account</Link></li>
              <li><Link to="/orders" className="hover:text-white transition-colors">My Orders</Link></li>
              <li><Link to="/track-order" className="hover:text-white transition-colors">Order Tracking</Link></li>
              <li><Link to="/returns" className="hover:text-white transition-colors">Returns & Refunds</Link></li>
              <li><Link to="/wishlist" className="hover:text-white transition-colors">Saved Wishlist</Link></li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-white mb-4">Company & Policies</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Support</Link></li>
              <li><Link to="/faq" className="hover:text-white transition-colors">Frequently Asked Questions</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors">Merchant Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Add to Cart Commerce Inc. All rights reserved.</p>
          <p className="flex items-center gap-3">
            <span>Razorpay Test Mode Ready</span>
            <span aria-hidden="true">·</span>
            <span>Cash on Delivery Supported</span>
            <span aria-hidden="true">·</span>
            <span>30-Day Hassle-Free Returns</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
