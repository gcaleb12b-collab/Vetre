import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CatalogMeta, Product } from '../types';
import type { NavSection } from './Header';
import { ProductCard } from './ProductCard';

interface HomeViewProps {
  meta: CatalogMeta | null;
  favoriteIds: Set<string>;
  onNavigate: (section: NavSection, preset?: Record<string, string>) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}

type ShowcaseTab = 'featured' | 'new' | 'bestseller';

export function HomeView({
  meta,
  favoriteIds,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onToggleFavorite,
}: HomeViewProps) {
  const [tab, setTab] = useState<ShowcaseTab>('featured');
  const [showcaseItems, setShowcaseItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetch(`/api/products?category=watch&special=${tab}&limit=3`).then((r) => r.json()),
      fetch(`/api/products?category=perfume&special=${tab}&limit=3`).then((r) => r.json()),
    ])
      .then(([wData, pData]) => {
        if (!active) return;
        const watches: Product[] = wData.items || [];
        const perfumes: Product[] = pData.items || [];
        const mixed: Product[] = [];
        for (let i = 0; i < 3; i++) {
          if (watches[i]) mixed.push(watches[i]);
          if (perfumes[i]) mixed.push(perfumes[i]);
        }
        setShowcaseItems(mixed);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab]);

  return (
    <div>
      {/* 1. Editorial Hero */}
      <section className="border-b border-[#E7E5E0] bg-[#F5F2EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center py-2">
              <p className="text-xs font-medium tracking-[0.22em] text-[#A58B72] uppercase">
                Boutique Digital · Honduras
              </p>
              <h1 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-[54px] font-medium leading-[1.06] tracking-tight text-[#49382E]">
                TIEMPO. AROMA. ELEGANCIA.
              </h1>
              <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[#242424]/80 max-w-md">
                Relojería auténtica y perfumería selecta reunidas en una boutique concebida para
                quienes valoran la sobriedad, el detalle y el lujo accesible.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('colecciones')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explorar colecciones</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('relojes')}
                  className="px-4 py-3 text-sm font-medium text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver relojes
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('perfumes')}
                  className="px-4 py-3 text-sm font-medium text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver perfumes
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] sm:min-h-[400px] lg:min-h-[460px] bg-[#E7E5E0] overflow-hidden border border-[#E7E5E0]">
                <img
                  src="/src/assets/images/hero_veltre_boutique_1797446496523.jpg"
                  alt="VELTRÉ — Colección editorial de relojería y perfumería"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Accesos directos a las colecciones */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
                Universo VELTRÉ
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#49382E]">
                Colecciones principales
              </h2>
            </div>
            <div className="flex flex-wrap gap-6 text-sm font-medium text-[#49382E]">
              <button
                type="button"
                onClick={() => onNavigate('novedades')}
                className="hover:text-[#242424] border-b border-transparent hover:border-[#C9A96E] pb-0.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                Novedades
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mas-vendidos')}
                className="hover:text-[#242424] border-b border-transparent hover:border-[#C9A96E] pb-0.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                Más vendidos
              </button>
              <button
                type="button"
                onClick={() => onNavigate('perfumes', { segment: 'Nicho' })}
                className="hover:text-[#242424] border-b border-transparent hover:border-[#C9A96E] pb-0.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                Alta perfumería nicho
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Relojes card */}
            <div className="group bg-[#F5F2EB] border border-[#E7E5E0] flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate('relojes')}
                className="aspect-[4/3] w-full overflow-hidden bg-[#E7E5E0] cursor-pointer"
              >
                <img
                  src="/src/assets/images/editorial_relojes_1797446495513.jpg"
                  alt="Colección de relojería VELTRÉ"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </button>
              <div className="p-7 flex flex-col justify-between flex-1">
                <div>
                  <p className="text-xs text-[#A58B72] tabular-nums">
                    {meta
                      ? `${meta.totalWatches} modelos disponibles · ${meta.watchBrands.map((b) => b.name).join(', ')}`
                      : 'Relojería curada'}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#49382E]">
                    Relojes de precisión
                  </h3>
                  <p className="mt-2 text-sm text-[#242424]/75 leading-relaxed">
                    Piezas clásicas, automáticas, Eco-Drive, cronógrafos y deportivas seleccionadas
                    para caballero y dama.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#E7E5E0] flex flex-wrap items-center gap-5 text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => onNavigate('relojes', { gender: 'Caballero' })}
                    className="text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] pb-0.5 cursor-pointer"
                  >
                    Para Caballero
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('relojes', { gender: 'Dama' })}
                    className="text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] pb-0.5 cursor-pointer"
                  >
                    Para Dama
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('relojes')}
                    className="ml-auto inline-flex items-center gap-1.5 text-[#49382E] hover:text-[#242424] cursor-pointer"
                  >
                    <span>Explorar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Perfumes card */}
            <div className="group bg-[#F5F2EB] border border-[#E7E5E0] flex flex-col">
              <button
                type="button"
                onClick={() => onNavigate('perfumes')}
                className="aspect-[4/3] w-full overflow-hidden bg-[#E7E5E0] cursor-pointer"
              >
                <img
                  src="/src/assets/images/editorial_perfumes_1797446495057.jpg"
                  alt="Colección de perfumería VELTRÉ"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </button>
              <div className="p-7 flex flex-col justify-between flex-1">
                <div>
                  <p className="text-xs text-[#A58B72] tabular-nums">
                    {meta ? `${meta.totalPerfumes} fragancias originales` : 'Perfumería original'} ·
                    Diseñador, Árabes y Nicho
                  </p>
                  <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#49382E]">
                    Perfumería selecta
                  </h3>
                  <p className="mt-2 text-sm text-[#242424]/75 leading-relaxed">
                    Casas de diseñador, perfumería árabe contemporánea y casas nicho para dama,
                    caballero y unisex.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#E7E5E0] flex flex-wrap items-center gap-5 text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => onNavigate('perfumes', { gender: 'Caballero' })}
                    className="text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] pb-0.5 cursor-pointer"
                  >
                    Caballero
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('perfumes', { gender: 'Dama' })}
                    className="text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] pb-0.5 cursor-pointer"
                  >
                    Dama
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('perfumes', { gender: 'Unisex' })}
                    className="text-[#49382E] hover:text-[#242424] border-b border-[#C9A96E] pb-0.5 cursor-pointer"
                  >
                    Unisex
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('perfumes')}
                    className="ml-auto inline-flex items-center gap-1.5 text-[#49382E] hover:text-[#242424] cursor-pointer"
                  >
                    <span>Explorar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Productos destacados, Novedades y Más vendidos */}
      <section className="py-16 lg:py-20 bg-[#F5F2EB] border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
                Selección de boutique
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#49382E]">
                Curaduría de temporada
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#E7E5E0] self-start md:self-auto">
              {(
                [
                  { id: 'featured', label: 'Destacados' },
                  { id: 'new', label: 'Novedades' },
                  { id: 'bestseller', label: 'Más vendidos' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === item.id
                      ? 'bg-white text-[#49382E] shadow-xs'
                      : 'text-[#49382E]/75 hover:text-[#242424]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#E7E5E0] h-[360px] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {showcaseItems.map((product) => (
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

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                onNavigate(tab === 'new' ? 'novedades' : tab === 'bestseller' ? 'mas-vendidos' : 'colecciones')
              }
              className="px-6 py-3 text-sm font-medium border border-[#49382E] text-[#49382E] hover:bg-[#49382E] hover:text-white transition-colors cursor-pointer"
            >
              Ver toda la selección
            </button>
          </div>
        </div>
      </section>

      {/* 4. Identidad y filosofía de VELTRÉ */}
      <section className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="aspect-[16/10] bg-[#E7E5E0] overflow-hidden border border-[#E7E5E0]">
                <img
                  src="/src/assets/images/editorial_atelier_1797446495302.jpg"
                  alt="Filosofía de boutique VELTRÉ"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6">
              <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
                Identidad VELTRÉ
              </p>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-[#49382E]">
                El arte cotidiano de elegir con intención
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-[#242424]/80">
                VELTRÉ nace en Honduras con una convicción clara: la elegancia genuina se construye
                a través de piezas auténticas, bien seleccionadas y presentadas sin excesos. Cada
                reloj y cada fragancia de nuestra vitrina responde a criterios reales de calidad,
                diseño duradero y lujo accesible.
              </p>
              <p className="mt-4 text-[15px] leading-relaxed text-[#242424]/80">
                Nuestra propuesta evoluciona más allá de la relojería y la perfumería, sentando las
                bases para incorporar accesorios y objetos de estilo de vida bajo una misma firma
                atemporal.
              </p>
              <p className="mt-4 text-xs tracking-[0.14em] uppercase text-[#49382E] font-medium">
                Fundador: Caleb Ortiz
              </p>
              <div className="mt-8 flex flex-wrap gap-6">
                <button
                  type="button"
                  onClick={() => onNavigate('nosotros')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#49382E] border-b border-[#C9A96E] pb-1 hover:text-[#242424] cursor-pointer"
                >
                  <span>Conocer nuestra filosofía</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contacto')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#A58B72] hover:text-[#49382E] cursor-pointer"
                >
                  <span>Atención personalizada</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
