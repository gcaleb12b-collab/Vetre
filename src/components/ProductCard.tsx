import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatLempiras } from '../utils/format';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}

export function ProductCard({
  product,
  isFavorite,
  onSelect,
  onAddToCart,
  onToggleFavorite,
}: ProductCardProps) {
  const subtitle =
    product.category === 'perfume'
      ? [product.brand, product.ml, product.gender].filter(Boolean).join(' · ')
      : [product.brand, product.watchType, product.gender].filter(Boolean).join(' · ');

  return (
    <article className="group bg-white border border-[#E7E5E0] flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#A58B72]/60">
      <div className="relative aspect-[4/3] w-full bg-white overflow-hidden border-b border-[#E7E5E0]/70">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49382E]"
          aria-label={`Ver detalles de ${product.name}`}
        >
          <ProductImage
            src={product.image}
            alt={`${product.brand} ${product.name}`}
            category={product.category}
            className="w-full h-full object-contain p-5 transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product);
          }}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-[#F5F2EB]/90 text-[#49382E] hover:bg-[#49382E] hover:text-white transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#C9A96E] text-[#C9A96E]' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <p className="text-xs tracking-wide text-[#A58B72] truncate">{subtitle}</p>
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="mt-1.5 text-left w-full cursor-pointer"
          >
            <h3 className="font-sans text-[15px] font-semibold leading-snug text-[#242424] group-hover:text-[#49382E] line-clamp-2">
              {product.name}
            </h3>
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F5F2EB]">
          <span className="text-[15px] font-semibold text-[#49382E] tabular-nums whitespace-nowrap">
            {formatLempiras(product.price)}
          </span>
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Agregar</span>
          </button>
        </div>
      </div>
    </article>
  );
}
