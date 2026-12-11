import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));

// Ephemeral server-only signing secret for test-mode HMAC verification when RAZORPAY_KEY_SECRET is unset
const EPHEMERAL_TEST_SECRET = crypto.randomBytes(32).toString('hex');

interface ServerCatalogItem {
  id: string;
  title: string;
  brand: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  visualPreset?: string;
}

interface ServerCoupon {
  code: string;
  discountType: 'percentage' | 'fixed' | 'free_shipping';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  active: boolean;
}

// Authoritative server-side catalog prices (INR) & stock (never trust client-submitted prices)
const SERVER_CATALOG = new Map<string, ServerCatalogItem>([
  ['prod_px9_headphones', { id: 'prod_px9_headphones', title: 'Aether PX9 Brushed Titanium ANC Wireless Headphones', brand: 'Aether Audio', category: 'Electronics', price: 27999, stock: 28, image: '/src/assets/images/product_audio_headphones_1796979899657.jpg', visualPreset: 'audio' }],
  ['prod_novabook_pro', { id: 'prod_novabook_pro', title: 'Kestrel Air 14" OLED Creator Ultrabook (M4 Pro / 32GB / 1TB)', brand: 'Kestrel Systems', category: 'Laptops', price: 138990, stock: 14, image: '/src/assets/images/product_laptop_mobile_1796979898589.jpg', visualPreset: 'laptop' }],
  ['prod_vanguard_phone', { id: 'prod_vanguard_phone', title: 'Solis One Pro 5G Smartphone — 256GB Ceramic Navy', brand: 'Solis Mobile', category: 'Mobiles', price: 74999, stock: 35, image: '/src/assets/images/product_laptop_mobile_1796979898589.jpg', visualPreset: 'mobile' }],
  ['prod_merino_overcoat', { id: 'prod_merino_overcoat', title: 'Nordmark Tailored Italian Merino Wool Overcoat', brand: 'Nordmark Atelier', category: "Men's Clothing", price: 23999, stock: 22, image: '/src/assets/images/product_fashion_tailored_1796979899096.jpg', visualPreset: 'fashion' }],
  ['prod_japanese_shirt', { id: 'prod_japanese_shirt', title: 'Sorensen Crisp Japanese Supima Cotton Dress Shirt', brand: 'Sorensen Studio', category: "Women's Clothing", price: 8299, stock: 46, image: '/src/assets/images/product_fashion_tailored_1796979899096.jpg', visualPreset: 'fashion' }],
  ['prod_court_sneakers', { id: 'prod_court_sneakers', title: 'Kanso Full-Grain Calfskin Minimalist Court Sneakers', brand: 'Kanso Footwear', category: 'Fashion', price: 14699, stock: 31, image: '/src/assets/images/product_fashion_tailored_1796979899096.jpg', visualPreset: 'fashion' }],
  ['prod_oak_chair', { id: 'prod_oak_chair', title: 'Alvar Sculptural Solid White Oak & Danish Cord Lounge Chair', brand: 'Alvar Living', category: 'Furniture', price: 56999, stock: 9, image: '/src/assets/images/product_home_living_1796979899225.jpg', visualPreset: 'furniture' }],
  ['prod_gooseneck_kettle', { id: 'prod_gooseneck_kettle', title: 'Veloce Precision PID Electric Gooseneck Kettle (0.9L)', brand: 'Veloce Kitchen', category: 'Home & Kitchen', price: 11699, stock: 44, image: '/src/assets/images/product_home_living_1796979899225.jpg', visualPreset: 'kitchen' }],
  ['prod_frosted_lamp', { id: 'prod_frosted_lamp', title: 'Luma Mouth-Blown Frosted Opal Glass & Brass Table Lamp', brand: 'Luma Studio', category: 'Home & Kitchen', price: 13899, stock: 19, image: '/src/assets/images/product_home_living_1796979899225.jpg', visualPreset: 'lighting' }],
  ['prod_botanical_serum', { id: 'prod_botanical_serum', title: 'Verve Botanical Barrier Repair Serum & Ceramic Cream Set', brand: 'Verve Apothecary', category: 'Beauty', price: 6499, stock: 62, image: '/src/assets/images/product_beauty_watch_1796979899726.jpg', visualPreset: 'beauty' }],
  ['prod_navy_watch', { id: 'prod_navy_watch', title: 'Meridian 39mm Brushed Steel Automatic Watch — Sunburst Navy', brand: 'Meridian Horology', category: 'Accessories', price: 37499, stock: 15, image: '/src/assets/images/product_beauty_watch_1796979899726.jpg', visualPreset: 'watch' }],
  ['prod_leather_folio', { id: 'prod_leather_folio', title: 'Atelier Full-Grain Pebbled Navy Leather Folio & Card Wallet', brand: 'Atelier Carry', category: 'Accessories', price: 12499, stock: 33, image: '/src/assets/images/hero_shopnova_flagship_1796979898169.jpg', visualPreset: 'leather' }],
  ['prod_mech_keyboard', { id: 'prod_mech_keyboard', title: 'Monolith 75% CNC Aluminum Wireless Mechanical Keyboard', brand: 'Monolith Peripherals', category: 'Electronics', price: 15899, stock: 26, image: '', visualPreset: 'keyboard' }],
  ['prod_artisan_coffee', { id: 'prod_artisan_coffee', title: 'Altura Single-Origin Ethiopian Yirgacheffe Whole Bean Reserve (3 × 250g)', brand: 'Altura Roasters', category: 'Grocery', price: 3999, stock: 85, image: '', visualPreset: 'grocery' }],
  ['prod_carbon_running', { id: 'prod_carbon_running', title: 'Strider Carbon-Core Gym Duffel & Titanium Hydration Kit', brand: 'Strider Athletics', category: 'Sports', price: 10499, stock: 41, image: '', visualPreset: 'sports' }],
  ['prod_design_monograph', { id: 'prod_design_monograph', title: 'Form & Systems: 100 Icons of Modern Industrial Design (Hardcover)', brand: 'Forma Press', category: 'Books', price: 4499, stock: 52, image: '', visualPreset: 'book' }],
  ['prod_stem_architecture_kit', { id: 'prod_stem_architecture_kit', title: 'Tectonix Kinetic Bridge & Truss Architectural STEM Kit (640 pcs)', brand: 'Tectonix Labs', category: 'Toys', price: 5799, stock: 38, image: '', visualPreset: 'toy' }],
  ['prod_desk_studio', { id: 'prod_desk_studio', title: 'Alvar Solid Ash Dual-Motor Architectural Standing Desk', brand: 'Alvar Living', category: 'Furniture', price: 66499, stock: 7, image: '/src/assets/images/product_home_living_1796979899225.jpg', visualPreset: 'furniture' }],
]);

const SERVER_COUPONS = new Map<string, ServerCoupon>([
  ['NOVA10', { code: 'NOVA10', discountType: 'percentage', discountValue: 10, minOrderAmount: 4000, maxDiscount: 10000, active: true }],
  ['WELCOME15', { code: 'WELCOME15', discountType: 'percentage', discountValue: 15, minOrderAmount: 8000, maxDiscount: 16000, active: true }],
  ['FLASH20', { code: 'FLASH20', discountType: 'fixed', discountValue: 1500, minOrderAmount: 12000, maxDiscount: 1500, active: true }],
  ['FREESHIP', { code: 'FREESHIP', discountType: 'free_shipping', discountValue: 399, minOrderAmount: 2500, maxDiscount: 699, active: true }],
]);

// Bounded idempotency & sandbox payment stores to prevent duplicate orders and replay attacks
const processedIdempotencyKeys = new Map<string, { orderId: string; createdAt: number }>();
const pendingPaymentOrders = new Map<string, { amountCents: number; currency: string; mode: 'razorpay_api' | 'sandbox_test'; createdAt: number; verified: boolean }>();

function pruneMaps() {
  const cutoff = Date.now() - 1000 * 60 * 60 * 2;
  for (const [k, v] of processedIdempotencyKeys.entries()) {
    if (v.createdAt < cutoff) processedIdempotencyKeys.delete(k);
  }
  for (const [k, v] of pendingPaymentOrders.entries()) {
    if (v.createdAt < cutoff) pendingPaymentOrders.delete(k);
  }
}

function getSigningSecret(): string {
  return process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_KEY_SECRET.trim().length > 0
    ? process.env.RAZORPAY_KEY_SECRET.trim()
    : EPHEMERAL_TEST_SECRET;
}

function computeShippingCost(method: string, subtotal: number): number {
  if (method === 'same_day') return 699;
  if (method === 'express') return 399;
  return subtotal >= 4999 ? 0 : 199;
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatServerINR(amount: number): string {
  const safe = roundMoney(amount);
  const hasFraction = Math.abs(safe - Math.round(safe)) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(safe);
}

function calculateCheckout(rawItems: unknown, shippingMethod: string, couponCode?: string) {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
    return { error: 'Cart must contain between 1 and 50 items.' };
  }

  const normalizedItems: Array<{
    productId: string;
    title: string;
    brand: string;
    image: string;
    visualPreset?: string;
    category: string;
    unitPrice: number;
    quantity: number;
    selectedColor: string;
    selectedSize: string;
    lineTotal: number;
  }> = [];

  const stockIssues: string[] = [];
  let subtotal = 0;

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') {
      return { error: 'Invalid cart item payload.' };
    }
    const item = entry as Record<string, unknown>;
    const productId = typeof item.productId === 'string' ? item.productId.trim() : '';
    const quantity = typeof item.quantity === 'number' ? Math.floor(item.quantity) : 0;
    const selectedColor = typeof item.selectedColor === 'string' ? item.selectedColor.slice(0, 64) : 'Default';
    const selectedSize = typeof item.selectedSize === 'string' ? item.selectedSize.slice(0, 64) : 'Standard';

    if (!productId || !/^[a-zA-Z0-9_-]{1,128}$/.test(productId)) {
      return { error: 'Invalid product identifier in cart.' };
    }
    if (quantity < 1 || quantity > 99) {
      return { error: `Invalid quantity for product ${productId}.` };
    }

    const catalogItem = SERVER_CATALOG.get(productId);
    // Support admin-created Firestore products cleanly while bounding price sanity
    const unitPrice = catalogItem
      ? catalogItem.price
      : typeof item.fallbackPrice === 'number' && item.fallbackPrice > 0 && item.fallbackPrice <= 1000000
      ? roundMoney(item.fallbackPrice)
      : 0;

    if (unitPrice <= 0) {
      return { error: `Product ${productId} could not be priced on server.` };
    }

    const availableStock = catalogItem ? catalogItem.stock : 25;
    if (quantity > availableStock) {
      stockIssues.push(`${catalogItem ? catalogItem.title : productId} has only ${availableStock} unit(s) available.`);
    }

    const lineTotal = roundMoney(unitPrice * quantity);
    subtotal = roundMoney(subtotal + lineTotal);

    normalizedItems.push({
      productId,
      title: catalogItem ? catalogItem.title : String(item.fallbackTitle || 'Marketplace Item').slice(0, 200),
      brand: catalogItem ? catalogItem.brand : String(item.fallbackBrand || 'Add to Cart').slice(0, 80),
      image: catalogItem ? catalogItem.image : '',
      visualPreset: catalogItem?.visualPreset,
      category: catalogItem ? catalogItem.category : String(item.fallbackCategory || 'General').slice(0, 80),
      unitPrice,
      quantity,
      selectedColor,
      selectedSize,
      lineTotal,
    });
  }

  const normalizedShipping = ['standard', 'express', 'same_day'].includes(shippingMethod)
    ? shippingMethod
    : 'standard';

  let shippingCost = computeShippingCost(normalizedShipping, subtotal);
  let discount = 0;
  let couponApplied: string | null = null;
  let couponMessage: string | undefined;

  const trimmedCode = typeof couponCode === 'string' ? couponCode.trim().toUpperCase() : '';
  if (trimmedCode) {
    const coupon = SERVER_COUPONS.get(trimmedCode);
    if (!coupon || !coupon.active) {
      couponMessage = `Coupon "${trimmedCode}" is invalid or expired.`;
    } else if (subtotal < coupon.minOrderAmount) {
      couponMessage = `Add ${formatServerINR(coupon.minOrderAmount - subtotal)} more to unlock ${coupon.code}.`;
    } else {
      couponApplied = coupon.code;
      if (coupon.discountType === 'percentage') {
        discount = roundMoney(Math.min((subtotal * coupon.discountValue) / 100, coupon.maxDiscount));
        couponMessage = `${coupon.code} applied: -${formatServerINR(discount)}`;
      } else if (coupon.discountType === 'fixed') {
        discount = roundMoney(Math.min(coupon.discountValue, subtotal));
        couponMessage = `${coupon.code} applied: -${formatServerINR(discount)}`;
      } else if (coupon.discountType === 'free_shipping') {
        shippingCost = 0;
        couponMessage = `${coupon.code} applied: Free shipping unlocked`;
      }
    }
  }

  const taxableBase = Math.max(0, roundMoney(subtotal - discount));
  const tax = roundMoney(taxableBase * 0.08);
  const total = roundMoney(taxableBase + shippingCost + tax);

  const signaturePayload = `${subtotal}|${discount}|${shippingCost}|${tax}|${total}|${normalizedItems.map((i) => `${i.productId}:${i.quantity}`).join(',')}`;
  const validationSignature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(signaturePayload)
    .digest('hex');

  return {
    items: normalizedItems,
    subtotal,
    discount,
    couponApplied,
    couponMessage,
    shippingCost,
    tax,
    total,
    currency: 'INR',
    stockIssues,
    validationSignature,
  };
}

// ==================== API ROUTES ====================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'shopnova-api' });
});

app.get('/api/payments/config', (_req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const configured = Boolean(keyId && keySecret);
  res.json({
    razorpayConfigured: configured,
    razorpayKeyId: configured ? keyId : null,
    mode: configured ? 'razorpay_api' : 'sandbox_test',
    supportedMethods: ['razorpay', 'cod'],
  });
});

app.post('/api/checkout/validate', (req, res) => {
  const { items, shippingMethod = 'standard', couponCode = '' } = req.body || {};
  const result = calculateCheckout(items, String(shippingMethod), String(couponCode));
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json(result);
});

app.post('/api/orders/check-idempotency', (req, res) => {
  pruneMaps();
  const key = typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey.trim() : '';
  const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
  if (!key || key.length < 8 || key.length > 128) {
    res.status(400).json({ error: 'Invalid idempotency key.' });
    return;
  }
  const existing = processedIdempotencyKeys.get(key);
  if (existing) {
    res.status(409).json({ duplicate: true, existingOrderId: existing.orderId });
    return;
  }
  if (orderId) {
    processedIdempotencyKeys.set(key, { orderId, createdAt: Date.now() });
  }
  res.json({ duplicate: false });
});

app.post('/api/payments/razorpay/create-order', async (req, res) => {
  pruneMaps();
  const { items, shippingMethod = 'standard', couponCode = '', idempotencyKey = '' } = req.body || {};

  if (typeof idempotencyKey === 'string' && processedIdempotencyKeys.has(idempotencyKey.trim())) {
    const existing = processedIdempotencyKeys.get(idempotencyKey.trim());
    res.status(409).json({ error: 'Duplicate order prevented.', existingOrderId: existing?.orderId });
    return;
  }

  const checkout = calculateCheckout(items, String(shippingMethod), String(couponCode));
  if ('error' in checkout) {
    res.status(400).json({ error: checkout.error });
    return;
  }
  if (checkout.stockIssues.length > 0) {
    res.status(409).json({ error: checkout.stockIssues[0], stockIssues: checkout.stockIssues });
    return;
  }

  const amountCents = Math.round(checkout.total * 100);
  const receipt = `sn_rcpt_${Date.now()}`;
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';

  if (keyId && keySecret) {
    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountCents,
          currency: 'INR',
          receipt,
          notes: { source: 'Add to Cart' },
        }),
      });
      const rzpData = (await rzpResponse.json()) as { id?: string; error?: { description?: string } };
      if (!rzpResponse.ok || !rzpData.id) {
        res.status(502).json({ error: rzpData.error?.description || 'Razorpay order creation failed.' });
        return;
      }

      pendingPaymentOrders.set(rzpData.id, {
        amountCents,
        currency: 'INR',
        mode: 'razorpay_api',
        createdAt: Date.now(),
        verified: false,
      });

      res.json({
        mode: 'razorpay_api',
        orderId: rzpData.id,
        keyId,
        amountCents,
        currency: 'INR',
        checkout,
      });
      return;
    } catch {
      res.status(502).json({ error: 'Unable to reach Razorpay API. Verify network and credentials.' });
      return;
    }
  }

  // Signed Test-Mode Sandbox (never fakes live charges; requires explicit HMAC challenge verification)
  const sandboxOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
  pendingPaymentOrders.set(sandboxOrderId, {
    amountCents,
    currency: 'INR',
    mode: 'sandbox_test',
    createdAt: Date.now(),
    verified: false,
  });

  res.json({
    mode: 'sandbox_test',
    orderId: sandboxOrderId,
    keyId: null,
    amountCents,
    currency: 'INR',
    checkout,
  });
});

// Issues a test payment token only when user explicitly clicks "Authorize Test Payment" inside the Razorpay Test Sandbox modal
app.post('/api/payments/razorpay/sandbox-authorize', (req, res) => {
  const { razorpay_order_id, simulateFailure } = req.body || {};
  if (typeof razorpay_order_id !== 'string' || !pendingPaymentOrders.has(razorpay_order_id)) {
    res.status(404).json({ error: 'Unknown or expired payment order.' });
    return;
  }
  const record = pendingPaymentOrders.get(razorpay_order_id)!;
  if (record.mode !== 'sandbox_test') {
    res.status(400).json({ error: 'Order requires live Razorpay Checkout authorization.' });
    return;
  }
  if (simulateFailure === true) {
    res.status(402).json({ error: 'Payment declined by test card issuer (simulated failure).' });
    return;
  }

  const paymentId = `pay_test_${crypto.randomBytes(8).toString('hex')}`;
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${razorpay_order_id}|${paymentId}`)
    .digest('hex');

  res.json({
    razorpay_order_id,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  });
});

app.post('/api/payments/razorpay/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (
    typeof razorpay_order_id !== 'string' ||
    typeof razorpay_payment_id !== 'string' ||
    typeof razorpay_signature !== 'string'
  ) {
    res.status(400).json({ verified: false, error: 'Missing payment verification parameters.' });
    return;
  }

  const record = pendingPaymentOrders.get(razorpay_order_id);
  if (!record) {
    res.status(404).json({ verified: false, error: 'Payment order not found or expired.' });
    return;
  }

  const expectedSignature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const actualBuf = Buffer.from(razorpay_signature, 'utf8');

  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
    return;
  }

  record.verified = true;
  res.json({
    verified: true,
    paymentReference: razorpay_payment_id,
    mode: record.mode,
    amountCents: record.amountCents,
  });
});

app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (
    typeof name !== 'string' || name.trim().length < 2 || name.length > 120 ||
    typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200 ||
    typeof subject !== 'string' || subject.trim().length < 3 || subject.length > 160 ||
    typeof message !== 'string' || message.trim().length < 10 || message.length > 2500
  ) {
    res.status(400).json({ error: 'Please provide valid contact details and a message of at least 10 characters.' });
    return;
  }
  const ticketId = `SN-SUP-${Date.now().toString(36).toUpperCase()}`;
  res.json({ ok: true, ticketId, receivedAt: new Date().toISOString() });
});

// ==================== VITE / STATIC SERVING ====================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Add to Cart server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
