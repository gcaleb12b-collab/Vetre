import { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { CatalogMeta, Product } from '../types';
import { ProductCard } from './ProductCard';

interface WatchesViewProps {
  meta: CatalogMeta | null;
  initialPreset?: Record<string, string>;
  globalSearch?: string;
  favoriteIds: Set<string>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}

const CABALLERO_STYLES = [
  'Clásico',
  'Elegante',
  'Deportivo',
  'Digital',
  'Cronógrafo',
  'Acero inoxidable',
  'Dorado',
  'Plateado',
  'Bicolor',
  'Moderno',
];

const DAMA_STYLES = [
  'Clásico',
  'Elegante',
  'Minimalista',
  'Deportivo',
  'Dorado',
  'Plateado',
  'Bicolor',
  'Detalles decorativos',
  'Moderno',
];

export function WatchesView({
  meta,
  initialPreset,
  globalSearch = '',
  favoriteIds,
  onSelectProduct,
  onAddToCart,
  onToggleFavorite,
}: WatchesViewProps) {
  const [gender, setGender] = useState(initialPreset?.gender || '');
  const [brand, setBrand] = useState(initialPreset?.brand || '');
  const [style, setStyle] = useState(initialPreset?.style || '');
  const [watchType, setWatchType] = useState('');
  const [material, setMaterial] = useState('');
  const [color, setColor] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [query, setQuery] = useState(globalSearch);
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialPreset?.gender !== undefined) setGender(initialPreset.gender);
    if (initialPreset?.brand !== undefined) setBrand(initialPreset.brand);
    if (initialPreset?.style !== undefined) setStyle(initialPreset.style);
    setPage(1);
  }, [initialPreset]);

  useEffect(() => {
    setQuery(globalSearch);
    setPage(1);
  }, [globalSearch]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      category: 'watch',
      page: String(page),
      limit: '24',
      sort,
    });
    if (gender) params.set('gender', gender);
    if (brand) params.set('brand', brand);
    if (style) params.set('style', style);
    if (watchType) params.set('watchType', watchType);
    if (material) params.set('material', material);
    if (color) params.set('color', color);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (query.trim()) params.set('q', query.trim());

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [gender, brand, style, watchType, material, color, minPrice, maxPrice, query, sort, page]);

  // Confirmed brands + G-Shock collection filter
  const confirmedBrandCards = useMemo(() => {
    if (!meta) return [];
    const list: { name: string; count: number; note?: string }[] = [];
    for (const b of meta.watchBrands) {
      list.push({ name: b.name, count: b.count });
    }
    const gshock = meta.watchCollections.find((c) => c.name === 'G-Shock');
    if (gshock && gshock.count > 0) {
      list.splice(1, 0, { name: 'G-Shock', count: gshock.count, note: 'Colección Casio' });
    }
    return list;
  }, [meta]);

  const activeStyleOptions = useMemo(() => {
    if (gender === 'Dama') return DAMA_STYLES;
    if (gender === 'Caballero') return CABALLERO_STYLES;
    return meta?.watchStyles || CABALLERO_STYLES;
  }, [gender, meta]);

  const clearFilters = () => {
    setGender('');
    setBrand('');
    setStyle('');
    setWatchType('');
    setMaterial('');
    setColor('');
    setMinPrice('');
    setMaxPrice('');
    setQuery('');
    setPage(1);
  };

  const hasFilters = Boolean(
    gender || brand || style || watchType || material || color || minPrice || maxPrice || query
  );

  return (
    <div className="bg-[#F5F2EB] min-h-screen">
      {/* Header Banner */}
      <section className="bg-white border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
          <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
            Catálogo de Relojería
          </p>
          <div className="mt-2 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#49382E]">
                Relojes VELTRÉ
              </h1>
              <p className="mt-3 text-sm sm:text-[15px] text-[#242424]/75 max-w-2xl leading-relaxed">
                Selección verificada para el mercado hondureño. Explora por género, marca
                confirmada o estilo relojero con precios finales en lempiras.
              </p>
            </div>
            <p className="text-xs text-[#A58B72] tabular-nums shrink-0">
              {total} {total === 1 ? 'reloj encontrado' : 'relojes encontrados'}
            </p>
          </div>

          {/* Gender Sections */}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#E7E5E0] pt-6">
            {[
              { value: '', label: 'Todos los relojes' },
              { value: 'Caballero', label: 'Relojes para Caballero' },
              { value: 'Dama', label: 'Relojes para Dama' },
              { value: 'General', label: 'Colección General' },
            ].map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => {
                  setGender(tab.value);
                  setStyle('');
                  setPage(1);
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gender === tab.value
                    ? 'bg-[#49382E] text-white'
                    : 'bg-[#F5F2EB] text-[#49382E] hover:bg-[#E7E5E0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Confirmed Brands Strip */}
          {confirmedBrandCards.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-[#A58B72] mb-2.5">
                Marcas y colecciones confirmadas
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBrand('');
                    setPage(1);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    brand === ''
                      ? 'border-[#49382E] bg-[#49382E] text-white'
                      : 'border-[#E7E5E0] bg-white text-[#49382E] hover:border-[#A58B72]'
                  }`}
                >
                  Todas las marcas
                </button>
                {confirmedBrandCards.map((b) => (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => {
                      setBrand(brand === b.name ? '' : b.name);
                      setPage(1);
                    }}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      brand === b.name
                        ? 'border-[#49382E] bg-[#49382E] text-white'
                        : 'border-[#E7E5E0] bg-white text-[#49382E] hover:border-[#A58B72]'
                    }`}
                  >
                    {b.name} · {b.count}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Style Subcategories */}
          <div className="mt-5">
            <p className="text-xs font-medium text-[#A58B72] mb-2">
              {gender ? `Estilos para ${gender}` : 'Estilos y acabados'}
            </p>
            <div className="flex flex-wrap gap-2">
              {activeStyleOptions.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStyle(style === st ? '' : st);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    style === st
                      ? 'bg-[#C9A96E] text-[#242424] font-semibold'
                      : 'bg-[#F5F2EB] text-[#242424]/80 hover:bg-[#E7E5E0]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Filters Toolbar + Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-[#E7E5E0] p-4 sm:p-5 mb-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#49382E]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filtros avanzados</span>
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A58B72] hover:text-[#49382E] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar modelo o marca..."
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] placeholder:text-[#A58B72] focus:outline-none focus:border-[#49382E]"
            />

            <select
              value={watchType}
              onChange={(e) => {
                setWatchType(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="">Tipo de reloj</option>
              {(meta?.watchTypes || []).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={material}
              onChange={(e) => {
                setMaterial(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="">Material</option>
              {(meta?.watchMaterials || []).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="">Color</option>
              {(meta?.watchColors || []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Min L."
                className="w-full px-2.5 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] tabular-nums focus:outline-none focus:border-[#49382E]"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Max L."
                className="w-full px-2.5 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] tabular-nums focus:outline-none focus:border-[#49382E]"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="featured">Orden: Destacados</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
              <option value="name_asc">Nombre: A - Z</option>
            </select>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E7E5E0] h-[360px] animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#E7E5E0] p-12 text-center">
            <p className="font-serif text-2xl text-[#49382E]">
              No hay relojes que coincidan con esta selección
            </p>
            <p className="mt-2 text-sm text-[#A58B72]">
              Ajusta o limpia los filtros activos para explorar más modelos disponibles.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 px-5 py-2.5 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors cursor-pointer"
            >
              Ver todos los relojes
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {items.map((watch) => (
                <ProductCard
                  key={watch.id}
                  product={watch}
                  isFavorite={favoriteIds.has(watch.id)}
                  onSelect={onSelectProduct}
                  onAddToCart={onAddToCart}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 text-xs font-medium border border-[#E7E5E0] bg-white text-[#49382E] disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <span className="text-xs text-[#49382E] tabular-nums">
                  Página {page} de {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-4 py-2 text-xs font-medium border border-[#E7E5E0] bg-white text-[#49382E] disabled:opacity-40 cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
