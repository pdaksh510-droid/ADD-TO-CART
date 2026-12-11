import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Boxes,
  Database,
  FolderTree,
  IndianRupee,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/currency';
import type { Category, Coupon, OrderStatus, PaymentStatus, Product } from '../types';

type AdminTab = 'overview' | 'products' | 'categories' | 'inventory' | 'orders' | 'coupons' | 'customers';

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    products,
    categories,
    coupons,
    allOrders,
    allUsers,
    loadAdminCollections,
    seedCatalogToFirestore,
    saveProductAdmin,
    deleteProductAdmin,
    saveCategoryAdmin,
    deleteCategoryAdmin,
    saveCouponAdmin,
    deleteCouponAdmin,
    updateOrderStatusAdmin,
    notify,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [searchText, setSearchText] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Product Editor Modal
  const [productModal, setProductModal] = useState<{ open: boolean; isNew: boolean; data: Product | null }>({
    open: false,
    isNew: true,
    data: null,
  });

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Coupon Form
  const [cpnForm, setCpnForm] = useState<Coupon>({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 4000,
    maxDiscount: 10000,
    active: true,
    usageCount: 0,
    expiresAt: '2027-12-31',
  });

  useEffect(() => {
    if (isAdmin) {
      loadAdminCollections();
    }
  }, [isAdmin, loadAdminCollections]);

  const metrics = useMemo(() => {
    const totalRevenue = allOrders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
      .reduce((sum, o) => sum + o.total, 0);
    const lowStockCount = products.filter((p) => p.stock <= 15).length;
    return {
      totalRevenue,
      totalOrders: allOrders.length,
      totalCustomers: allUsers.length,
      lowStockCount,
    };
  }, [allOrders, allUsers.length, products]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { name: string; stock: number; avgPrice: number; count: number }>();
    products.forEach((p) => {
      const existing = map.get(p.category) || { name: p.category, stock: 0, avgPrice: 0, count: 0 };
      existing.stock += p.stock;
      existing.avgPrice += p.price;
      existing.count += 1;
      map.set(p.category, existing);
    });
    return Array.from(map.values())
      .map((entry) => ({
        name: entry.name.length > 10 ? entry.name.slice(0, 10) + '…' : entry.name,
        inventoryUnits: entry.stock,
        avgPrice: Math.round(entry.avgPrice / entry.count),
      }))
      .slice(0, 8);
  }, [products]);

  const revenueTrendData = useMemo(() => {
    const base = [
      { day: 'Mon', revenue: 148000 },
      { day: 'Tue', revenue: 196000 },
      { day: 'Wed', revenue: 179000 },
      { day: 'Thu', revenue: 258000 },
      { day: 'Fri', revenue: 324000 },
      { day: 'Sat', revenue: 368000 },
      { day: 'Today', revenue: Math.max(105000, Math.round(metrics.totalRevenue)) },
    ];
    return base;
  }, [metrics.totalRevenue]);

  if (!authReady) {
    return <div className="max-w-7xl mx-auto px-6 py-16 text-sm text-slate-500">Checking administrator access...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 rounded-2xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sign in with your verified administrator Google account to access Add to Cart sales analytics, catalog CRUD, inventory, and order fulfillment tools.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/login?redirect=/admin" className="px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold">
              Sign In as Admin
            </Link>
            <Link to="/" className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium">
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const openNewProductModal = () => {
    setProductModal({
      open: true,
      isNew: true,
      data: {
        id: `prod_${Date.now().toString(36)}`,
        slug: `new-product-${Date.now().toString(36)}`,
        title: '',
        brand: '',
        category: categories[0]?.name || 'Electronics',
        price: 4999,
        originalPrice: 6499,
        discountPercent: 23,
        rating: 4.8,
        reviewCount: 0,
        stock: 25,
        sku: `SN-${Date.now().toString().slice(-6)}`,
        images: [],
        colors: ['Deep Navy', 'Silver'],
        sizes: ['Standard'],
        description: '',
        specifications: { Warranty: '1-Year Add to Cart Care' },
        deliveryEstimate: 'Free delivery in 2 days',
        visualPreset: 'audio',
        isFeatured: false,
        isTrending: false,
        isBestSeller: false,
        isFlashSale: false,
      },
    });
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productModal.data) return;
    const p = productModal.data;
    if (p.title.trim().length < 2 || p.brand.trim().length < 1 || p.description.trim().length < 10) {
      notify('Enter title, brand, and a description of at least 10 characters.', 'error');
      return;
    }
    const slug = p.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 120);
    const discountPercent =
      p.originalPrice > p.price ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) : 0;

    await saveProductAdmin({ ...p, slug, discountPercent }, productModal.isNew);
    setProductModal({ open: false, isNew: true, data: null });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const cat: Category = {
      id: `cat_${slug}_${Date.now().toString(36).slice(-4)}`,
      slug,
      name: catName.trim(),
      description: catDesc.trim() || `${catName.trim()} department`,
      productCount: 0,
      featured: true,
    };
    await saveCategoryAdmin(cat, true);
    setCatName('');
    setCatDesc('');
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cpnForm.code.trim().length < 3 || cpnForm.description.trim().length < 2) {
      notify('Enter a valid coupon code (min 3 chars) and description.', 'error');
      return;
    }
    await saveCouponAdmin(cpnForm, true);
    setCpnForm({
      code: '',
      description: '',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 50,
      maxDiscount: 100,
      active: true,
      usageCount: 0,
      expiresAt: '2027-12-31',
    });
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory', icon: <Boxes className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'coupons', label: 'Discounts', icon: <Tag className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
  ];

  const q = searchText.trim().toLowerCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Breadcrumb & Primary Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ADD TO CART / Admin Console / <span className="capitalize text-slate-900 dark:text-white font-medium">{tab}</span>
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Marketplace Operations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={seeding}
            onClick={async () => {
              setSeeding(true);
              try {
                await seedCatalogToFirestore();
              } finally {
                setSeeding(false);
              }
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 text-[#EA580C]" />
            {seeding ? 'Syncing...' : 'Sync Seed Catalog to Firestore'}
          </button>
          <button
            type="button"
            onClick={openNewProductModal}
            className="px-4 py-2 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSearchText('');
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-[#0F1E3C] text-white dark:bg-[#EA580C]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Gross Revenue</span>
                    <IndianRupee className="w-4 h-4 text-[#EA580C]" />
                  </div>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
                    {formatINR(metrics.totalRevenue)}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Total Orders</span>
                    <ShoppingBag className="w-4 h-4 text-[#0F1E3C] dark:text-orange-400" />
                  </div>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
                    {metrics.totalOrders}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Customers</span>
                    <Users className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
                    {metrics.totalCustomers}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Low Stock (&le;15)</span>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
                    {metrics.lowStockCount}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Weekly Sales Volume (INR ₹)</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueTrendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.2} />
                        <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                        <Tooltip formatter={(val) => [formatINR(Number(val)), 'Revenue']} />
                        <Area type="monotone" dataKey="revenue" stroke="#EA580C" fill="#EA580C" fillOpacity={0.16} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Inventory Depth by Department</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.2} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="inventoryUnits" fill="#0F1E3C" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* PRODUCTS MANAGEMENT */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search products by title, brand, or SKU..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131C31] text-sm"
                />
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31]">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {products
                      .filter(
                        (p) =>
                          !q ||
                          p.title.toLowerCase().includes(q) ||
                          p.brand.toLowerCase().includes(q) ||
                          p.sku.toLowerCase().includes(q)
                      )
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">{p.title}</p>
                            <p className="text-xs text-slate-500 font-mono">{p.brand} · {p.sku}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{p.category}</td>
                          <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">{formatINR(p.price)}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{p.stock}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setProductModal({ open: true, isNew: false, data: { ...p } })}
                              className="p-1.5 text-slate-500 hover:text-[#0F1E3C] dark:hover:text-white mr-1"
                              aria-label="Edit product"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProductAdmin(p.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES MANAGEMENT */}
          {tab === 'categories' && (
            <div className="space-y-6">
              <form onSubmit={handleAddCategory} className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="New Category Name"
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Short description"
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <button type="submit" className="h-10 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold">
                  Add Category
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => (
                  <div key={cat.id} className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white text-sm">{cat.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{cat.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCategoryAdmin(cat.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      aria-label="Delete category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INVENTORY MANAGEMENT */}
          {tab === 'inventory' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31]">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">SKU & Title</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">On-Hand Stock</th>
                    <th className="py-3 px-4 text-right">Quick Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[...products]
                    .sort((a, b) => a.stock - b.stock)
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">{p.title}</p>
                          <p className="text-xs font-mono text-slate-500">{p.sku}</p>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          <span className={p.stock <= 10 ? 'text-rose-600' : p.stock <= 20 ? 'text-amber-600' : 'text-emerald-600'}>
                            {p.stock === 0 ? 'Out of Stock' : p.stock <= 10 ? 'Critical Low' : p.stock <= 20 ? 'Reorder Soon' : 'Healthy'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">{p.stock}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => saveProductAdmin({ ...p, stock: Math.max(0, p.stock - 5) }, false)}
                            className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-mono"
                          >
                            -5
                          </button>
                          <button
                            type="button"
                            onClick={() => saveProductAdmin({ ...p, stock: p.stock + 10 }, false)}
                            className="px-2.5 py-1 rounded bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-xs font-mono"
                          >
                            +10
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ORDERS MANAGEMENT */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {allOrders.length === 0 ? (
                <div className="p-10 text-center rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
                  No customer orders recorded in Firestore yet. Complete a test checkout to manage fulfillment here.
                </div>
              ) : (
                allOrders.map((order) => (
                  <div key={order.id} className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{order.orderNumber}</span>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="text-xs text-slate-600 dark:text-slate-300">
                          {order.customerName} ({order.customerEmail})
                        </span>
                      </div>
                      <span className="font-mono font-bold tabular-nums">{formatINR(order.total)}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatusAdmin(
                            order.id,
                            e.target.value as OrderStatus,
                            order.paymentStatus,
                            order.trackingNumber
                          )
                        }
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                      >
                        {(['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'refunded'] as const).map(
                          (st) => (
                            <option key={st} value={st}>
                              Status: {st.replace(/_/g, ' ')}
                            </option>
                          )
                        )}
                      </select>

                      <select
                        value={order.paymentStatus}
                        onChange={(e) =>
                          updateOrderStatusAdmin(
                            order.id,
                            order.status,
                            e.target.value as PaymentStatus,
                            order.trackingNumber
                          )
                        }
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                      >
                        {(['pending', 'paid', 'cod_due', 'refunded', 'failed'] as const).map((ps) => (
                          <option key={ps} value={ps}>
                            Payment: {ps}
                          </option>
                        ))}
                      </select>

                      <span className="text-xs font-mono text-slate-500">Tracking: {order.trackingNumber}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* COUPONS MANAGEMENT */}
          {tab === 'coupons' && (
            <div className="space-y-6">
              <form onSubmit={handleAddCoupon} className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="CODE (e.g. SAVE25)"
                  value={cpnForm.code}
                  onChange={(e) => setCpnForm({ ...cpnForm, code: e.target.value.toUpperCase() })}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono uppercase"
                />
                <input
                  type="text"
                  required
                  placeholder="Description"
                  value={cpnForm.description}
                  onChange={(e) => setCpnForm({ ...cpnForm, description: e.target.value })}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <select
                  value={cpnForm.discountType}
                  onChange={(e) => setCpnForm({ ...cpnForm, discountType: e.target.value as Coupon['discountType'] })}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed INR (₹)</option>
                  <option value="free_shipping">Free Shipping</option>
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Value"
                  value={cpnForm.discountValue}
                  onChange={(e) => setCpnForm({ ...cpnForm, discountValue: Number(e.target.value) })}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Min Order (₹)"
                  value={cpnForm.minOrderAmount}
                  onChange={(e) => setCpnForm({ ...cpnForm, minOrderAmount: Number(e.target.value) })}
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                />
                <button type="submit" className="h-10 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
                  Create Coupon
                </button>
              </form>

              <div className="space-y-3">
                {coupons.map((cpn) => (
                  <div key={cpn.code} className="p-4 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono font-bold text-slate-900 dark:text-white">{cpn.code}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {cpn.description} · Min order {formatINR(cpn.minOrderAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => saveCouponAdmin({ ...cpn, active: !cpn.active }, false)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold ${
                          cpn.active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        }`}
                      >
                        {cpn.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCouponAdmin(cpn.code)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CUSTOMERS DIRECTORY */}
          {tab === 'customers' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C31]">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allUsers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        No registered user profiles loaded yet.
                      </td>
                    </tr>
                  ) : (
                    allUsers.map((u) => {
                      const orderCnt = allOrders.filter((o) => o.userId === u.uid).length;
                      return (
                        <tr key={u.uid}>
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{u.displayName}</td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{u.email}</td>
                          <td className="py-3 px-4 text-slate-500 text-xs">{u.defaultLocation || '—'}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{orderCnt}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {productModal.open && productModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
          <div className="bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {productModal.isNew ? 'Add New Product' : 'Edit Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModal({ open: false, isNew: true, data: null })}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProductForm} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={productModal.data.title}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, title: e.target.value } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brand</label>
                <input
                  type="text"
                  required
                  value={productModal.data.brand}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, brand: e.target.value } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={productModal.data.category}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, category: e.target.value } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Sale Price (₹)</label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={productModal.data.price}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, price: Number(e.target.value) } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Original Price (₹)</label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={productModal.data.originalPrice}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, originalPrice: Number(e.target.value) } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Quantity</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={productModal.data.stock}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, stock: Number(e.target.value) } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SKU</label>
                <input
                  type="text"
                  required
                  value={productModal.data.sku}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, sku: e.target.value } } : prev)
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={productModal.data.description}
                  onChange={(e) =>
                    setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, description: e.target.value } } : prev)
                  }
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.data.isFeatured}
                    onChange={(e) =>
                      setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, isFeatured: e.target.checked } } : prev)
                    }
                  />
                  Featured
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.data.isTrending}
                    onChange={(e) =>
                      setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, isTrending: e.target.checked } } : prev)
                    }
                  />
                  Trending
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.data.isFlashSale}
                    onChange={(e) =>
                      setProductModal((prev) => prev.data ? { ...prev, data: { ...prev.data, isFlashSale: e.target.checked } } : prev)
                    }
                  />
                  Flash Sale
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setProductModal({ open: false, isNew: true, data: null })}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
