import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MessageCircle,
  ShieldCheck,
  Truck,
  Upload,
} from 'lucide-react';
import type { BankAccountConfig, CartItem, Order, StoreSettings } from '../types';
import { buildWhatsAppUrl, formatLempiras, HONDURAS_DEPARTMENTS } from '../utils/format';
import { ProductImage } from './ProductImage';

interface CheckoutViewProps {
  items: CartItem[];
  settings: StoreSettings;
  verifiedOrder?: Order | null;
  cancelledNotice?: boolean;
  onBackToStore: () => void;
  onOrderCompleted: (order: Order) => void;
}

type PaymentMethodChoice = 'tarjeta' | 'transferencia' | 'contra_entrega';

export function CheckoutView({
  items,
  settings,
  verifiedOrder,
  cancelledNotice,
  onBackToStore,
  onOrderCompleted,
}: CheckoutViewProps) {
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<BankAccountConfig[]>([]);
  const [method, setMethod] = useState<PaymentMethodChoice>('tarjeta');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [department, setDepartment] = useState('Francisco Morazán');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [transactionRef, setTransactionRef] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(verifiedOrder || null);

  useEffect(() => {
    if (verifiedOrder) setCompletedOrder(verifiedOrder);
  }, [verifiedOrder]);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((data) => {
        setStripeConfigured(Boolean(data.stripeConfigured));
        setBankAccounts(data.bankAccounts || []);
      })
      .catch(() => {});
  }, []);

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const freeThreshold = settings.freeShippingThreshold || 4500;
  const shippingCost =
    subtotal >= freeThreshold || subtotal === 0 ? 0 : settings.defaultShippingCost || 150;
  const total = subtotal + shippingCost;

  const handleReceiptUpload = async (file: File) => {
    setUploadingReceipt(true);
    setError('');
    try {
      const reader = new FileReader();
      const dataUrl: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/orders/receipt-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo subir el comprobante.');
      setReceiptUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir comprobante.');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        customerName,
        customerPhone,
        customerEmail,
        department,
        city,
        address,
        notes,
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      };

      if (method === 'tarjeta') {
        const res = await fetch('/api/payments/stripe-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'No se pudo iniciar la transacción con tarjeta.');
        }
        window.location.href = data.url;
        return;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          paymentProvider: method,
          paymentMethod:
            method === 'transferencia'
              ? 'Transferencia o depósito bancario (Honduras)'
              : 'Pago contra entrega (Honduras)',
          transactionRef: method === 'transferencia' ? transactionRef : undefined,
          receiptUrl: method === 'transferencia' ? receiptUrl : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo registrar el pedido.');
      setCompletedOrder(data);
      onOrderCompleted(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar el pago.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    const waUrl = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Hola VELTRÉ, acabo de completar mi pedido ${completedOrder.orderNumber} (${completedOrder.paymentStatus}) a nombre de ${completedOrder.customerName} por ${formatLempiras(completedOrder.total)}.`
    );

    return (
      <div className="bg-[#F5F2EB] min-h-screen py-12 lg:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#E7E5E0] p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#C9A96E] shrink-0" />
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-[#A58B72]">
                  Comprobante de pedido VELTRÉ
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#49382E]">
                  Orden {completedOrder.orderNumber}
                </h1>
              </div>
            </div>

            <div className="p-4 bg-[#F5F2EB] border border-[#E7E5E0] text-sm space-y-1">
              <p className="font-medium text-[#49382E]">
                Estado del pago: {completedOrder.paymentStatus}
              </p>
              <p className="text-xs text-[#242424]/75">
                Método: {completedOrder.paymentMethod}
                {completedOrder.transactionRef ? ` · Ref: ${completedOrder.transactionRef}` : ''}
              </p>
            </div>

            <div className="text-sm text-[#242424]/85 space-y-1">
              <p>
                <span className="text-[#A58B72]">Cliente:</span> {completedOrder.customerName} ·{' '}
                {completedOrder.customerPhone}
              </p>
              <p>
                <span className="text-[#A58B72]">Envío a:</span> {completedOrder.city},{' '}
                {completedOrder.department} — {completedOrder.address}
              </p>
            </div>

            <div className="border-t border-[#E7E5E0] pt-4 space-y-2.5 text-sm">
              {completedOrder.items.map((item) => (
                <div key={item.productId} className="flex justify-between gap-4">
                  <span>
                    {item.quantity}x {item.brand} — {item.name}
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatLempiras(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="border-t border-[#E7E5E0] pt-3 flex justify-between text-xs text-[#A58B72]">
                <span>Envío en Honduras</span>
                <span className="tabular-nums">
                  {completedOrder.shippingCost === 0
                    ? 'Gratis'
                    : formatLempiras(completedOrder.shippingCost)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-lg text-[#49382E]">
                <span>Total</span>
                <span className="tabular-nums">{formatLempiras(completedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold bg-[#49382E] text-white"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Notificar por WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={onBackToStore}
                className="px-6 py-3 text-xs font-semibold border border-[#49382E] text-[#49382E] hover:bg-[#F5F2EB] cursor-pointer"
              >
                Volver a la boutique
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F2EB] min-h-screen py-10 lg:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#49382E] hover:text-[#242424] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Seguir comprando</span>
        </button>

        <div className="mb-8">
          <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
            Proceso de Compra Seguro
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#49382E]">
            Sección de pago
          </h1>
        </div>

        {cancelledNotice && (
          <div className="mb-6 p-4 bg-white border border-[#C9A96E] text-xs text-[#49382E]">
            La transacción con tarjeta fue cancelada. Tus productos siguen disponibles en la bolsa
            para que completes tu pago cuando desees.
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-white border border-[#E7E5E0] p-12 text-center">
            <p className="font-serif text-2xl text-[#49382E]">Tu bolsa de compras está vacía</p>
            <p className="mt-2 text-sm text-[#A58B72]">
              Agrega un reloj o perfume antes de proceder al pago.
            </p>
            <button
              type="button"
              onClick={onBackToStore}
              className="mt-6 px-6 py-3 text-xs font-medium bg-[#49382E] text-white cursor-pointer"
            >
              Explorar catálogo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Shipping + Real Payment Selection */}
            <div className="lg:col-span-7 space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800">
                  {error}
                </div>
              )}

              {/* Step 1: Shipping in Honduras */}
              <div className="bg-white border border-[#E7E5E0] p-6 sm:p-7 space-y-4">
                <div className="flex items-center gap-2 text-[#49382E] pb-3 border-b border-[#E7E5E0]">
                  <Truck className="w-4 h-4 text-[#C9A96E]" />
                  <h2 className="font-serif text-2xl font-medium">1. Datos de envío en Honduras</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-[#49382E] mb-1">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+504 ..."
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">
                      Correo electrónico (para recibo)
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Departamento *</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    >
                      {HONDURAS_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-[#49382E] mb-1">Ciudad *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Ej. Tegucigalpa / San Pedro Sula"
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-[#49382E] mb-1">
                      Dirección exacta *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Colonia, residencial, número de casa o referencia"
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-[#49382E] mb-1">
                      Notas adicionales (opcional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Instrucciones de entrega o envoltura de regalo"
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Payment Method */}
              <div className="bg-white border border-[#E7E5E0] p-6 sm:p-7 space-y-5">
                <div className="flex items-center gap-2 text-[#49382E] pb-3 border-b border-[#E7E5E0]">
                  <Lock className="w-4 h-4 text-[#C9A96E]" />
                  <h2 className="font-serif text-2xl font-medium">2. Método de pago</h2>
                </div>

                <div className="space-y-3">
                  {/* Option A: Real Card Payment via Stripe */}
                  <div
                    className={`border p-4 transition-colors ${
                      method === 'tarjeta' ? 'border-[#49382E] bg-[#F5F2EB]/60' : 'border-[#E7E5E0]'
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={method === 'tarjeta'}
                        onChange={() => setMethod('tarjeta')}
                      />
                      <CreditCard className="w-4 h-4 text-[#49382E]" />
                      <span className="text-sm font-semibold text-[#49382E]">
                        Pago en línea con tarjeta de crédito o débito
                      </span>
                    </label>

                    {method === 'tarjeta' && (
                      <div className="mt-3 pl-7 text-xs text-[#242424]/80 space-y-2">
                        {stripeConfigured ? (
                          <p>
                            Al confirmar, serás dirigido a la pasarela encriptada de{' '}
                            <strong>Stripe Checkout</strong> para completar el pago real en
                            lempiras hondureños (HNL) con Visa, Mastercard o American Express.
                          </p>
                        ) : (
                          <p className="p-3 bg-white border border-[#E7E5E0] text-[#49382E]">
                            Pasarela de tarjeta lista para conectarse: configura tu variable{' '}
                            <code className="font-mono">STRIPE_SECRET_KEY</code> en los Secretos
                            del proyecto para procesar cargos reales con tarjeta, o utiliza
                            transferencia bancaria / contra entrega aquí abajo.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Option B: Bank Transfer (Honduras) with Reference & Receipt Upload */}
                  <div
                    className={`border p-4 transition-colors ${
                      method === 'transferencia'
                        ? 'border-[#49382E] bg-[#F5F2EB]/60'
                        : 'border-[#E7E5E0]'
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={method === 'transferencia'}
                        onChange={() => setMethod('transferencia')}
                      />
                      <Building2 className="w-4 h-4 text-[#49382E]" />
                      <span className="text-sm font-semibold text-[#49382E]">
                        Transferencia o depósito bancario (Honduras)
                      </span>
                    </label>

                    {method === 'transferencia' && (
                      <div className="mt-4 pl-7 space-y-4 text-xs">
                        {bankAccounts.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {bankAccounts.map((acc) => (
                              <div key={acc.id} className="bg-white border border-[#E7E5E0] p-3">
                                <p className="font-semibold text-[#49382E]">{acc.bankName}</p>
                                <p className="mt-0.5 text-[#242424]/80">{acc.accountType}</p>
                                <p className="mt-1 font-mono text-xs text-[#242424] tabular-nums">
                                  {acc.accountNumber}
                                </p>
                                <p className="mt-0.5 text-[#A58B72]">Titular: {acc.accountHolder}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="p-3 bg-white border border-[#E7E5E0] text-[#A58B72]">
                            Las cuentas bancarias de la boutique pueden agregarse en el Panel de
                            Administración → Configuración comercial.
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-medium text-[#49382E] mb-1">
                              Número de referencia o comprobante *
                            </label>
                            <input
                              type="text"
                              value={transactionRef}
                              onChange={(e) => setTransactionRef(e.target.value)}
                              placeholder="Ej. TRF-849201"
                              className="w-full px-3 py-2 bg-white border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                            />
                          </div>
                          <div>
                            <label className="block font-medium text-[#49382E] mb-1">
                              Adjuntar captura o comprobante
                            </label>
                            <label className="flex items-center justify-center gap-2 px-3 py-2 bg-white border border-[#E7E5E0] hover:border-[#49382E] cursor-pointer text-[#49382E]">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingReceipt
                                  ? 'Subiendo...'
                                  : receiptUrl
                                    ? 'Comprobante cargado'
                                    : 'Subir imagen o PDF'}
                              </span>
                              <input
                                type="file"
                                accept="image/*,.pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleReceiptUpload(f);
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option C: Cash on Delivery */}
                  <div
                    className={`border p-4 transition-colors ${
                      method === 'contra_entrega'
                        ? 'border-[#49382E] bg-[#F5F2EB]/60'
                        : 'border-[#E7E5E0]'
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={method === 'contra_entrega'}
                        onChange={() => setMethod('contra_entrega')}
                      />
                      <ShieldCheck className="w-4 h-4 text-[#49382E]" />
                      <span className="text-sm font-semibold text-[#49382E]">
                        Pago contra entrega en Honduras
                      </span>
                    </label>
                    {method === 'contra_entrega' && (
                      <p className="mt-2 pl-7 text-xs text-[#242424]/75">
                        Realiza tu pago al recibir tu pedido en las zonas habilitadas de entrega.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Order Summary */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E7E5E0] p-6 sm:p-7 space-y-5">
              <h2 className="font-serif text-2xl font-medium text-[#49382E] pb-3 border-b border-[#E7E5E0]">
                Resumen del pedido
              </h2>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="flex items-center gap-3 text-xs">
                    <div className="w-14 h-14 bg-white border border-[#F5F2EB] shrink-0 overflow-hidden">
                      <ProductImage
                        src={product.image}
                        alt={product.name}
                        category={product.category}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#242424] line-clamp-1">{product.name}</p>
                      <p className="text-[#A58B72] tabular-nums">
                        {quantity} × {formatLempiras(product.price)}
                      </p>
                    </div>
                    <span className="font-semibold text-[#49382E] tabular-nums">
                      {formatLempiras(product.price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E7E5E0] space-y-2 text-sm">
                <div className="flex justify-between text-[#242424]/75">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatLempiras(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#242424]/75">
                  <span>Envío en Honduras</span>
                  <span className="tabular-nums">
                    {shippingCost === 0 ? 'Gratis' : formatLempiras(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-lg text-[#49382E] pt-2 border-t border-[#F5F2EB]">
                  <span>Total a pagar</span>
                  <span className="tabular-nums">{formatLempiras(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || (method === 'tarjeta' && !stripeConfigured)}
                className="w-full py-3.5 text-xs font-semibold tracking-wide bg-[#49382E] text-white hover:bg-[#242424] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Procesando transacción...'
                  : method === 'tarjeta'
                    ? `Pagar ${formatLempiras(total)} con tarjeta`
                    : `Confirmar pedido por ${formatLempiras(total)}`}
              </button>

              <p className="text-[11px] text-[#A58B72] text-center">
                Precios en lempiras hondureños (L.). Transacción segura VELTRÉ.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
