import { useEffect, useState } from 'react';
import type { Product } from '../types';
import { ProductCard } from './ProductCard';

interface SearchResultsViewProps {
  query: string;
  favoriteIds: Set<string>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
  onClearSearch: () => void;
}

export function SearchResultsView({
  query,
  favoriteIds,
  onSelectProduct,
  onAddToCart,
  onToggleFavorite,
  onClearSearch,
}: SearchResultsViewProps) {
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products?q=${encodeURIComponent(query)}&limit=36`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="bg-[#F5F2EB] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[#E7E5E0]">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
              Resultados de búsqueda
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#49382E]">
              “{query}”
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-[#A58B72] tabular-nums">{total} coincidencias</span>
            <button
              type="button"
              onClick={onClearSearch}
              className="text-xs font-medium text-[#49382E] border-b border-[#C9A96E] cursor-pointer"
            >
              Volver al inicio
            </button>
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white border border-[#E7E5E0] h-[360px] animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-[#E7E5E0] p-12 text-center">
              <p className="font-serif text-2xl text-[#49382E]">
                No se encontraron productos para “{query}”
              </p>
              <p className="mt-2 text-xs text-[#A58B72]">
                Intenta buscar por marca (Casio, Citizen, Chanel, Lattafa) o categoría.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorite={favoriteIds.has(product.id)}
                  onSelect={onSelectProduct}
                  onAddToCart={onAddToCart}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
