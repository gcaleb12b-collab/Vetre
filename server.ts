import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import type { Order, OrderStatus, PaymentStatus, Product, StoreSettings } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');
const RECEIPTS_DIR = path.resolve(UPLOADS_DIR, 'receipts');
const SEED_CATALOG_PATH = path.join(DATA_DIR, 'catalog.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(RECEIPTS_DIR, { recursive: true });

// In-memory random fallback signing secret when env var is not configured
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, data: unknown): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function initProducts(): Product[] {
  if (fs.existsSync(PRODUCTS_FILE)) {
    return readJson<Product[]>(PRODUCTS_FILE, []).filter(
      (p) => p.category !== 'watch' || p.price <= 15000
    );
  }
  const seed = readJson<{ perfumes?: Product[]; watches?: Product[]; accessories?: Product[] }>(
    SEED_CATALOG_PATH,
    { perfumes: [], watches: [], accessories: [] }
  );
  const all: Product[] = [
    ...(seed.watches || []).filter((w) => w.price <= 15000),
    ...(seed.perfumes || []),
    ...(seed.accessories || []),
  ];
  writeJson(PRODUCTS_FILE, all);
  return all;
}

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'VELTRÉ',
  slogan: 'TIEMPO. AROMA. ELEGANCIA.',
  country: 'Honduras',
  currency: 'L.',
  whatsappNumber: '',
  contactEmail: '',
  contactAddress: 'Honduras — Atención personalizada y envíos a nivel nacional',
  businessHours: 'Lunes a sábado · Horario comercial',
  shippingCoverage:
    'Envíos a todo Honduras (Tegucigalpa, San Pedro Sula, La Ceiba y demás departamentos).',
  shippingPolicy:
    'Despacho seguro con embalaje boutique en todo el territorio hondureño. Los tiempos de entrega se confirman al momento de coordinar tu pedido.',
  returnPolicy:
    'Garantía de autenticidad en todas nuestras piezas. Cambios y revisiones aplican únicamente por defectos de fábrica dentro del plazo establecido al momento de la compra, con empaque y sellos originales intactos.',
  defaultShippingCost: 150,
  freeShippingThreshold: 4500,
  paymentMethods: [
    {
      id: 'tarjeta',
      name: 'Tarjeta de crédito o débito',
      instructions: 'Transacción en línea procesada mediante pasarela segura en Lempiras (HNL).',
      enabled: true,
    },
    {
      id: 'transferencia',
      name: 'Transferencia o depósito bancario (Honduras)',
      instructions:
        'Realiza tu transferencia y adjunta el número de referencia o comprobante en el formulario de pago.',
      enabled: true,
    },
    {
      id: 'contra-entrega',
      name: 'Pago contra entrega (Honduras)',
      instructions: 'Disponible al coordinar entrega en zonas cubiertas.',
      enabled: true,
    },
  ],
  bankAccounts: [],
  managedBrands: [],
  managedCategories: [
    'Relojes',
    'Perfumes',
    'Accesorios de estilo de vida',
    'Novedades',
    'Más vendidos',
  ],
};

let products: Product[] = initProducts();
let orders: Order[] = readJson<Order[]>(ORDERS_FILE, []);
let settings: StoreSettings = {
  ...DEFAULT_SETTINGS,
  ...readJson<Partial<StoreSettings>>(SETTINGS_FILE, {}),
};

if (!fs.existsSync(SETTINGS_FILE)) {
  writeJson(SETTINGS_FILE, settings);
}

function toPublicProduct(p: Product): Product {
  const { adminReferencePrice, priceSource, acquisitionCost, ...rest } = p;
  void adminReferencePrice;
  void priceSource;
  void acquisitionCost;
  return rest;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash };
}

function verifyPassword(password: string, record: AdminAuthRecord): boolean {
  const derived = crypto.scryptSync(password, record.salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(record.hash, 'hex'));
}

function signToken(payload: { role: 'admin'; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function isAdminAuthenticated(req: express.Request): boolean {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  return verifyToken(bearer);
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ error: 'Acceso restringido. Inicia sesión como administrador.' });
    return;
  }
  next();
}

function isAdminConfigured(): boolean {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 4) return true;
  return fs.existsSync(ADMIN_AUTH_FILE);
}

function validateAndPriceOrderItems(items: unknown) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'El carrito está vacío.' };
  }
  const orderItems = [];
  let subtotal = 0;

  for (const reqItem of items) {
    if (!reqItem || typeof reqItem !== 'object') {
      return { error: 'Formato de producto inválido.' };
    }
    const itemObj = reqItem as { productId?: unknown; quantity?: unknown };
    const pid = String(itemObj.productId || '');
    const qty = Math.max(1, parseInt(String(itemObj.quantity || 1), 10) || 1);
    const prod = products.find((p) => p.id === pid);
    if (!prod || !prod.available || prod.stock < qty) {
      return {
        error: `Stock insuficiente o producto no disponible: ${prod?.name || pid}`,
      };
    }
    subtotal += prod.price * qty;
    orderItems.push({
      productId: prod.id,
      name: prod.name,
      brand: prod.brand,
      category: prod.category,
      price: prod.price,
      quantity: qty,
      image: prod.image,
    });
  }

  const shippingCost =
    subtotal >= settings.freeShippingThreshold ? 0 : settings.defaultShippingCost;
  const total = subtotal + shippingCost;
  return { orderItems, subtotal, shippingCost, total };
}

function deductOrderStock(orderItems: Order['items']) {
  for (const oi of orderItems) {
    const idx = products.findIndex((p) => p.id === oi.productId);
    if (idx !== -1) {
      products[idx].stock = Math.max(0, products[idx].stock - oi.quantity);
      if (products[idx].stock === 0) products[idx].available = false;
    }
  }
  writeJson(PRODUCTS_FILE, products);
}

function saveUploadedDataUrl(
  baseDir: string,
  publicPrefix: string,
  filename: string,
  dataUrl: string
): { url?: string; error?: string } {
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp|avif)|application\/pdf);base64,(.+)$/i);
  if (!match) {
    return { error: 'Formato permitido: PNG, JPG, WEBP, AVIF o PDF.' };
  }
  const mime = match[1].toLowerCase();
  const ext = mime === 'application/pdf' ? 'pdf' : match[2].toLowerCase() === 'jpeg' ? 'jpg' : match[2].toLowerCase();
  const safeBase = String(filename || 'archivo')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const outFile = `${safeBase}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const resolved = path.resolve(baseDir, outFile);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return { error: 'Ruta de archivo inválida.' };
  }
  fs.writeFileSync(resolved, Buffer.from(match[3], 'base64'));
  return { url: `${publicPrefix}/${outFile}` };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public Metadata endpoint
  app.get('/api/meta', (_req, res) => {
    const active = products.filter((p) => p.available && p.stock > 0);
    const watches = active.filter((p) => p.category === 'watch');
    const perfumes = active.filter((p) => p.category === 'perfume');
    const accessories = active.filter((p) => p.category === 'accessory');

    const countMap = (items: Product[], getter: (p: Product) => string | undefined) => {
      const m = new Map<string, number>();
      for (const item of items) {
        const key = getter(item);
        if (!key) continue;
        m.set(key, (m.get(key) || 0) + 1);
      }
      return [...m.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
    };

    const uniqueSorted = (items: Product[], getter: (p: Product) => string | undefined) => {
      const s = new Set<string>();
      for (const item of items) {
        const v = getter(item);
        if (v) s.add(v);
      }
      return [...s].sort((a, b) => a.localeCompare(b, 'es'));
    };

    const watchStylesSet = new Set<string>();
    watches.forEach((w) => w.styles?.forEach((st) => watchStylesSet.add(st)));
    const prices = active.map((p) => p.price).filter((n) => Number.isFinite(n) && n > 0);

    res.json({
      totalWatches: watches.length,
      totalPerfumes: perfumes.length,
      totalAccessories: accessories.length,
      watchBrands: countMap(watches, (w) => w.brand),
      watchCollections: countMap(watches, (w) => w.collection),
      perfumeBrands: countMap(perfumes, (p) => p.brand),
      perfumeSegments: uniqueSorted(perfumes, (p) => p.segment),
      perfumeConcentrations: uniqueSorted(perfumes, (p) => p.concentration),
      perfumePresentations: uniqueSorted(perfumes, (p) => p.ml),
      watchColors: uniqueSorted(watches, (w) => w.color),
      watchMaterials: uniqueSorted(watches, (w) => w.material),
      watchTypes: uniqueSorted(watches, (w) => w.watchType),
      watchStyles: [...watchStylesSet].sort((a, b) => a.localeCompare(b, 'es')),
      priceRange: {
        min: prices.length ? Math.min(...prices) : 0,
        max: prices.length ? Math.max(...prices) : 15000,
      },
    });
  });

  // Public Products query
  app.get('/api/products', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const gender = String(req.query.gender || '').trim();
    const brand = String(req.query.brand || '').trim();
    const collection = String(req.query.collection || '').trim();
    const style = String(req.query.style || '').trim();
    const segment = String(req.query.segment || '').trim();
    const concentration = String(req.query.concentration || '').trim();
    const ml = String(req.query.ml || '').trim();
    const color = String(req.query.color || '').trim();
    const material = String(req.query.material || '').trim();
    const watchType = String(req.query.watchType || '').trim();
    const special = String(req.query.special || '').trim();
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || 0);
    const sort = String(req.query.sort || 'featured');
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(60, Math.max(1, parseInt(String(req.query.limit || '24'), 10) || 24));

    let filtered = products.filter((p) => p.available && p.stock > 0);

    if (category) filtered = filtered.filter((p) => p.category === category);
    if (gender) filtered = filtered.filter((p) => p.gender.toLowerCase() === gender.toLowerCase());
    if (brand) {
      if (brand.toLowerCase() === 'g-shock') {
        filtered = filtered.filter((p) => p.collection?.toLowerCase() === 'g-shock');
      } else {
        filtered = filtered.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
      }
    }
    if (collection) {
      filtered = filtered.filter((p) => p.collection?.toLowerCase() === collection.toLowerCase());
    }
    if (style) {
      filtered = filtered.filter((p) =>
        p.styles?.some((s) => s.toLowerCase() === style.toLowerCase())
      );
    }
    if (segment) filtered = filtered.filter((p) => p.segment?.toLowerCase() === segment.toLowerCase());
    if (concentration) {
      filtered = filtered.filter((p) => p.concentration?.toLowerCase() === concentration.toLowerCase());
    }
    if (ml) filtered = filtered.filter((p) => p.ml?.toLowerCase() === ml.toLowerCase());
    if (color) filtered = filtered.filter((p) => p.color?.toLowerCase() === color.toLowerCase());
    if (material) filtered = filtered.filter((p) => p.material?.toLowerCase() === material.toLowerCase());
    if (watchType) filtered = filtered.filter((p) => p.watchType?.toLowerCase() === watchType.toLowerCase());

    if (special === 'new') filtered = filtered.filter((p) => p.isNew);
    else if (special === 'bestseller') filtered = filtered.filter((p) => p.isBestSeller);
    else if (special === 'offer') filtered = filtered.filter((p) => p.isOffer);
    else if (special === 'set') filtered = filtered.filter((p) => p.isSet);
    else if (special === 'mini') filtered = filtered.filter((p) => p.isMini);
    else if (special === 'featured') filtered = filtered.filter((p) => p.isFeatured || p.isBestSeller);

    if (minPrice > 0) filtered = filtered.filter((p) => p.price >= minPrice);
    if (maxPrice > 0) filtered = filtered.filter((p) => p.price <= maxPrice);

    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      filtered = filtered.filter((p) => {
        const haystack = [
          p.name,
          p.brand,
          p.model,
          p.collection,
          p.segment,
          p.concentration,
          p.ml,
          p.gender,
          p.color,
          p.material,
          p.watchType,
          ...(p.styles || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return terms.every((t) => haystack.includes(t));
      });
    }

    if (sort === 'price_asc') filtered.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') filtered.sort((a, b) => b.price - a.price);
    else if (sort === 'name_asc') filtered.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    else {
      filtered.sort((a, b) => {
        const scoreA = (a.isFeatured ? 4 : 0) + (a.isBestSeller ? 2 : 0) + (a.isNew ? 1 : 0);
        const scoreB = (b.isFeatured ? 4 : 0) + (b.isBestSeller ? 2 : 0) + (b.isNew ? 1 : 0);
        return scoreB - scoreA || a.brand.localeCompare(b.brand, 'es');
      });
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit).map(toPublicProduct);

    res.json({ items, total, page: safePage, totalPages, limit });
  });

  app.get('/api/products/:id', (req, res) => {
    const prod = products.find((p) => p.id === req.params.id && p.available && p.stock > 0);
    if (!prod) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    const related = products
      .filter(
        (p) =>
          p.id !== prod.id &&
          p.available &&
          p.stock > 0 &&
          p.category === prod.category &&
          (p.brand === prod.brand || p.gender === prod.gender)
      )
      .slice(0, 4)
      .map(toPublicProduct);

    res.json({ product: toPublicProduct(prod), related });
  });

  app.get('/api/settings', (_req, res) => {
    res.json(settings);
  });

  // Payment Capabilities (strictly boolean status + public bank instructions, NEVER secret keys)
  app.get('/api/payments/config', (_req, res) => {
    const stripeConfigured = Boolean(
      process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().startsWith('sk_')
    );
    res.json({
      stripeConfigured,
      bankAccounts: (settings.bankAccounts || []).filter((b) => b.enabled),
      paymentMethods: (settings.paymentMethods || []).filter((m) => m.enabled),
    });
  });

  // Upload bank transfer receipt image/PDF
  app.post('/api/orders/receipt-upload', (req, res) => {
    const { filename, dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Archivo de comprobante inválido.' });
      return;
    }
    const saved = saveUploadedDataUrl(RECEIPTS_DIR, '/uploads/receipts', String(filename || 'comprobante'), dataUrl);
    if (saved.error) {
      res.status(400).json({ error: saved.error });
      return;
    }
    res.json({ url: saved.url });
  });

  // Standard Order (Bank Transfer with reference/receipt, Cash on Delivery, or Coordinated Payment)
  app.post('/api/orders', (req, res) => {
    const {
      customerName,
      customerPhone,
      customerEmail,
      department,
      city,
      address,
      paymentMethod,
      paymentProvider,
      transactionRef,
      receiptUrl,
      notes,
      items,
    } = req.body || {};

    if (!customerName || !customerPhone || !department || !city || !address) {
      res.status(400).json({
        error: 'Completa tu nombre, teléfono, departamento, ciudad y dirección exacta.',
      });
      return;
    }

    const priced = validateAndPriceOrderItems(items);
    if ('error' in priced) {
      res.status(400).json({ error: priced.error });
      return;
    }

    const provider =
      paymentProvider === 'transferencia' || paymentProvider === 'contra_entrega'
        ? paymentProvider
        : 'coordinar';

    if (provider === 'transferencia' && !String(transactionRef || '').trim() && !receiptUrl) {
      res.status(400).json({
        error: 'Para pagos por transferencia ingresa el número de referencia o adjunta el comprobante.',
      });
      return;
    }

    deductOrderStock(priced.orderItems);

    const paymentStatus: PaymentStatus =
      provider === 'transferencia'
        ? 'En verificación'
        : provider === 'contra_entrega'
          ? 'Contra entrega'
          : 'Pendiente de pago';

    const orderNumber = `VLT-${1001 + orders.length}`;
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      customerName: String(customerName).trim().slice(0, 120),
      customerPhone: String(customerPhone).trim().slice(0, 40),
      customerEmail: customerEmail ? String(customerEmail).trim().slice(0, 120) : undefined,
      department: String(department).trim().slice(0, 80),
      city: String(city).trim().slice(0, 80),
      address: String(address).trim().slice(0, 300),
      paymentMethod: String(paymentMethod || 'Por confirmar').trim().slice(0, 120),
      paymentProvider: provider,
      paymentStatus,
      transactionRef: transactionRef ? String(transactionRef).trim().slice(0, 120) : undefined,
      receiptUrl:
        typeof receiptUrl === 'string' && receiptUrl.startsWith('/uploads/receipts/')
          ? receiptUrl
          : undefined,
      notes: notes ? String(notes).trim().slice(0, 300) : undefined,
      items: priced.orderItems,
      subtotal: priced.subtotal,
      shippingCost: priced.shippingCost,
      total: priced.total,
      status: 'Pendiente',
    };

    orders.unshift(newOrder);
    writeJson(ORDERS_FILE, orders);
    res.status(201).json(newOrder);
  });

  // Real Card Payment Checkout Session (Stripe)
  app.post('/api/payments/stripe-session', async (req, res) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey || !stripeKey.startsWith('sk_')) {
      res.status(503).json({
        error:
          'La pasarela de pago con tarjeta aún no está activada. El administrador debe configurar STRIPE_SECRET_KEY en las variables de entorno.',
      });
      return;
    }

    const { customerName, customerPhone, customerEmail, department, city, address, notes, items } =
      req.body || {};

    if (!customerName || !customerPhone || !department || !city || !address) {
      res.status(400).json({
        error: 'Completa tus datos de envío en Honduras antes de iniciar el pago con tarjeta.',
      });
      return;
    }

    const priced = validateAndPriceOrderItems(items);
    if ('error' in priced) {
      res.status(400).json({ error: priced.error });
      return;
    }

    const orderId = `ord-${Date.now()}`;
    const orderNumber = `VLT-${1001 + orders.length}`;
    const baseUrl =
      process.env.APP_URL?.replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host')}`;

    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('success_url', `${baseUrl}/?pago=exito&orderId=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`);
    params.set('cancel_url', `${baseUrl}/?pago=cancelado&orderId=${encodeURIComponent(orderId)}`);
    if (customerEmail) params.set('customer_email', String(customerEmail).trim());
    params.set('metadata[orderId]', orderId);
    params.set('metadata[orderNumber]', orderNumber);

    priced.orderItems.forEach((item, idx) => {
      params.set(`line_items[${idx}][price_data][currency]`, 'hnl');
      params.set(`line_items[${idx}][price_data][unit_amount]`, String(Math.round(item.price * 100)));
      params.set(`line_items[${idx}][price_data][product_data][name]`, `${item.brand} — ${item.name}`);
      params.set(`line_items[${idx}][quantity]`, String(item.quantity));
    });

    if (priced.shippingCost > 0) {
      const sIdx = priced.orderItems.length;
      params.set(`line_items[${sIdx}][price_data][currency]`, 'hnl');
      params.set(
        `line_items[${sIdx}][price_data][unit_amount]`,
        String(Math.round(priced.shippingCost * 100))
      );
      params.set(`line_items[${sIdx}][price_data][product_data][name]`, 'Envío boutique en Honduras');
      params.set(`line_items[${sIdx}][quantity]`, '1');
    }

    try {
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const session = (await stripeRes.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };
      if (!stripeRes.ok || !session.url || !session.id) {
        res.status(400).json({
          error: session.error?.message || 'No se pudo iniciar la sesión de pago con Stripe.',
        });
        return;
      }

      const pendingOrder: Order = {
        id: orderId,
        orderNumber,
        createdAt: new Date().toISOString(),
        customerName: String(customerName).trim().slice(0, 120),
        customerPhone: String(customerPhone).trim().slice(0, 40),
        customerEmail: customerEmail ? String(customerEmail).trim().slice(0, 120) : undefined,
        department: String(department).trim().slice(0, 80),
        city: String(city).trim().slice(0, 80),
        address: String(address).trim().slice(0, 300),
        paymentMethod: 'Tarjeta de crédito o débito (Stripe)',
        paymentProvider: 'stripe',
        paymentStatus: 'Pendiente de pago',
        stripeSessionId: session.id,
        notes: notes ? String(notes).trim().slice(0, 300) : undefined,
        items: priced.orderItems,
        subtotal: priced.subtotal,
        shippingCost: priced.shippingCost,
        total: priced.total,
        status: 'Pendiente',
      };

      orders.unshift(pendingOrder);
      writeJson(ORDERS_FILE, orders);
      res.json({ url: session.url, orderId, orderNumber });
    } catch {
      res.status(502).json({ error: 'Error al conectar con la pasarela de pago.' });
    }
  });

  // Verify completed Stripe Checkout session
  app.get('/api/payments/verify-stripe', async (req, res) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    const sessionId = String(req.query.session_id || '').trim();
    const orderId = String(req.query.orderId || '').trim();

    if (!stripeKey || !sessionId || !orderId) {
      res.status(400).json({ error: 'Parámetros de verificación incompletos.' });
      return;
    }

    const orderIdx = orders.findIndex((o) => o.id === orderId && o.stripeSessionId === sessionId);
    if (orderIdx === -1) {
      res.status(404).json({ error: 'Orden no encontrada.' });
      return;
    }

    if (orders[orderIdx].paymentStatus === 'Pagado') {
      res.json({ paid: true, order: orders[orderIdx] });
      return;
    }

    try {
      const sRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        { headers: { Authorization: `Bearer ${stripeKey}` } }
      );
      const session = (await sRes.json()) as { payment_status?: string; payment_intent?: string };
      if (!sRes.ok || session.payment_status !== 'paid') {
        res.status(400).json({ error: 'El pago aún no figura como completado.' });
        return;
      }

      deductOrderStock(orders[orderIdx].items);
      orders[orderIdx].paymentStatus = 'Pagado';
      orders[orderIdx].status = 'Confirmado';
      orders[orderIdx].transactionRef = session.payment_intent || sessionId;
      writeJson(ORDERS_FILE, orders);
      res.json({ paid: true, order: orders[orderIdx] });
    } catch {
      res.status(502).json({ error: 'No se pudo verificar el estado de la transacción.' });
    }
  });

  // ==================== ADMIN AUTH & API ====================

  app.get('/api/admin/session', (req, res) => {
    res.json({
      configured: isAdminConfigured(),
      authenticated: isAdminAuthenticated(req),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (isAdminConfigured()) {
      res.status(400).json({ error: 'La contraseña administrativa ya fue configurada.' });
      return;
    }
    const password = String(req.body?.password || '');
    if (password.length < 6) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const record: AdminAuthRecord = { salt, hash, createdAt: new Date().toISOString() };
    writeJson(ADMIN_AUTH_FILE, record);

    const token = signToken({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
    res.json({ ok: true, token });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = String(req.body?.password || '');
    if (!isAdminConfigured()) {
      res.status(400).json({ error: 'Primero configura tu contraseña de administrador.' });
      return;
    }

    let valid = false;
    if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 4) {
      valid = password === process.env.ADMIN_PASSWORD.trim();
    } else {
      const record = readJson<AdminAuthRecord | null>(ADMIN_AUTH_FILE, null);
      if (record) valid = verifyPassword(password, record);
    }

    if (!valid) {
      res.status(401).json({ error: 'Contraseña incorrecta.' });
      return;
    }

    const token = signToken({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
    res.json({ ok: true, token });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/admin/products', requireAdmin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const brand = String(req.query.brand || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '40'), 10) || 40));

    let list = [...products];
    if (category) list = list.filter((p) => p.category === category);
    if (brand) list = list.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.model || '').toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      );
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    res.json({
      items: list.slice(start, start + limit),
      total,
      page: safePage,
      totalPages,
      summary: {
        totalProducts: products.length,
        totalWatches: products.filter((p) => p.category === 'watch').length,
        totalPerfumes: products.filter((p) => p.category === 'perfume').length,
        totalAccessories: products.filter((p) => p.category === 'accessory').length,
        lowStockCount: products.filter((p) => p.stock <= 2).length,
        inventoryValue: products.reduce((sum, p) => sum + p.price * Math.max(0, p.stock), 0),
      },
    });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body || {};
    if (!body.name || !body.brand || !body.category || !Number.isFinite(Number(body.price))) {
      res.status(400).json({ error: 'Nombre, marca, categoría y precio son obligatorios.' });
      return;
    }
    const newProd: Product = {
      id: body.id || `${body.category}-${Date.now()}`,
      category: body.category,
      name: String(body.name).trim(),
      brand: String(body.brand).trim(),
      gender: body.gender || 'General',
      price: Number(body.price),
      stock: Math.max(0, parseInt(String(body.stock ?? 1), 10) || 0),
      available: body.available !== false && Number(body.stock ?? 1) > 0,
      image: String(body.image || ''),
      images: Array.isArray(body.images) && body.images.length ? body.images : body.image ? [String(body.image)] : [],
      description: String(body.description || ''),
      styles: Array.isArray(body.styles) ? body.styles : [],
      isNew: Boolean(body.isNew),
      isBestSeller: Boolean(body.isBestSeller),
      isFeatured: Boolean(body.isFeatured),
      isOffer: Boolean(body.isOffer),
      collection: body.collection || undefined,
      model: body.model || undefined,
      watchType: body.watchType || undefined,
      material: body.material || undefined,
      color: body.color || undefined,
      strap: body.strap || undefined,
      features: body.features || undefined,
      concentration: body.concentration || undefined,
      ml: body.ml || undefined,
      segment: body.segment || undefined,
      olfactory: body.olfactory || undefined,
      adminReferencePrice:
        body.adminReferencePrice != null && body.adminReferencePrice !== ''
          ? Number(body.adminReferencePrice)
          : null,
      priceSource: body.priceSource || null,
      acquisitionCost:
        body.acquisitionCost != null && body.acquisitionCost !== ''
          ? Number(body.acquisitionCost)
          : null,
    };

    products.unshift(newProd);
    writeJson(PRODUCTS_FILE, products);
    res.status(201).json(newProd);
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const idx = products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    const existing = products[idx];
    const body = req.body || {};
    const updatedStock =
      body.stock !== undefined ? Math.max(0, parseInt(String(body.stock), 10) || 0) : existing.stock;

    const updated: Product = {
      ...existing,
      ...body,
      id: existing.id,
      price: body.price !== undefined ? Number(body.price) : existing.price,
      stock: updatedStock,
      available: body.available !== undefined ? Boolean(body.available) : updatedStock > 0,
      images: Array.isArray(body.images)
        ? body.images
        : body.image
          ? [body.image, ...(existing.images || []).slice(1)]
          : existing.images,
    };
    products[idx] = updated;
    writeJson(PRODUCTS_FILE, products);
    res.json(updated);
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const before = products.length;
    products = products.filter((p) => p.id !== req.params.id);
    if (products.length === before) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    writeJson(PRODUCTS_FILE, products);
    res.json({ ok: true });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const { filename, dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Archivo de imagen inválido.' });
      return;
    }
    const saved = saveUploadedDataUrl(UPLOADS_DIR, '/uploads', String(filename || 'producto'), dataUrl);
    if (saved.error) {
      res.status(400).json({ error: saved.error });
      return;
    }
    res.json({ url: saved.url });
  });

  app.post('/api/admin/import', requireAdmin, (req, res) => {
    const rows = req.body?.rows;
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'No se recibieron filas válidas para importar.' });
      return;
    }
    let created = 0;
    let updated = 0;
    for (const r of rows) {
      const name = String(r.name || r.nombre || '').trim();
      const brand = String(r.brand || r.marca || '').trim();
      const price = Number(r.price ?? r.precio ?? 0);
      if (!name || !brand || !price || isNaN(price)) continue;

      const rawCat = String(r.category || r.categoria || 'watch').toLowerCase();
      const category =
        rawCat.includes('perfum')
          ? 'perfume'
          : rawCat.includes('acces')
            ? 'accessory'
            : 'watch';

      const id = r.id
        ? String(r.id).trim()
        : `${category}-imp-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const existingIdx = products.findIndex(
        (p) =>
          p.id === id ||
          (p.name.toLowerCase() === name.toLowerCase() &&
            p.brand.toLowerCase() === brand.toLowerCase() &&
            p.category === category)
      );

      const stock = Math.max(0, parseInt(String(r.stock ?? r.existencias ?? 5), 10) || 0);
      const image = String(r.image || r.foto || r.imagen || '').trim();
      const stylesRaw = String(r.styles || r.estilos || '')
        .split(/[,;|]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Product = {
        id: existingIdx !== -1 ? products[existingIdx].id : id,
        category,
        name,
        brand,
        gender: (r.gender || r.genero || 'General') as Product['gender'],
        price,
        stock,
        available: stock > 0,
        image: image || (existingIdx !== -1 ? products[existingIdx].image : ''),
        images: image ? [image] : existingIdx !== -1 ? products[existingIdx].images : [],
        description: String(
          r.description || r.descripcion || `${name} de ${brand}, curado para VELTRÉ.`
        ),
        styles: stylesRaw.length ? stylesRaw : existingIdx !== -1 ? products[existingIdx].styles : [],
        model: r.model || r.modelo || undefined,
        watchType: r.watchType || r.tipo || undefined,
        material: r.material || undefined,
        color: r.color || undefined,
        strap: r.strap || r.correa || undefined,
        concentration: r.concentration || r.concentracion || undefined,
        ml: r.ml || r.presentacion || undefined,
        segment: r.segment || r.segmento || undefined,
        adminReferencePrice:
          r.adminReferencePrice || r.precioReferencia
            ? Number(r.adminReferencePrice || r.precioReferencia)
            : null,
        acquisitionCost:
          r.acquisitionCost || r.costoAdquisicion
            ? Number(r.acquisitionCost || r.costoAdquisicion)
            : null,
      };

      if (existingIdx !== -1) {
        products[existingIdx] = { ...products[existingIdx], ...payload };
        updated++;
      } else {
        products.unshift(payload);
        created++;
      }
    }
    writeJson(PRODUCTS_FILE, products);
    res.json({ ok: true, created, updated, total: products.length });
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelado');
    const totalSales = validOrders.reduce((acc, o) => acc + o.total, 0);
    res.json({
      orders,
      summary: {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.status === 'Pendiente').length,
        totalSales,
      },
    });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const idx = orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pedido no encontrado.' });
      return;
    }
    const status = req.body?.status as OrderStatus | undefined;
    const paymentStatus = req.body?.paymentStatus as PaymentStatus | undefined;
    const allowedStatus: OrderStatus[] = ['Pendiente', 'Confirmado', 'Enviado', 'Entregado', 'Cancelado'];
    const allowedPayment: PaymentStatus[] = [
      'Pendiente de pago',
      'En verificación',
      'Pagado',
      'Contra entrega',
    ];
    if (status && allowedStatus.includes(status)) orders[idx].status = status;
    if (paymentStatus && allowedPayment.includes(paymentStatus)) {
      orders[idx].paymentStatus = paymentStatus;
    }
    writeJson(ORDERS_FILE, orders);
    res.json(orders[idx]);
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body || {};
    settings = {
      ...settings,
      ...body,
    };
    writeJson(SETTINGS_FILE, settings);
    res.json(settings);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VELTRÉ server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
