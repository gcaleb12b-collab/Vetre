import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';

export type NavSection =
  | 'inicio'
  | 'relojes'
  | 'perfumes'
  | 'colecciones'
  | 'novedades'
  | 'mas-vendidos'
  | 'nosotros'
  | 'contacto'
  | 'pago'
  | 'admin';

interface HeaderProps {
  activeSection: NavSection;
  cartCount: number;
  wishlistCount: number;
  searchQuery: string;
  onNavigate: (section: NavSection) => void;
  onSearchSubmit: (query: string) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
}

const PRIMARY_NAV: { id: NavSection; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'relojes', label: 'Relojes' },
  { id: 'perfumes', label: 'Perfumes' },
  { id: 'colecciones', label: 'Colecciones' },
  { id: 'nosotros', label: 'Sobre nosotros' },
];

const ALL_MOBILE_NAV: { id: NavSection; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'relojes', label: 'Relojes' },
  { id: 'perfumes', label: 'Perfumes' },
  { id: 'colecciones', label: 'Colecciones' },
  { id: 'novedades', label: 'Novedades' },
  { id: 'mas-vendidos', label: 'Más vendidos' },
  { id: 'nosotros', label: 'Sobre nosotros' },
  { id: 'contacto', label: 'Contacto' },
];

export function Header({
  activeSection,
  cartCount,
  wishlistCount,
  searchQuery,
  onNavigate,
  onSearchSubmit,
  onOpenCart,
  onOpenWishlist,
}: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState(searchQuery);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(draftQuery.trim());
    setSearchOpen(false);
  };

  const mobileDrawer =
    mobileMenuOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
          >
            <div
              className="fixed inset-0 bg-[#242424]/45"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-[#F5F2EB] h-[100dvh] p-6 flex flex-col justify-between border-r border-[#E7E5E0] shadow-xl overflow-y-auto overscroll-contain">
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#E7E5E0]">
                  <span className="font-serif text-2xl font-semibold tracking-[0.16em] text-[#49382E]">
                    VELTRÉ
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-9 h-9 flex items-center justify-center text-[#49382E] hover:text-[#242424] cursor-pointer touch-manipulation"
                    aria-label="Cerrar menú"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="mt-6 flex flex-col gap-1">
                  {ALL_MOBILE_NAV.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`text-left px-3 py-3 text-sm font-medium transition-colors cursor-pointer touch-manipulation ${
                        activeSection === item.id
                          ? 'bg-white text-[#49382E] font-semibold border-l-2 border-[#C9A96E]'
                          : 'text-[#242424] hover:bg-white/60'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>
              <p className="pt-6 border-t border-[#E7E5E0] text-xs tracking-[0.15em] text-[#A58B72]">
                TIEMPO. AROMA. ELEGANCIA.
              </p>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F5F2EB]/95 backdrop-blur-sm border-b border-[#E7E5E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8">
          {/* Zone 1: Mobile menu trigger & brand wordmark */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Abrir menú de navegación"
              className="lg:hidden w-10 h-10 -ml-2 flex items-center justify-center text-[#49382E] hover:text-[#242424] cursor-pointer touch-manipulation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="#inicio"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('inicio');
              }}
              className="font-serif text-xl sm:text-[28px] font-semibold tracking-[0.16em] text-[#49382E] whitespace-nowrap shrink-0"
            >
              VELTRÉ
            </a>
          </div>

          {/* Zone 2: Clean single-line desktop navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#49382E]/80">
            {PRIMARY_NAV.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.id);
                  }}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#242424] ${
                    isActive ? 'text-[#242424] font-semibold' : ''
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#C9A96E]" />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Primary action & functional storefront controls */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Buscar productos"
              className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-[#49382E] hover:text-[#242424] transition-colors cursor-pointer touch-manipulation"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label="Lista de favoritos"
              className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-[#49382E] hover:text-[#242424] transition-colors cursor-pointer touch-manipulation"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-0.5 sm:top-1.5 sm:right-1 text-[10px] font-semibold text-[#49382E] tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">Bolsa ({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Section Links */}
        <nav
          aria-label="Secciones rápidas"
          className="lg:hidden border-t border-[#E7E5E0]/80 bg-[#F5F2EB] overflow-x-auto"
        >
          <div className="px-4 flex items-center gap-5 h-10 text-xs font-medium text-[#49382E]/85 whitespace-nowrap">
            {ALL_MOBILE_NAV.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 shrink-0 cursor-pointer touch-manipulation transition-colors ${
                    isActive ? 'text-[#242424] font-semibold' : 'hover:text-[#242424]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C9A96E]" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E7E5E0] bg-white">
            <form
              onSubmit={handleSubmit}
              className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#A58B72] shrink-0" />
              <input
                type="search"
                autoFocus
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Buscar relojes, perfumes, marcas o referencias (ej. Casio, Citizen, Chanel, Lattafa)..."
                className="flex-1 bg-transparent text-sm text-[#242424] placeholder:text-[#A58B72] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buscar
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Cerrar buscador"
                className="p-2 text-[#A58B72] hover:text-[#242424] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>
      {mobileDrawer}
    </>
  );
}
