import { useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { CatalogMeta, Product } from '../types';
import { ProductCard } from './ProductCard';

interface PerfumesViewProps {
  meta: CatalogMeta | null;
  initialPreset?: Record<string, string>;
  globalSearch?: string;
  favoriteIds: Set<string>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}

export function PerfumesView({
  meta,
  initialPreset,
  globalSearch = '',
  favoriteIds,
  onSelectProduct,
  onAddToCart,
  onToggleFavorite,
}: PerfumesViewProps) {
  const [gender, setGender] = useState(initialPreset?.gender || '');
  const [segment, setSegment] = useState(initialPreset?.segment || '');
  const [style, setStyle] = useState(initialPreset?.style || '');
  const [special, setSpecial] = useState(initialPreset?.special || '');
  const [brand, setBrand] = useState(initialPreset?.brand || '');
  const [concentration, setConcentration] = useState('');
  const [ml, setMl] = useState('');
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
    if (initialPreset?.segment !== undefined) setSegment(initialPreset.segment);
    if (initialPreset?.special !== undefined) setSpecial(initialPreset.special);
    if (initialPreset?.brand !== undefined) setBrand(initialPreset.brand);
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
      category: 'perfume',
      page: String(page),
      limit: '24',
      sort,
    });
    if (gender) params.set('gender', gender);
    if (segment) params.set('segment', segment);
    if (style) params.set('style', style);
    if (special) params.set('special', special);
    if (brand) params.set('brand', brand);
    if (concentration) params.set('concentration', concentration);
    if (ml) params.set('ml', ml);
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
  }, [
    gender,
    segment,
    style,
    special,
    brand,
    concentration,
    ml,
    minPrice,
    maxPrice,
    query,
    sort,
    page,
  ]);

  const clearFilters = () => {
    setGender('');
    setSegment('');
    setStyle('');
    setSpecial('');
    setBrand('');
    setConcentration('');
    setMl('');
    setMinPrice('');
    setMaxPrice('');
    setQuery('');
    setPage(1);
  };

  const hasFilters = Boolean(
    gender || segment || style || special || brand || concentration || ml || minPrice || maxPrice || query
  );

  return (
    <div className="bg-[#F5F2EB] min-h-screen">
      {/* Header Banner */}
      <section className="bg-white border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
          <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
            Catálogo de Perfumería
          </p>
          <div className="mt-2 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#49382E]">
                Perfumes VELTRÉ
              </h1>
              <p className="mt-3 text-sm sm:text-[15px] text-[#242424]/75 max-w-2xl leading-relaxed">
                Fragancias originales de casas diseñadoras, perfumería árabe y alta perfumería
                nicho. Precios finales VELTRÉ en lempiras hondureños.
              </p>
            </div>
            <p className="text-xs text-[#A58B72] tabular-nums shrink-0">
              {total} {total === 1 ? 'fragancia disponible' : 'fragancias disponibles'}
            </p>
          </div>

          {/* Primary Gender Tabs */}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#E7E5E0] pt-6">
            {[
              { value: '', label: 'Toda la perfumería' },
              { value: 'Caballero', label: 'Perfumes para Caballero' },
              { value: 'Dama', label: 'Perfumes para Dama' },
              { value: 'Unisex', label: 'Perfumes Unisex' },
            ].map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => {
                  setGender(tab.value);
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

          {/* Segments & Special Collections */}
          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                { type: 'segment', val: 'Diseñador', label: 'Perfumes de diseñador' },
                { type: 'segment', val: 'Árabe', label: 'Perfumes árabes' },
                { type: 'segment', val: 'Nicho', label: 'Perfumes de nicho' },
                { type: 'style', val: 'Clásico', label: 'Clásicos' },
                { type: 'style', val: 'Moderno', label: 'Modernos' },
                { type: 'style', val: 'Exclusivo', label: 'Exclusivos' },
                { type: 'special', val: 'bestseller', label: 'Más vendidos' },
                { type: 'special', val: 'new', label: 'Novedades' },
                { type: 'special', val: 'set', label: 'Sets de perfumes' },
                { type: 'special', val: 'mini', label: 'Perfumes miniatura' },
                { type: 'special', val: 'offer', label: 'Ofertas' },
              ] as const
            ).map((chip) => {
              const active =
                (chip.type === 'segment' && segment === chip.val) ||
                (chip.type === 'style' && style === chip.val) ||
                (chip.type === 'special' && special === chip.val);
              return (
                <button
                  key={`${chip.type}-${chip.val}`}
                  type="button"
                  onClick={() => {
                    if (chip.type === 'segment') setSegment(active ? '' : chip.val);
                    else if (chip.type === 'style') setStyle(active ? '' : chip.val);
                    else setSpecial(active ? '' : chip.val);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#C9A96E] text-[#242424] font-semibold'
                      : 'bg-[#F5F2EB] text-[#242424]/80 hover:bg-[#E7E5E0]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filters + Catalog Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-[#E7E5E0] p-4 sm:p-5 mb-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#49382E]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filtrar catálogo de fragancias</span>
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
              placeholder="Buscar nombre o marca..."
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] placeholder:text-[#A58B72] focus:outline-none focus:border-[#49382E]"
            />

            <select
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="">Todas las marcas ({meta?.perfumeBrands.length || 0})</option>
              {(meta?.perfumeBrands || []).map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name} ({b.count})
                </option>
              ))}
            </select>

            <select
              value={concentration}
              onChange={(e) => {
                setConcentration(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="">Concentración</option>
              {(meta?.perfumeConcentrations || []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={ml}
              onChange={(e) => {
                setMl(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-[#F5F2EB] border border-[#E7E5E0] text-[#242424] focus:outline-none focus:border-[#49382E]"
            >
              <option value="">Presentación (ml)</option>
              {(meta?.perfumePresentations || []).map((m) => (
                <option key={m} value={m}>
                  {m}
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
              No encontramos fragancias con esos criterios
            </p>
            <p className="mt-2 text-sm text-[#A58B72]">
              Prueba limpiando algunos filtros para ver todo nuestro inventario disponible.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 px-5 py-2.5 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors cursor-pointer"
            >
              Ver todos los perfumes
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {items.map((perfume) => (
                <ProductCard
                  key={perfume.id}
                  product={perfume}
                  isFavorite={favoriteIds.has(perfume.id)}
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
