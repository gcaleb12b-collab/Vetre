import { ShoppingBag, Trash2, X } from 'lucide-react';
import type { Product } from '../types';
import { formatLempiras } from '../utils/format';
import { ProductImage } from './ProductImage';

interface WishlistDrawerProps {
  open: boolean;
  items: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onRemoveFavorite: (product: Product) => void;
}

export function WishlistDrawer({
  open,
  items,
  onClose,
  onSelectProduct,
  onAddToCart,
  onRemoveFavorite,
}: WishlistDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#242424]/40" onClick={onClose} />
      <aside className="relative w-full max-w-md bg-[#F5F2EB] h-full flex flex-col border-l border-[#E7E5E0] shadow-xl">
        <div className="px-6 py-4 bg-white border-b border-[#E7E5E0] flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium text-[#49382E]">Lista de favoritos</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar favoritos"
            className="p-2 text-[#49382E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] p-8 text-center">
              <p className="font-serif text-2xl text-[#49382E]">Sin favoritos guardados</p>
              <p className="mt-2 text-xs text-[#A58B72]">
                Guarda los relojes o fragancias que llamen tu atención para revisarlos luego.
              </p>
            </div>
          ) : (
            items.map((product) => (
              <div
                key={product.id}
                className="bg-white border border-[#E7E5E0] p-4 flex gap-4 items-center"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectProduct(product);
                    onClose();
                  }}
                  className="w-20 h-20 bg-white border border-[#F5F2EB] shrink-0 overflow-hidden cursor-pointer"
                >
                  <ProductImage
                    src={product.image}
                    alt={product.name}
                    category={product.category}
                    className="w-full h-full object-contain p-1"
                  />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-[#A58B72] truncate">{product.brand}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProduct(product);
                      onClose();
                    }}
                    className="text-left text-sm font-medium text-[#242424] hover:text-[#49382E] line-clamp-2 cursor-pointer"
                  >
                    {product.name}
                  </button>
                  <p className="mt-1 text-sm font-semibold text-[#49382E] tabular-nums">
                    {formatLempiras(product.price)}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#49382E] text-white cursor-pointer"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      <span>Agregar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(product)}
                      className="p-1.5 text-[#A58B72] hover:text-[#49382E] cursor-pointer"
                      aria-label="Quitar de favoritos"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
