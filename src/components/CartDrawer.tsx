import { Minus, Plus, Trash2, X } from 'lucide-react';
import type { CartItem, StoreSettings } from '../types';
import { formatLempiras } from '../utils/format';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToPayment: () => void;
}

export function CartDrawer({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedToPayment,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const freeThreshold = settings.freeShippingThreshold || 4500;
  const shippingCost =
    subtotal >= freeThreshold || subtotal === 0 ? 0 : settings.defaultShippingCost || 150;
  const total = subtotal + shippingCost;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#242424]/40" onClick={onClose} />
      <aside className="relative w-full max-w-md bg-[#F5F2EB] h-full flex flex-col border-l border-[#E7E5E0] shadow-xl">
        <div className="px-6 py-4 bg-white border-b border-[#E7E5E0] flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium text-[#49382E]">Bolsa de compras</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar bolsa"
            className="p-2 text-[#49382E] hover:text-[#242424] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] p-8 text-center">
              <p className="font-serif text-2xl text-[#49382E]">Tu bolsa está vacía</p>
              <p className="mt-2 text-xs text-[#A58B72]">
                Explora nuestra colección de relojes y perfumes para añadir tus piezas favoritas.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-white border border-[#E7E5E0] px-4 py-3 text-xs text-[#49382E]">
                {subtotal >= freeThreshold ? (
                  <span>Envío sin costo aplicado en tu pedido dentro de Honduras.</span>
                ) : (
                  <span className="tabular-nums">
                    Envío gratis en Honduras a partir de {formatLempiras(freeThreshold)}.
                  </span>
                )}
              </div>

              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="bg-white border border-[#E7E5E0] p-4 flex gap-4 items-center"
                >
                  <div className="w-20 h-20 bg-white border border-[#F5F2EB] shrink-0 overflow-hidden">
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      category={product.category}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-[#A58B72] truncate">{product.brand}</p>
                    <p className="text-sm font-medium text-[#242424] line-clamp-2">{product.name}</p>
                    <p className="mt-1 text-sm font-semibold text-[#49382E] tabular-nums">
                      {formatLempiras(product.price)}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E7E5E0]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-[#49382E] cursor-pointer"
                          aria-label="Restar"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs tabular-nums">{quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(product.id, Math.min(product.stock || 10, quantity + 1))
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#49382E] cursor-pointer"
                          aria-label="Sumar"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        className="p-1.5 text-[#A58B72] hover:text-[#49382E] cursor-pointer"
                        aria-label="Eliminar producto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E7E5E0] space-y-4">
            <div className="space-y-1.5 text-sm">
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
              <div className="flex justify-between font-semibold text-base text-[#49382E] pt-2 border-t border-[#F5F2EB]">
                <span>Total</span>
                <span className="tabular-nums">{formatLempiras(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToPayment();
              }}
              className="w-full py-3.5 text-xs font-semibold tracking-wide bg-[#49382E] text-white hover:bg-[#242424] transition-colors cursor-pointer"
            >
              Ir a la sección de pago
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
