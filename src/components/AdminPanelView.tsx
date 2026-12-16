import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Download,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  BankAccountConfig,
  Order,
  OrderStatus,
  PaymentMethodConfig,
  PaymentStatus,
  Product,
  ProductCategory,
  StoreSettings,
} from '../types';
import { formatLempiras } from '../utils/format';
import { ProductImage } from './ProductImage';

interface AdminPanelViewProps {
  onExitAdmin: () => void;
  onDataUpdated: () => void;
}

type AdminTab = 'products' | 'import' | 'brands' | 'orders' | 'settings';

export function AdminPanelView({ onExitAdmin, onDataUpdated }: AdminPanelViewProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminToken, setAdminToken] = useState<string>('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('products');
  const [statusMsg, setStatusMsg] = useState('');

  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [prodTotal, setProdTotal] = useState(0);
  const [prodPage, setProdPage] = useState(1);
  const [prodTotalPages, setProdTotalPages] = useState(1);
  const [prodQuery, setProdQuery] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [summary, setSummary] = useState({
    totalProducts: 0,
    totalWatches: 0,
    totalPerfumes: 0,
    totalAccessories: 0,
    lowStockCount: 0,
    inventoryValue: 0,
  });

  // Product modal
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Import state
  const [importRows, setImportRows] = useState<Record<string, unknown>[]>([]);
  const [importFilename, setImportFilename] = useState('');
  const [importing, setImporting] = useState(false);

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSummary, setOrderSummary] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    totalSales: 0,
  });

  // Settings state
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [newBrandName, setNewBrandName] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  const adminFetch = (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (adminToken) headers.set('Authorization', `Bearer ${adminToken}`);
    return fetch(url, { ...init, headers });
  };

  const checkSession = async () => {
    setAuthLoading(true);
    try {
      const res = await adminFetch('/api/admin/session');
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      setAuthenticated(Boolean(data.authenticated));
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const loadProducts = async (p = prodPage, q = prodQuery, cat = prodCategory) => {
    const params = new URLSearchParams({ page: String(p), limit: '25' });
    if (q.trim()) params.set('q', q.trim());
    if (cat) params.set('category', cat);
    const res = await adminFetch(`/api/admin/products?${params.toString()}`);
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    setProducts(data.items || []);
    setProdTotal(data.total || 0);
    setProdTotalPages(data.totalPages || 1);
    if (data.summary) setSummary(data.summary);
  };

  const loadOrders = async () => {
    const res = await adminFetch('/api/admin/orders');
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
      if (data.summary) setOrderSummary(data.summary);
    }
  };

  const loadSettings = async () => {
    const res = await fetch('/api/settings');
    if (res.ok) {
      setSettings(await res.json());
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    loadProducts(prodPage, prodQuery, prodCategory);
    loadOrders();
    loadSettings();
  }, [authenticated, prodPage, prodQuery, prodCategory]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!configured && password !== confirmPassword) {
      setAuthError('Las contraseñas no coinciden.');
      return;
    }
    const endpoint = configured ? '/api/admin/login' : '/api/admin/setup';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Error de autenticación.');
      return;
    }
    setAdminToken(data.token || '');
    setPassword('');
    setConfirmPassword('');
    setConfigured(true);
    setAuthenticated(true);
  };

  const handleLogout = async () => {
    await adminFetch('/api/admin/logout', { method: 'POST' });
    setAdminToken('');
    setAuthenticated(false);
    onExitAdmin();
  };

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const url = isNewProduct
      ? '/api/admin/products'
      : `/api/admin/products/${encodeURIComponent(editingProduct.id || '')}`;
    const method = isNewProduct ? 'POST' : 'PUT';
    const res = await adminFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingProduct),
    });
    if (!res.ok) {
      const err = await res.json();
      notify(err.error || 'No se pudo guardar el producto.');
      return;
    }
    setEditingProduct(null);
    await loadProducts();
    onDataUpdated();
    notify(isNewProduct ? 'Producto agregado al catálogo.' : 'Producto actualizado.');
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await loadProducts();
      onDataUpdated();
      notify('Producto eliminado.');
    }
  };

  const handleQuickStock = async (prod: Product, nextStock: number) => {
    const res = await adminFetch(`/api/admin/products/${encodeURIComponent(prod.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stock: Math.max(0, nextStock), available: nextStock > 0 }),
    });
    if (res.ok) {
      await loadProducts();
      onDataUpdated();
    }
  };

  const handleImageFileUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const reader = new FileReader();
      const dataUrl: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await adminFetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al subir imagen');
      setEditingProduct((prev) =>
        prev
          ? {
              ...prev,
              image: data.url,
              images: [data.url, ...(prev.images || []).filter((u) => u !== prev.image)],
            }
          : prev
      );
      notify('Fotografía cargada correctamente.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al cargar fotografía.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFileImportRead = async (file: File) => {
    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf);
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
    setImportFilename(file.name);
    setImportRows(rows);
  };

  const handleDownloadTemplate = () => {
    const sample = [
      {
        name: 'Reloj Ejemplo Modelo X',
        brand: 'Casio',
        category: 'watch',
        gender: 'Caballero',
        price: 3200,
        stock: 5,
        model: 'MTP-Ejemplo',
        watchType: 'Analógico',
        material: 'Acero inoxidable',
        color: 'Plateado',
        strap: 'Brazalete de acero inoxidable',
        image: '',
        description: 'Reloj clásico en acero inoxidable.',
        adminReferencePrice: 3200,
        acquisitionCost: 2100,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Productos');
    XLSX.writeFile(wb, 'plantilla_veltre.xlsx');
  };

  const handleRunImport = async () => {
    if (importRows.length === 0) return;
    setImporting(true);
    try {
      const res = await adminFetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: importRows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al importar');
      setImportRows([]);
      setImportFilename('');
      await loadProducts();
      onDataUpdated();
      notify(`Importación completada: ${data.created} creados, ${data.updated} actualizados.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error durante la importación.');
    } finally {
      setImporting(false);
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    const res = await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      await loadOrders();
      notify('Pedido actualizado.');
    }
  };

  const handleSaveSettings = async (nextSettings: StoreSettings) => {
    const res = await adminFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextSettings),
    });
    if (res.ok) {
      setSettings(await res.json());
      onDataUpdated();
      notify('Configuración guardada.');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center p-6">
        <p className="text-sm text-[#49382E]">Verificando sesión administrativa...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E7E5E0] p-8">
          <div className="flex items-center gap-3 text-[#49382E]">
            <Lock className="w-5 h-5 text-[#C9A96E]" />
            <p className="text-xs tracking-[0.2em] uppercase text-[#A58B72]">
              Acceso Privado · VELTRÉ
            </p>
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium text-[#49382E]">
            {configured ? 'Panel de Administración' : 'Configurar acceso administrativo'}
          </h1>
          <p className="mt-2 text-xs text-[#242424]/75 leading-relaxed">
            {configured
              ? 'Ingresa la contraseña de administrador para gestionar inventario, precios, pedidos y configuración.'
              : 'Establece una contraseña privada para proteger el panel administrativo de tu tienda.'}
          </p>

          {authError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#49382E] mb-1">
                Contraseña administrativa
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
              />
            </div>

            {!configured && (
              <div>
                <label className="block text-xs font-medium text-[#49382E] mb-1">
                  Confirmar contraseña
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 text-xs font-semibold bg-[#49382E] text-white hover:bg-[#242424] transition-colors cursor-pointer"
            >
              {configured ? 'Ingresar al panel' : 'Guardar contraseña e ingresar'}
            </button>
          </form>

          <button
            type="button"
            onClick={onExitAdmin}
            className="mt-5 w-full text-center text-xs text-[#A58B72] hover:text-[#49382E] cursor-pointer"
          >
            Volver a la tienda pública
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F2EB] pb-16">
      {/* Top Admin Bar */}
      <div className="bg-white border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-[#A58B72] uppercase">
              Administración Privada
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#49382E]">
              VELTRÉ — Gestión de Boutique
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2 text-xs font-medium border border-[#E7E5E0] text-[#49382E] hover:bg-[#F5F2EB] cursor-pointer"
            >
              Ver tienda pública
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {statusMsg && (
          <div className="mb-6 p-3.5 bg-white border border-[#C9A96E] text-xs font-medium text-[#49382E]">
            {statusMsg}
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Total productos', value: summary.totalProducts.toLocaleString('es-HN') },
            {
              label: 'Relojes / Perfumes',
              value: `${summary.totalWatches} / ${summary.totalPerfumes}`,
            },
            { label: 'Valor inventario', value: formatLempiras(summary.inventoryValue) },
            { label: 'Pedidos recibidos', value: String(orderSummary.totalOrders) },
            { label: 'Ventas totales', value: formatLempiras(orderSummary.totalSales) },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#E7E5E0] p-4">
              <p className="text-xs text-[#A58B72]">{kpi.label}</p>
              <p className="mt-1 font-serif text-2xl font-medium text-[#49382E] tabular-nums">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1 p-1 bg-[#E7E5E0] mb-8 w-fit">
          {(
            [
              { id: 'products', label: 'Productos e inventario' },
              { id: 'import', label: 'Importar Excel / CSV' },
              { id: 'brands', label: 'Marcas y categorías' },
              { id: 'orders', label: 'Pedidos y ventas' },
              { id: 'settings', label: 'Configuración comercial' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-white text-[#49382E]' : 'text-[#49382E]/80 hover:text-[#242424]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: PRODUCTS */}
        {tab === 'products' && (
          <div className="bg-white border border-[#E7E5E0] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  value={prodQuery}
                  onChange={(e) => {
                    setProdQuery(e.target.value);
                    setProdPage(1);
                  }}
                  placeholder="Buscar por nombre, marca, modelo o ID..."
                  className="w-64 px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                />
                <select
                  value={prodCategory}
                  onChange={(e) => {
                    setProdCategory(e.target.value);
                    setProdPage(1);
                  }}
                  className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                >
                  <option value="">Todas las categorías</option>
                  <option value="watch">Relojes</option>
                  <option value="perfume">Perfumes</option>
                  <option value="accessory">Accesorios</option>
                </select>
                <span className="text-xs text-[#A58B72] tabular-nums">{prodTotal} registros</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsNewProduct(true);
                  setEditingProduct({
                    category: 'watch',
                    name: '',
                    brand: '',
                    gender: 'Caballero',
                    price: 0,
                    stock: 1,
                    available: true,
                    image: '',
                    images: [],
                    description: '',
                    styles: [],
                  });
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar producto</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E7E5E0] text-[#A58B72]">
                    <th className="py-3 pr-3 font-medium">Producto</th>
                    <th className="py-3 px-3 font-medium">Categoría</th>
                    <th className="py-3 px-3 font-medium">Precio VELTRÉ</th>
                    <th className="py-3 px-3 font-medium">Ref. Honduras / Costo</th>
                    <th className="py-3 px-3 font-medium">Existencias</th>
                    <th className="py-3 pl-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F2EB]">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F5F2EB]/50">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-white border border-[#E7E5E0] shrink-0 overflow-hidden">
                            <ProductImage
                              src={p.image}
                              alt={p.name}
                              category={p.category}
                              className="w-full h-full object-contain p-0.5"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#242424] line-clamp-1">{p.name}</p>
                            <p className="text-[11px] text-[#A58B72]">
                              {p.brand} · {p.gender}
                              {p.model ? ` · ${p.model}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 capitalize text-[#49382E]">
                        {p.category === 'watch'
                          ? 'Reloj'
                          : p.category === 'perfume'
                            ? 'Perfume'
                            : 'Accesorio'}
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#49382E] tabular-nums">
                        {formatLempiras(p.price)}
                      </td>
                      <td className="py-3 px-3 text-[#A58B72] tabular-nums">
                        <div>
                          Ref: {p.adminReferencePrice ? formatLempiras(p.adminReferencePrice) : 'Pendiente'}
                        </div>
                        <div>
                          Costo: {p.acquisitionCost ? formatLempiras(p.acquisitionCost) : 'Pendiente'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickStock(p, p.stock - 1)}
                            className="w-6 h-6 border border-[#E7E5E0] bg-white hover:bg-[#E7E5E0] cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-7 text-center tabular-nums font-medium">
                            {p.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQuickStock(p, p.stock + 1)}
                            className="w-6 h-6 border border-[#E7E5E0] bg-white hover:bg-[#E7E5E0] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewProduct(false);
                              setEditingProduct(p);
                            }}
                            className="p-1.5 text-[#49382E] hover:text-[#242424] cursor-pointer"
                            aria-label="Editar"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 text-[#A58B72] hover:text-red-700 cursor-pointer"
                            aria-label="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {prodTotalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={prodPage <= 1}
                  onClick={() => setProdPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 text-xs border border-[#E7E5E0] disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <span className="text-xs tabular-nums">
                  Página {prodPage} de {prodTotalPages}
                </span>
                <button
                  type="button"
                  disabled={prodPage >= prodTotalPages}
                  onClick={() => setProdPage((p) => Math.min(prodTotalPages, p + 1))}
                  className="px-3 py-1.5 text-xs border border-[#E7E5E0] disabled:opacity-40 cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EXCEL / CSV IMPORT */}
        {tab === 'import' && (
          <div className="bg-white border border-[#E7E5E0] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl text-[#49382E]">
                  Importación masiva desde Excel o CSV
                </h2>
                <p className="mt-1 text-xs text-[#A58B72]">
                  Sube un archivo .xlsx, .xls o .csv para agregar o actualizar productos del
                  catálogo VELTRÉ.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#49382E] text-[#49382E] hover:bg-[#F5F2EB] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar plantilla Excel</span>
              </button>
            </div>

            <label className="block border border-dashed border-[#A58B72] bg-[#F5F2EB] p-8 text-center cursor-pointer hover:border-[#49382E]">
              <Upload className="w-6 h-6 text-[#49382E] mx-auto mb-2" />
              <span className="text-xs font-medium text-[#49382E]">
                {importFilename
                  ? `Archivo cargado: ${importFilename} (${importRows.length} filas)`
                  : 'Seleccionar archivo Excel (.xlsx, .xls) o CSV'}
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileImportRead(file);
                }}
              />
            </label>

            {importRows.length > 0 && (
              <div className="space-y-4">
                <div className="overflow-x-auto max-h-72 border border-[#E7E5E0]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F5F2EB] sticky top-0">
                      <tr>
                        {Object.keys(importRows[0]).slice(0, 7).map((col) => (
                          <th key={col} className="p-2.5 font-medium text-[#49382E] border-b border-[#E7E5E0]">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {importRows.slice(0, 10).map((row, idx) => (
                        <tr key={idx} className="border-b border-[#F5F2EB]">
                          {Object.keys(importRows[0]).slice(0, 7).map((col) => (
                            <td key={col} className="p-2.5 text-[#242424]">
                              {String(row[col] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  disabled={importing}
                  onClick={handleRunImport}
                  className="px-6 py-3 text-xs font-semibold bg-[#49382E] text-white hover:bg-[#242424] cursor-pointer"
                >
                  {importing ? 'Importando...' : `Importar ${importRows.length} productos`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BRANDS & CATEGORIES */}
        {tab === 'brands' && settings && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E7E5E0] p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#49382E]">Marcas destacadas</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="Agregar marca..."
                  className="flex-1 px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBrandName.trim()) return;
                    const updated = {
                      ...settings,
                      managedBrands: [...new Set([...(settings.managedBrands || []), newBrandName.trim()])],
                    };
                    setNewBrandName('');
                    handleSaveSettings(updated);
                  }}
                  className="px-4 py-2 text-xs font-medium bg-[#49382E] text-white cursor-pointer"
                >
                  Agregar
                </button>
              </div>
              <div className="divide-y divide-[#F5F2EB]">
                {(settings.managedBrands || []).map((b) => (
                  <div key={b} className="py-2 flex items-center justify-between text-xs">
                    <span>{b}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveSettings({
                          ...settings,
                          managedBrands: settings.managedBrands.filter((x) => x !== b),
                        })
                      }
                      className="text-[#A58B72] hover:text-red-700 cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E7E5E0] p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#49382E]">Categorías de la tienda</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nueva categoría (ej. Lentes, Cuero)..."
                  className="flex-1 px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCategoryName.trim()) return;
                    const updated = {
                      ...settings,
                      managedCategories: [
                        ...new Set([...(settings.managedCategories || []), newCategoryName.trim()]),
                      ],
                    };
                    setNewCategoryName('');
                    handleSaveSettings(updated);
                  }}
                  className="px-4 py-2 text-xs font-medium bg-[#49382E] text-white cursor-pointer"
                >
                  Agregar
                </button>
              </div>
              <div className="divide-y divide-[#F5F2EB]">
                {(settings.managedCategories || []).map((c) => (
                  <div key={c} className="py-2 flex items-center justify-between text-xs">
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveSettings({
                          ...settings,
                          managedCategories: settings.managedCategories.filter((x) => x !== c),
                        })
                      }
                      className="text-[#A58B72] hover:text-red-700 cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS */}
        {tab === 'orders' && (
          <div className="bg-white border border-[#E7E5E0] p-6">
            <h2 className="font-serif text-2xl text-[#49382E] mb-4">Pedidos y ventas</h2>
            {orders.length === 0 ? (
              <p className="text-xs text-[#A58B72] py-8 text-center">
                Aún no se han registrado pedidos desde la tienda.
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <div key={o.id} className="border border-[#E7E5E0] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-semibold text-sm text-[#49382E]">
                          {o.orderNumber}
                        </span>
                        <span className="mx-2 text-[#A58B72]">·</span>
                        <span>{o.customerName}</span>
                        <span className="mx-2 text-[#A58B72]">·</span>
                        <span className="tabular-nums">{o.customerPhone}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-sm text-[#49382E] tabular-nums">
                          {formatLempiras(o.total)}
                        </span>
                        <select
                          value={o.paymentStatus || 'Pendiente de pago'}
                          onChange={(e) =>
                            handleUpdateOrderStatus(o.id, {
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="px-2.5 py-1.5 bg-[#F5F2EB] border border-[#E7E5E0]"
                        >
                          {(
                            [
                              'Pendiente de pago',
                              'En verificación',
                              'Pagado',
                              'Contra entrega',
                            ] as const
                          ).map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(o.id, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                          className="px-2.5 py-1.5 bg-[#F5F2EB] border border-[#E7E5E0]"
                        >
                          {(['Pendiente', 'Confirmado', 'Enviado', 'Entregado', 'Cancelado'] as const).map(
                            (s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>
                    <p className="text-[#A58B72]">
                      {o.city}, {o.department} — {o.address} · Pago: {o.paymentMethod}
                      {o.transactionRef ? ` · Ref: ${o.transactionRef}` : ''}
                      {o.receiptUrl && (
                        <>
                          {' · '}
                          <a
                            href={o.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline text-[#49382E]"
                          >
                            Ver comprobante
                          </a>
                        </>
                      )}
                    </p>
                    <div className="pt-2 border-t border-[#F5F2EB] space-y-1">
                      {o.items.map((item) => (
                        <div key={item.productId} className="flex justify-between">
                          <span>
                            {item.quantity}x {item.brand} {item.name}
                          </span>
                          <span className="tabular-nums">
                            {formatLempiras(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: COMMERCIAL SETTINGS */}
        {tab === 'settings' && settings && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveSettings(settings);
            }}
            className="bg-white border border-[#E7E5E0] p-6 space-y-6"
          >
            <h2 className="font-serif text-2xl text-[#49382E]">
              Configuración comercial de Honduras
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Número de WhatsApp (ej. +504 9999-9999)
                </label>
                <input
                  type="text"
                  value={settings.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Correo de contacto
                </label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Dirección o cobertura comercial
                </label>
                <input
                  type="text"
                  value={settings.contactAddress}
                  onChange={(e) => setSettings({ ...settings, contactAddress: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Horario de atención
                </label>
                <input
                  type="text"
                  value={settings.businessHours}
                  onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Costo de envío estándar (L.)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.defaultShippingCost}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultShippingCost: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Envío gratis desde (L.)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.freeShippingThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0] tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Política de envíos
                </label>
                <textarea
                  rows={2}
                  value={settings.shippingPolicy}
                  onChange={(e) => setSettings({ ...settings, shippingPolicy: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Política de devoluciones y garantía
                </label>
                <textarea
                  rows={2}
                  value={settings.returnPolicy}
                  onChange={(e) => setSettings({ ...settings, returnPolicy: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>
            </div>

            {/* Configurable Payment Methods */}
            <div className="pt-4 border-t border-[#E7E5E0] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[#49382E]">Métodos de pago configurables</p>
                <button
                  type="button"
                  onClick={() => {
                    const next: PaymentMethodConfig = {
                      id: `pm-${Date.now()}`,
                      name: 'Nuevo método de pago',
                      instructions: '',
                      enabled: true,
                    };
                    setSettings({
                      ...settings,
                      paymentMethods: [...settings.paymentMethods, next],
                    });
                  }}
                  className="px-3 py-1.5 border border-[#E7E5E0] text-[#49382E] cursor-pointer"
                >
                  + Agregar método
                </button>
              </div>
              {settings.paymentMethods.map((pm, idx) => (
                <div key={pm.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-[#F5F2EB] p-3 border border-[#E7E5E0]">
                  <input
                    type="text"
                    value={pm.name}
                    onChange={(e) => {
                      const next = [...settings.paymentMethods];
                      next[idx] = { ...pm, name: e.target.value };
                      setSettings({ ...settings, paymentMethods: next });
                    }}
                    className="md:col-span-4 px-2.5 py-1.5 bg-white border border-[#E7E5E0]"
                  />
                  <input
                    type="text"
                    value={pm.instructions}
                    placeholder="Instrucciones para el cliente"
                    onChange={(e) => {
                      const next = [...settings.paymentMethods];
                      next[idx] = { ...pm, instructions: e.target.value };
                      setSettings({ ...settings, paymentMethods: next });
                    }}
                    className="md:col-span-6 px-2.5 py-1.5 bg-white border border-[#E7E5E0]"
                  />
                  <label className="md:col-span-1 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pm.enabled}
                      onChange={(e) => {
                        const next = [...settings.paymentMethods];
                        next[idx] = { ...pm, enabled: e.target.checked };
                        setSettings({ ...settings, paymentMethods: next });
                      }}
                    />
                    <span>Activo</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        paymentMethods: settings.paymentMethods.filter((_, i) => i !== idx),
                      })
                    }
                    className="md:col-span-1 text-right text-[#A58B72] hover:text-red-700 cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>

            {/* Honduran Bank Accounts for Transfers */}
            <div className="pt-4 border-t border-[#E7E5E0] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[#49382E]">
                  Cuentas bancarias para transferencias (Honduras)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const next: BankAccountConfig = {
                      id: `bank-${Date.now()}`,
                      bankName: 'Banco',
                      accountHolder: 'Caleb Ortiz',
                      accountNumber: '',
                      accountType: 'Cuenta de ahorro L.',
                      enabled: true,
                    };
                    setSettings({
                      ...settings,
                      bankAccounts: [...(settings.bankAccounts || []), next],
                    });
                  }}
                  className="px-3 py-1.5 border border-[#E7E5E0] text-[#49382E] cursor-pointer"
                >
                  + Agregar cuenta bancaria
                </button>
              </div>
              {(settings.bankAccounts || []).map((acc, idx) => (
                <div
                  key={acc.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-[#F5F2EB] p-3 border border-[#E7E5E0]"
                >
                  <input
                    type="text"
                    value={acc.bankName}
                    placeholder="Banco (ej. BAC, Ficohsa)"
                    onChange={(e) => {
                      const next = [...(settings.bankAccounts || [])];
                      next[idx] = { ...acc, bankName: e.target.value };
                      setSettings({ ...settings, bankAccounts: next });
                    }}
                    className="md:col-span-2 px-2.5 py-1.5 bg-white border border-[#E7E5E0]"
                  />
                  <input
                    type="text"
                    value={acc.accountType}
                    placeholder="Tipo de cuenta"
                    onChange={(e) => {
                      const next = [...(settings.bankAccounts || [])];
                      next[idx] = { ...acc, accountType: e.target.value };
                      setSettings({ ...settings, bankAccounts: next });
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 bg-white border border-[#E7E5E0]"
                  />
                  <input
                    type="text"
                    value={acc.accountNumber}
                    placeholder="Número de cuenta"
                    onChange={(e) => {
                      const next = [...(settings.bankAccounts || [])];
                      next[idx] = { ...acc, accountNumber: e.target.value };
                      setSettings({ ...settings, bankAccounts: next });
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 bg-white border border-[#E7E5E0]"
                  />
                  <input
                    type="text"
                    value={acc.accountHolder}
                    placeholder="Titular"
                    onChange={(e) => {
                      const next = [...(settings.bankAccounts || [])];
                      next[idx] = { ...acc, accountHolder: e.target.value };
                      setSettings({ ...settings, bankAccounts: next });
                    }}
                    className="md:col-span-2 px-2.5 py-1.5 bg-white border border-[#E7E5E0]"
                  />
                  <label className="md:col-span-1 flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acc.enabled}
                      onChange={(e) => {
                        const next = [...(settings.bankAccounts || [])];
                        next[idx] = { ...acc, enabled: e.target.checked };
                        setSettings({ ...settings, bankAccounts: next });
                      }}
                    />
                    <span>Activa</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        bankAccounts: (settings.bankAccounts || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="md:col-span-1 text-right text-[#A58B72] hover:text-red-700 cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="px-6 py-3 text-xs font-semibold bg-[#49382E] text-white hover:bg-[#242424] cursor-pointer"
            >
              Guardar configuración
            </button>
          </form>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#242424]/50">
          <div className="bg-white border border-[#E7E5E0] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E7E5E0]">
              <h2 className="font-serif text-2xl text-[#49382E]">
                {isNewProduct ? 'Nuevo producto' : 'Editar producto'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 text-[#49382E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">Categoría</label>
                  <select
                    value={editingProduct.category || 'watch'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as ProductCategory,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                  >
                    <option value="watch">Reloj</option>
                    <option value="perfume">Perfume</option>
                    <option value="accessory">Accesorio</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">Marca *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.brand || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">Género</label>
                  <select
                    value={editingProduct.gender || 'General'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        gender: e.target.value as Product['gender'],
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                  >
                    <option value="Caballero">Caballero</option>
                    <option value="Dama">Dama</option>
                    <option value="Unisex">Unisex</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Nombre exacto del producto *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">
                    Precio VELTRÉ (L.) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step="0.01"
                    value={editingProduct.price ?? 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">
                    Precio ref. Honduras
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editingProduct.adminReferencePrice ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        adminReferencePrice: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">
                    Costo adquisición (L.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editingProduct.acquisitionCost ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        acquisitionCost: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#49382E] mb-1">Existencias *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.stock ?? 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0] tabular-nums"
                  />
                </div>
              </div>

              {/* Photo URL + Upload */}
              <div className="space-y-2">
                <label className="block font-medium text-[#49382E]">
                  Fotografía del producto (URL o subir archivo)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingProduct.image || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, image: e.target.value })
                    }
                    placeholder="https://... o /uploads/..."
                    className="flex-1 px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                  />
                  <label className="px-4 py-2 border border-[#49382E] text-[#49382E] cursor-pointer whitespace-nowrap">
                    {uploadingImage ? 'Subiendo...' : 'Subir foto'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageFileUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              {editingProduct.category === 'watch' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Modelo</label>
                    <input
                      type="text"
                      value={editingProduct.model || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, model: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Tipo de reloj</label>
                    <input
                      type="text"
                      value={editingProduct.watchType || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, watchType: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Material</label>
                    <input
                      type="text"
                      value={editingProduct.material || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, material: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Color</label>
                    <input
                      type="text"
                      value={editingProduct.color || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, color: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-[#49382E] mb-1">Tipo de correa</label>
                    <input
                      type="text"
                      value={editingProduct.strap || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, strap: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Presentación (ml)</label>
                    <input
                      type="text"
                      value={editingProduct.ml || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, ml: e.target.value })}
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Concentración</label>
                    <input
                      type="text"
                      value={editingProduct.concentration || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, concentration: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Segmento</label>
                    <select
                      value={editingProduct.segment || 'Diseñador'}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, segment: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                    >
                      <option value="Diseñador">Diseñador</option>
                      <option value="Árabe">Árabe</option>
                      <option value="Nicho">Nicho</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium text-[#49382E] mb-1">
                  Descripción comercial (en español)
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#E7E5E0]"
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.available)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, available: e.target.checked })
                    }
                  />
                  <span>Publicado / Disponible</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.isNew)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isNew: e.target.checked })
                    }
                  />
                  <span>Marcar como novedad</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.isBestSeller)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, isBestSeller: e.target.checked })
                    }
                  />
                  <span>Marcar como más vendido</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E7E5E0] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-[#E7E5E0] text-[#49382E] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#49382E] text-white font-semibold cursor-pointer"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
