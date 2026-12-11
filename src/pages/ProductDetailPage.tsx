import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductMedia } from '../components/ProductMedia';
import { ProductCard } from '../components/ProductCard';
import { formatINR } from '../utils/currency';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    products,
    reviews,
    questions,
    user,
    isEmailVerified,
    addToCart,
    toggleWishlist,
    wishlistIds,
    toggleCompare,
    compareIds,
    trackProductView,
    recentlyViewedIds,
    submitReview,
    submitQuestion,
    answerQuestion,
    notify,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState('');
  const [deliveryCheckMsg, setDeliveryCheckMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'specs' | 'reviews' | 'qa'>('overview');

  // Review Form State
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Q&A Form State
  const [questionText, setQuestionText] = useState('');
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedImageIdx(0);
      setSelectedColor(product.colors[0] || 'Standard');
      setSelectedSize(product.sizes[0] || 'Standard');
      setQty(1);
      setDeliveryCheckMsg(null);
      trackProductView(product.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product, trackProductView]);

  const productReviews = useMemo(
    () => (product ? reviews.filter((r) => r.productId === product.id) : []),
    [product, reviews]
  );

  const productQuestions = useMemo(
    () => (product ? questions.filter((q) => q.productId === product.id) : []),
    [product, questions]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && (p.category === product.category || p.brand === product.brand))
      .slice(0, 4);
  }, [product, products]);

  const recentOthers = useMemo(() => {
    if (!product) return [];
    return recentlyViewedIds
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4);
  }, [product, products, recentlyViewedIds]);

  const ratingBreakdown = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    productReviews.forEach((r) => {
      const idx = Math.max(1, Math.min(5, Math.round(r.rating))) - 1;
      counts[idx] += 1;
    });
    const total = productReviews.length || 1;
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star - 1],
      percent: Math.round((counts[star - 1] / total) * 100),
    }));
  }, [productReviews]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-3">
          Product not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          This item may have been removed or the URL may be incorrect.
        </p>
        <Link
          to="/products"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const galleryItems = product.images.length > 0 ? product.images : [''];

  const handleCheckDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (cleaned.length < 4) {
      setDeliveryCheckMsg('Enter a valid 4–10 digit ZIP or postal code.');
      return;
    }
    setDeliveryCheckMsg(
      `Express & Standard delivery available to ${cleaned}. ${product.deliveryEstimate}. Cash on Delivery eligible.`
    );
  };

  const handleBuyNow = async () => {
    await addToCart(product, qty, selectedColor, selectedSize);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewTitle.trim().length < 2 || reviewComment.trim().length < 5) {
      notify('Please enter a title and at least 5 characters for your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitReview(product.id, reviewRating, reviewTitle, reviewComment);
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questionText.trim().length < 5) {
      notify('Please enter a question of at least 5 characters.', 'error');
      return;
    }
    await submitQuestion(product.id, questionText);
    setQuestionText('');
  };

  const handleAnswerSubmit = async (qId: string) => {
    if (answerText.trim().length < 3) return;
    await answerQuestion(qId, answerText);
    setAnsweringId(null);
    setAnswerText('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-slate-900 dark:hover:text-white">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-slate-900 dark:hover:text-white">Products</Link>
        <span>/</span>
        <span className="text-slate-900 dark:text-white font-medium truncate">{product.title}</span>
      </nav>

      {/* Main Split: Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery Column */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-32">
          <div
            onMouseMove={(e) => {
              if (!zoomed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({ x, y });
            }}
            onClick={() => setZoomed((z) => !z)}
            className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 cursor-zoom-in"
          >
            <div
              className="transition-transform duration-200"
              style={
                zoomed
                  ? { transform: 'scale(1.85)', transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                  : undefined
              }
            >
              <ProductMedia
                src={galleryItems[selectedImageIdx]}
                alt={product.title}
                preset={product.visualPreset}
                category={product.category}
                aspectClass="aspect-[4/3]"
              />
            </div>
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-xs inline-flex items-center gap-1.5 pointer-events-none">
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomed ? 'Click to reset zoom' : 'Click to zoom'}
            </div>
          </div>

          {galleryItems.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {galleryItems.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedImageIdx(idx);
                    setZoomed(false);
                  }}
                  className={`w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-colors ${
                    selectedImageIdx === idx
                      ? 'border-[#EA580C]'
                      : 'border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductMedia
                    src={img}
                    alt={`${product.title} view ${idx + 1}`}
                    preset={product.visualPreset}
                    category={product.category}
                    aspectClass="aspect-[4/3]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module Column */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="font-semibold text-[#0F1E3C] dark:text-orange-400">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">SKU {product.sku}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
              {product.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white tabular-nums hover:text-[#EA580C]"
              >
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                {product.rating.toFixed(1)}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  ({product.reviewCount + productReviews.length} reviews)
                </span>
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span
                className={`text-xs font-semibold ${
                  product.stock > 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {product.stock > 10
                  ? 'In Stock — Ready to Ship'
                  : product.stock > 0
                  ? `Low Stock — Only ${product.stock} left`
                  : 'Currently Out of Stock'}
              </span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="py-4 border-y border-slate-200 dark:border-slate-800">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <>
                  <span className="text-base text-slate-400 line-through font-mono tabular-nums">
                    {formatINR(product.originalPrice)}
                  </span>
                  <span className="text-sm font-semibold text-[#EA580C] tabular-nums">
                    Save {formatINR(product.originalPrice - product.price)} ({product.discountPercent}% off)
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Inclusive of quality assurance inspection. Taxes calculated at checkout.
            </p>
          </div>

          {/* Variant Selectors */}
          <div className="space-y-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Color / Finish: <span className="text-slate-900 dark:text-white">{selectedColor}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      selectedColor === c
                        ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white dark:border-[#EA580C] dark:bg-[#EA580C]'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Size / Configuration: <span className="text-slate-900 dark:text-white">{selectedSize}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      selectedSize === s
                        ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white dark:border-[#EA580C] dark:bg-[#EA580C]'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quantity & Primary Purchase Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-lg h-11">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-mono font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="w-10 h-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, qty, selectedColor, selectedSize)}
                className="flex-1 h-11 px-5 rounded-lg bg-[#0F1E3C] hover:bg-[#172B52] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-45"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Cart
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
                className="flex-1 h-11 px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors disabled:opacity-45"
              >
                Buy Now
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`h-11 px-4 rounded-lg border inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  isWishlisted
                    ? 'border-[#EA580C] text-[#EA580C] bg-orange-50 dark:bg-orange-950/30'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">{isWishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                aria-label="Compare product"
                className={`h-11 px-3.5 rounded-lg border inline-flex items-center justify-center transition-colors ${
                  isCompared
                    ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Scale className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Delivery Availability Checker */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <MapPin className="w-4 h-4 text-[#EA580C]" />
              Check Delivery Availability
            </div>
            <form onSubmit={handleCheckDelivery} className="flex gap-2">
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter ZIP / Postal Code"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <button
                type="submit"
                className="px-4 h-9 rounded-lg bg-[#0F1E3C] dark:bg-slate-700 text-white text-xs font-semibold"
              >
                Check
              </button>
            </form>
            {deliveryCheckMsg ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {deliveryCheckMsg}
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> {product.deliveryEstimate}</span>
                <span className="inline-flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> 30-day returns</span>
                <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Genuine warranty</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabbed Details: Description, Specifications, Reviews, Q&A */}
      <section className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'Description' },
              { id: 'specs', label: 'Specifications' },
              { id: 'reviews', label: `Customer Reviews (${productReviews.length})` },
              { id: 'qa', label: `Questions & Answers (${productQuestions.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-[#EA580C] text-[#0F1E3C] dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="py-8">
          {activeTab === 'overview' && (
            <div className="max-w-3xl space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Product Overview</h2>
              <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                {product.description}
              </p>
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600 dark:text-slate-300">
                {Object.entries(product.specifications).slice(0, 4).map(([k, v]) => (
                  <div key={k} className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#131C31] border border-slate-200/70 dark:border-slate-800">
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{k}</span>
                    <span className="font-medium text-slate-900 dark:text-white">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="max-w-3xl">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Technical Specifications</h2>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
                {Object.entries(product.specifications).map(([key, val]) => (
                  <div key={key} className="grid grid-cols-1 sm:grid-cols-3 px-4 py-3 text-sm bg-white dark:bg-[#131C31]">
                    <span className="font-medium text-slate-500 dark:text-slate-400">{key}</span>
                    <span className="sm:col-span-2 text-slate-900 dark:text-white">{val}</span>
                  </div>
                ))}
                <div className="grid grid-cols-1 sm:grid-cols-3 px-4 py-3 text-sm bg-white dark:bg-[#131C31]">
                  <span className="font-medium text-slate-500 dark:text-slate-400">SKU</span>
                  <span className="sm:col-span-2 font-mono text-slate-900 dark:text-white">{product.sku}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Ratings Breakdown */}
              <div className="lg:col-span-4 space-y-5">
                <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-800">
                  <p className="text-4xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {product.rating.toFixed(1)}
                  </p>
                  <div className="flex items-center gap-1 my-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(product.rating)
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    Based on {product.reviewCount + productReviews.length} customer ratings
                  </p>
                  <div className="space-y-2">
                    {ratingBreakdown.map((row) => (
                      <div key={row.star} className="flex items-center gap-2.5 text-xs">
                        <span className="w-8 font-mono tabular-nums text-slate-600 dark:text-slate-400">{row.star} ★</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: `${row.percent}%` }} />
                        </div>
                        <span className="w-8 text-right font-mono tabular-nums text-slate-500">{row.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Write Review Form */}
                <form onSubmit={handleReviewSubmit} className="p-6 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Write a Customer Review</h3>
                  {!user ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <Link to="/login" className="text-[#EA580C] font-semibold hover:underline">Sign in</Link> to publish a review.
                    </p>
                  ) : !isEmailVerified ? (
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Verify your email address to submit reviews.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setReviewRating(s)}
                            aria-label={`Rate ${s} stars`}
                            className="p-1"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                s <= reviewRating ? 'text-amber-500 fill-amber-500' : 'text-slate-300 dark:text-slate-700'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        required
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="Headline for your review"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                      <textarea
                        required
                        rows={3}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share what stood out about build quality, comfort, or performance..."
                        className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="w-full py-2.5 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold disabled:opacity-50"
                      >
                        {submittingReview ? 'Publishing...' : 'Submit Review'}
                      </button>
                    </>
                  )}
                </form>
              </div>

              {/* Reviews List */}
              <div className="lg:col-span-8 space-y-4">
                {productReviews.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
                    No written reviews yet for this product. Be the first to share your impressions.
                  </p>
                ) : (
                  productReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-900 dark:text-white">{rev.userName}</span>
                          {rev.verifiedPurchase && (
                            <>
                              <span>·</span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-medium">Verified Purchase</span>
                            </>
                          )}
                        </div>
                        <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                          {rev.rating}.0 ★
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{rev.title}</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'qa' && (
            <div className="max-w-3xl space-y-6">
              <form onSubmit={handleQuestionSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder={user ? 'Have a question about specs, sizing, or compatibility?' : 'Sign in to ask a question about this item'}
                  disabled={!user || !isEmailVerified}
                  className="flex-1 h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!user || !isEmailVerified}
                  className="px-5 h-11 rounded-lg bg-[#0F1E3C] dark:bg-[#EA580C] text-white text-sm font-semibold whitespace-nowrap disabled:opacity-50"
                >
                  Ask Question
                </button>
              </form>

              <div className="space-y-4">
                {productQuestions.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No questions yet for this product.</p>
                ) : (
                  productQuestions.map((qa) => (
                    <div key={qa.id} className="p-5 rounded-xl bg-white dark:bg-[#131C31] border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Q: {qa.question}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Asked by {qa.userName}</p>
                      {qa.answer ? (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-sm text-slate-700 dark:text-slate-300">A: {qa.answer}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Answered by {qa.answeredBy || 'Add to Cart Team'}</p>
                        </div>
                      ) : user && isEmailVerified ? (
                        answeringId === qa.id ? (
                          <div className="flex gap-2 pt-2">
                            <input
                              type="text"
                              value={answerText}
                              onChange={(e) => setAnswerText(e.target.value)}
                              placeholder="Write your answer..."
                              className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => handleAnswerSubmit(qa.id)}
                              className="px-3.5 h-9 rounded-lg bg-[#EA580C] text-white text-xs font-semibold"
                            >
                              Post
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAnsweringId(qa.id)}
                            className="text-xs font-semibold text-[#EA580C] hover:underline"
                          >
                            Answer this question
                          </button>
                        )
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentOthers.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentOthers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
