import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  LayoutGrid,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductMedia } from './ProductMedia';
import { formatINR } from '../utils/currency';

const POPULAR_LOCATIONS = [
  'San Francisco, CA 94107',
  'New York, NY 10001',
  'Austin, TX 78701',
  'Seattle, WA 98101',
  'Chicago, IL 60611',
  'London, UK SW1A 1AA',
];

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    userProfile,
    isAdmin,
    isEmailVerified,
    logout,
    resendVerification,
    refreshAuthUser,
    theme,
    toggleTheme,
    deliveryLocation,
    setDeliveryLocation,
    products,
    categories,
    cartCount,
    wishlistIds,
    compareIds,
    setCartDrawerOpen,
    setCompareDrawerOpen,
  } = useStore();

  const [promoVisible, setPromoVisible] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('All');
  const [searchFocused, setSearchFocused] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [customLocation, setCustomLocation] = useState(deliveryLocation);

  const searchRef = useRef<HTMLDivElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaMenuOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        const matchesCat = searchCategory === 'All' || p.category === searchCategory;
        const matchesText =
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        return matchesCat && matchesText;
      })
      .slice(0, 5);
  }, [products, searchCategory, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchCategory !== 'All') params.set('category', searchCategory);
    setSearchFocused(false);
    navigate(`/search?${params.toString()}`);
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (customLocation.trim().length >= 3) {
      setDeliveryLocation(customLocation);
      setLocationModalOpen(false);
    }
  };

  return (
    <>
      {/* Slim Dismissible Promotional Announcement Bar (<= 36px) */}
      {promoVisible && (
        <div className="bg-[#0F1E3C] text-slate-100 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 truncate">
              <span className="font-medium text-orange-400 whitespace-nowrap">Seasonal Offer</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="truncate">
                Free standard shipping over ₹4,999 — Use code <strong className="font-mono text-white">NOVA10</strong> for 10% off
              </span>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <Link to="/track-order" className="hidden sm:inline hover:text-orange-300 transition-colors whitespace-nowrap">
                Track Order
              </Link>
              <Link to="/faq" className="hidden md:inline hover:text-orange-300 transition-colors whitespace-nowrap">
                Help
              </Link>
              <button
                type="button"
                onClick={() => setPromoVisible(false)}
                aria-label="Dismiss announcement"
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Verification Reminder Banner (only for unverified signed-in users) */}
      {user && !isEmailVerified && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900/60 text-amber-950 dark:text-amber-200 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
            <span>
              Please verify your email ({user.email}) to sync orders, addresses, and reviews securely.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={resendVerification}
                className="font-semibold underline hover:text-amber-700"
              >
                Resend verification
              </button>
              <button
                type="button"
                onClick={refreshAuthUser}
                className="px-2.5 py-1 rounded bg-amber-900 text-white font-medium hover:bg-amber-800"
              >
                I verified it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Primary Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6">
          {/* Left: Mobile Menu + Brand Wordmark + Location */}
          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-tight text-[#0F1E3C] dark:text-white whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#EA580C]" aria-hidden="true" />
              ADD TO CART
            </Link>

            <button
              type="button"
              onClick={() => {
                setCustomLocation(deliveryLocation);
                setLocationModalOpen(true);
              }}
              className="hidden xl:flex items-center gap-1.5 text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors max-w-[185px]"
            >
              <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span className="truncate text-xs text-slate-600 dark:text-slate-300 font-medium">
                {deliveryLocation}
              </span>
            </button>
          </div>

          {/* Center: Smart Search Bar with Category Selector & Live Autocomplete */}
          <div ref={searchRef} className="relative flex-1 max-w-2xl hidden md:block">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#131C31] focus-within:border-[#0F1E3C] dark:focus-within:border-orange-500 focus-within:bg-white dark:focus-within:bg-[#131C31] transition-colors overflow-hidden"
            >
              <select
                aria-label="Search category"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="h-full pl-3 pr-2 text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-700 focus:outline-none max-w-[130px] truncate"
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search headphones, laptops, tailored apparel, furniture..."
                className="flex-1 h-full px-3.5 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />

              <button
                type="submit"
                aria-label="Submit search"
                className="h-full px-4 bg-[#0F1E3C] hover:bg-[#172B52] dark:bg-[#EA580C] dark:hover:bg-[#C2410C] text-white transition-colors flex items-center justify-center"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Autocomplete Dropdown */}
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-12 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-50">
                {suggestions.length > 0 ? (
                  <div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {suggestions.map((item) => (
                        <Link
                          key={item.id}
                          to={`/product/${item.slug}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                        >
                          <ProductMedia
                            src={item.images[0]}
                            alt={item.title}
                            preset={item.visualPreset}
                            category={item.category}
                            aspectClass="w-11 h-9 rounded shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.brand} · {item.category}
                            </p>
                          </div>
                          <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatINR(item.price)}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full py-2.5 px-4 text-xs font-semibold text-[#EA580C] bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-left border-t border-slate-100 dark:border-slate-800"
                    >
                      View all results for &ldquo;{searchQuery.trim()}&rdquo;
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-5 text-sm text-slate-500 dark:text-slate-400 text-center">
                    No matching products for &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Utilities & Primary Cart Action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareDrawerOpen(true)}
                aria-label="Open price comparison"
                className="relative h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Scale className="w-4 h-4" />
                <span className="hidden sm:inline tabular-nums">Compare ({compareIds.length})</span>
              </button>
            )}

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Heart className="w-4 h-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#0F1E3C] dark:bg-slate-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {/* Account Dropdown */}
            <div ref={accountRef} className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline max-w-[96px] truncate">
                    {userProfile?.displayName || user.displayName || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 hidden sm:inline" />
                </button>
              ) : (
                <Link
                  to="/login"
                  className="h-9 px-3 rounded-lg flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}

              {accountMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {userProfile?.displayName || user.displayName || 'Customer'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/account"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" />
                    My Account
                  </Link>
                  <Link
                    to="/orders"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Package className="w-4 h-4 text-slate-400" />
                    My Orders
                  </Link>
                  <Link
                    to="/returns"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ShieldCheck className="w-4 h-4 text-slate-400" />
                    Returns & Refunds
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#EA580C] hover:bg-orange-50 dark:hover:bg-orange-950/30"
                    >
                      <LayoutGrid className="w-4 h-4" />
                      Admin Dashboard
                    </Link>
                  )}
                  <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Cart Primary Trigger */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping cart"
              className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              <span className="font-mono text-xs font-bold tabular-nums bg-black/20 px-1.5 py-0.5 rounded">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Secondary Category Bar with Mega Menu */}
        <nav
          aria-label="Main categories"
          className="hidden lg:block border-t border-slate-100 dark:border-slate-800/80 bg-white dark:bg-[#0B1120]"
        >
          <div className="max-w-7xl mx-auto px-6 h-11 flex items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div ref={megaRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMegaMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1E3C] dark:text-white hover:text-[#EA580C] transition-colors whitespace-nowrap"
                >
                  <LayoutGrid className="w-4 h-4" />
                  All Categories
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {megaMenuOpen && (
                  <div className="absolute left-0 top-9 w-[680px] bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-6 z-50">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        Browse All 14 Departments
                      </span>
                      <Link
                        to="/products"
                        onClick={() => setMegaMenuOpen(false)}
                        className="text-xs font-semibold text-[#EA580C] hover:underline"
                      >
                        View entire catalog
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-x-6 gap-y-2.5">
                      {categories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setMegaMenuOpen(false)}
                          className="group py-1.5"
                        >
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100 group-hover:text-[#EA580C] transition-colors">
                            {cat.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {cat.description}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-5 text-sm text-slate-600 dark:text-slate-300">
                <Link to="/category/electronics" className="hover:text-[#0F1E3C] dark:hover:text-white transition-colors whitespace-nowrap">
                  Electronics
                </Link>
                <Link to="/category/laptops" className="hover:text-[#0F1E3C] dark:hover:text-white transition-colors whitespace-nowrap">
                  Laptops
                </Link>
                <Link to="/category/fashion" className="hover:text-[#0F1E3C] dark:hover:text-white transition-colors whitespace-nowrap">
                  Fashion
                </Link>
                <Link to="/category/home-kitchen" className="hover:text-[#0F1E3C] dark:hover:text-white transition-colors whitespace-nowrap">
                  Home & Kitchen
                </Link>
                <Link to="/category/beauty" className="hover:text-[#0F1E3C] dark:hover:text-white transition-colors whitespace-nowrap">
                  Beauty
                </Link>
                <Link to="/products?deals=true" className="font-medium text-[#EA580C] hover:underline whitespace-nowrap">
                  Flash Deals
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Link to="/orders" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
                Orders
              </Link>
              <Link to="/contact" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
                Support
              </Link>
              {isAdmin && (
                <Link to="/admin" className="text-[#EA580C] font-semibold hover:underline whitespace-nowrap">
                  Admin Console
                </Link>
              )}
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile Search Row (non-sticky to respect 15% mobile sticky cap) */}
      <div className="md:hidden bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 px-4 py-2.5">
        <form onSubmit={handleSearchSubmit} className="flex items-center h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#131C31] overflow-hidden">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Add to Cart products..."
            className="flex-1 h-full px-3 text-sm bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button type="submit" aria-label="Search" className="h-full px-3.5 bg-[#0F1E3C] text-white">
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-80 max-w-[85vw] bg-white dark:bg-[#0F172A] h-full overflow-y-auto p-6 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-lg font-extrabold text-[#0F1E3C] dark:text-white">
                ADD TO CART
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setLocationModalOpen(true);
              }}
              className="mt-4 flex items-center gap-2 text-left text-xs text-slate-600 dark:text-slate-300 py-2 px-3 rounded-lg bg-slate-100 dark:bg-slate-800/80"
            >
              <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span className="truncate">Deliver to: {deliveryLocation}</span>
            </button>

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-400 mb-2">Shop Departments</p>
              <div className="space-y-1">
                <Link
                  to="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-semibold text-[#EA580C]"
                >
                  All Products
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1.5 text-sm text-slate-700 dark:text-slate-200 hover:text-[#EA580C]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
              <Link to="/orders" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700 dark:text-slate-200">
                My Orders
              </Link>
              <Link to="/track-order" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700 dark:text-slate-200">
                Track Order
              </Link>
              <Link to="/returns" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700 dark:text-slate-200">
                Returns & Refunds
              </Link>
              <Link to="/faq" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700 dark:text-slate-200">
                FAQ & Contact
              </Link>
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 font-semibold text-[#EA580C]">
                  Admin Dashboard
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Delivery Location Modal */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Choose Delivery Location
              </h2>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Delivery speeds and express availability adapt to your city or postal code.
            </p>
            <form onSubmit={handleSaveLocation} className="flex gap-2 mb-5">
              <input
                type="text"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                placeholder="City, State or ZIP / PIN"
                className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-medium whitespace-nowrap"
              >
                Apply
              </button>
            </form>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Quick Select</p>
              <div className="grid grid-cols-1 gap-1.5">
                {POPULAR_LOCATIONS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setDeliveryLocation(loc);
                      setLocationModalOpen(false);
                    }}
                    className={`text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      deliveryLocation === loc
                        ? 'bg-[#0F1E3C] text-white font-medium'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
