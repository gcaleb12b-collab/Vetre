import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import type { CartItem, CatalogMeta, Order, Product, StoreSettings } from './types';
import { buildWhatsAppUrl } from './utils/format';
import { Header, type NavSection } from './components/Header';
import { HomeView } from './components/HomeView';
import { WatchesView } from './components/WatchesView';
import { PerfumesView } from './components/PerfumesView';
import { CollectionsSpecialView } from './components/CollectionsSpecialView';
import { ProductDetailView } from './components/ProductDetailView';
import { SearchResultsView } from './components/SearchResultsView';
import { CartDrawer } from './components/CartDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CheckoutView } from './components/CheckoutView';
import { Footer } from './components/Footer';
import { AdminPanelView } from './components/AdminPanelView';

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'VELTRÉ',
  slogan: 'TIEMPO. AROMA. ELEGANCIA.',
  country: 'Honduras',
  currency: 'L.',
  whatsappNumber: '',
  contactEmail: '',
  contactAddress: 'Honduras — Atención personalizada y envíos a nivel nacional',
  businessHours: 'Lunes a sábado · Horario comercial',
  shippingCoverage: 'Envíos a todo Honduras.',
  shippingPolicy: '',
  returnPolicy: '',
  defaultShippingCost: 150,
  freeShippingThreshold: 4500,
  paymentMethods: [],
  bankAccounts: [],
  managedBrands: [],
  managedCategories: [],
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [section, setSection] = useState<NavSection>(() => {
    if (window.location.pathname === '/admin') return 'admin';
    const params = new URLSearchParams(window.location.search);
    if (params.get('pago')) return 'pago';
    return 'inicio';
  });
  const [preset, setPreset] = useState<Record<string, string> | undefined>(undefined);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');

  const [meta, setMeta] = useState<CatalogMeta | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => readStorage('veltre_cart', []));
  const [wishlist, setWishlist] = useState<Product[]>(() => readStorage('veltre_wishlist', []));
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [verifiedOrder, setVerifiedOrder] = useState<Order | null>(null);
  const [paymentCancelled, setPaymentCancelled] = useState(false);

  const loadStoreData = useCallback(async () => {
    try {
      const [metaRes, setRes] = await Promise.all([fetch('/api/meta'), fetch('/api/settings')]);
      if (metaRes.ok) setMeta(await metaRes.json());
      if (setRes.ok) setSettings(await setRes.json());
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  // Handle return from Stripe Checkout (?pago=exito&orderId=...&session_id=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pago = params.get('pago');
    const orderId = params.get('orderId');
    const sessionId = params.get('session_id');
    if (pago === 'exito' && orderId && sessionId) {
      fetch(
        `/api/payments/verify-stripe?orderId=${encodeURIComponent(orderId)}&session_id=${encodeURIComponent(sessionId)}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.paid && data.order) {
            setVerifiedOrder(data.order);
            setCart([]);
            loadStoreData();
          }
        })
        .finally(() => {
          window.history.replaceState({}, '', '/');
        });
    } else if (pago === 'cancelado') {
      setPaymentCancelled(true);
      window.history.replaceState({}, '', '/');
    }
  }, [loadStoreData]);

  useEffect(() => {
    localStorage.setItem('veltre_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('veltre_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname === '/admin') {
        setSection('admin');
      } else if (section === 'admin') {
        setSection('inicio');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [section]);

  const favoriteIds = useMemo(() => new Set(wishlist.map((p) => p.id)), [wishlist]);
  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const handleNavigate = (next: NavSection, nextPreset?: Record<string, string>) => {
    setSelectedProductId(null);
    setGlobalSearch('');
    setVerifiedOrder(null);
    setPaymentCancelled(false);
    setPreset(nextPreset);
    setSection(next);
    if (next === 'admin') {
      window.history.pushState({}, '', '/admin');
    } else if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(product.stock || 99, updated[idx].quantity + qty),
        };
        return updated;
      }
      return [...prev, { product, quantity: qty }];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i))
    );
  };

  const handleRemoveCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleToggleFavorite = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev];
    });
  };

  if (section === 'admin') {
    return (
      <AdminPanelView
        onExitAdmin={() => handleNavigate('inicio')}
        onDataUpdated={loadStoreData}
      />
    );
  }

  const floatingWaUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hola VELTRÉ, me gustaría recibir asesoría sobre sus relojes y perfumes.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F2EB] text-[#242424]">
      <Header
        activeSection={section}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        searchQuery={globalSearch}
        onNavigate={(sec) => handleNavigate(sec)}
        onSearchSubmit={(q) => {
          setSelectedProductId(null);
          setGlobalSearch(q);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
      />

      <main className="flex-1">
        {selectedProductId ? (
          <ProductDetailView
            productId={selectedProductId}
            settings={settings}
            favoriteIds={favoriteIds}
            onBack={() => setSelectedProductId(null)}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onToggleFavorite={handleToggleFavorite}
            onNavigateContact={() => handleNavigate('contacto')}
          />
        ) : globalSearch ? (
          <SearchResultsView
            query={globalSearch}
            favoriteIds={favoriteIds}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleFavorite={handleToggleFavorite}
            onClearSearch={() => setGlobalSearch('')}
          />
        ) : section === 'pago' ? (
          <CheckoutView
            items={cart}
            settings={settings}
            verifiedOrder={verifiedOrder}
            cancelledNotice={paymentCancelled}
            onBackToStore={() => handleNavigate('inicio')}
            onOrderCompleted={() => {
              setCart([]);
              loadStoreData();
            }}
          />
        ) : section === 'inicio' ? (
          <HomeView
            meta={meta}
            favoriteIds={favoriteIds}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : section === 'relojes' ? (
          <WatchesView
            meta={meta}
            initialPreset={preset}
            favoriteIds={favoriteIds}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : section === 'perfumes' ? (
          <PerfumesView
            meta={meta}
            initialPreset={preset}
            favoriteIds={favoriteIds}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : (
          <CollectionsSpecialView
            mode={section}
            meta={meta}
            settings={settings}
            favoriteIds={favoriteIds}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleFavorite={handleToggleFavorite}
          />
        )}
      </main>

      <Footer settings={settings} onNavigate={(sec) => handleNavigate(sec)} />

      {floatingWaUrl ? (
        <a
          href={floatingWaUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Consultar por WhatsApp"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 bg-[#49382E] text-white text-xs font-medium shadow-md hover:bg-[#242424] transition-colors"
        >
          <MessageCircle className="w-4 h-4 text-[#C9A96E]" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => handleNavigate('contacto')}
          aria-label="Atención al cliente VELTRÉ"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 bg-[#49382E] text-white text-xs font-medium shadow-md hover:bg-[#242424] transition-colors cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 text-[#C9A96E]" />
          <span className="hidden sm:inline">Asesoría</span>
        </button>
      )}

      <CartDrawer
        open={cartOpen}
        items={cart}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCart}
        onProceedToPayment={() => handleNavigate('pago')}
      />

      <WishlistDrawer
        open={wishlistOpen}
        items={wishlist}
        onClose={() => setWishlistOpen(false)}
        onSelectProduct={handleSelectProduct}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onRemoveFavorite={handleToggleFavorite}
      />
    </div>
  );
}
