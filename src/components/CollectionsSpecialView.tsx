import { useEffect, useState } from 'react';
import { ArrowRight, Mail, MapPin, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import type { CatalogMeta, Product, StoreSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/format';
import type { NavSection } from './Header';
import { ProductCard } from './ProductCard';

interface SpecialCollectionProps {
  mode: 'colecciones' | 'novedades' | 'mas-vendidos' | 'nosotros' | 'contacto';
  meta: CatalogMeta | null;
  settings: StoreSettings;
  favoriteIds: Set<string>;
  onNavigate: (section: NavSection, preset?: Record<string, string>) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}

export function CollectionsSpecialView({
  mode,
  meta,
  settings,
  favoriteIds,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onToggleFavorite,
}: SpecialCollectionProps) {
  const [items, setItems] = useState<Product[]>([]);
  const [catFilter, setCatFilter] = useState<'all' | 'watch' | 'perfume'>('all');
  const [loading, setLoading] = useState(false);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    if (mode !== 'novedades' && mode !== 'mas-vendidos') return;
    let active = true;
    setLoading(true);
    const special = mode === 'novedades' ? 'new' : 'bestseller';
    const params = new URLSearchParams({ special, limit: '24' });
    if (catFilter !== 'all') params.set('category', catFilter);
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) setItems(data.items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, catFilter]);

  if (mode === 'colecciones') {
    return (
      <div className="bg-[#F5F2EB] min-h-screen py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
            Curaduría VELTRÉ
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#49382E]">
            Colecciones de la boutique
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#242424]/75 max-w-2xl">
            Explora nuestras colecciones por universo, género, casa fabricante y ocasión.
          </p>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Relojes para Caballero',
                subtitle: 'Clásicos, automáticos, cronógrafos, acero y G-Shock',
                action: () => onNavigate('relojes', { gender: 'Caballero' }),
              },
              {
                title: 'Relojes para Dama',
                subtitle: 'Diseños minimalistas, dorados, bicolor y elegantes',
                action: () => onNavigate('relojes', { gender: 'Dama' }),
              },
              {
                title: 'Alta Perfumería Nicho',
                subtitle: 'Creed, Byredo, Initio, Parfums de Marly, Kilian y más',
                action: () => onNavigate('perfumes', { segment: 'Nicho' }),
              },
              {
                title: 'Perfumería Árabe Selecta',
                subtitle: 'Lattafa, Armaf, Afnan, Al Haramain, Bharara y Rasasi',
                action: () => onNavigate('perfumes', { segment: 'Árabe' }),
              },
              {
                title: 'Casas de Diseñador',
                subtitle: 'Chanel, Christian Dior, Carolina Herrera, Versace, YSL',
                action: () => onNavigate('perfumes', { segment: 'Diseñador' }),
              },
              {
                title: 'Sets de Regalo y Miniaturas',
                subtitle: 'Estuches de presentación y formatos de viaje',
                action: () => onNavigate('perfumes', { special: 'set' }),
              },
            ].map((col) => (
              <button
                key={col.title}
                type="button"
                onClick={col.action}
                className="text-left bg-white border border-[#E7E5E0] p-7 hover:border-[#C9A96E] transition-colors flex flex-col justify-between gap-6 cursor-pointer"
              >
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#49382E]">{col.title}</h2>
                  <p className="mt-2 text-sm text-[#242424]/75 leading-relaxed">{col.subtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#49382E]">
                  <span>Explorar colección</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>

          {/* Confirmed Watch Brands Showcase */}
          {meta && meta.watchBrands.length > 0 && (
            <div className="mt-14 bg-white border border-[#E7E5E0] p-8">
              <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
                Relojería por firma
              </p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#49382E]">
                Marcas confirmadas en inventario
              </h2>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {meta.watchBrands.map((b) => (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => onNavigate('relojes', { brand: b.name })}
                    className="p-4 bg-[#F5F2EB] border border-[#E7E5E0] hover:border-[#49382E] text-left transition-colors cursor-pointer"
                  >
                    <p className="font-serif text-xl font-medium text-[#49382E]">{b.name}</p>
                    <p className="mt-1 text-xs text-[#A58B72] tabular-nums">{b.count} modelos</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'novedades' || mode === 'mas-vendidos') {
    const isNew = mode === 'novedades';
    return (
      <div className="bg-[#F5F2EB] min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E7E5E0]">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
                {isNew ? 'Recién llegados' : 'Preferidos de la boutique'}
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#49382E]">
                {isNew ? 'Novedades VELTRÉ' : 'Más vendidos'}
              </h1>
            </div>
            <div className="inline-flex gap-1 p-1 bg-[#E7E5E0]">
              {(
                [
                  { id: 'all', label: 'Todo' },
                  { id: 'watch', label: 'Relojes' },
                  { id: 'perfume', label: 'Perfumes' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCatFilter(t.id)}
                  className={`px-4 py-1.5 text-xs font-medium cursor-pointer ${
                    catFilter === t.id ? 'bg-white text-[#49382E]' : 'text-[#49382E]/75'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white border border-[#E7E5E0] h-[360px] animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {items.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    isFavorite={favoriteIds.has(prod.id)}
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

  if (mode === 'nosotros') {
    return (
      <div className="bg-[#F5F2EB] min-h-screen py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
            Sobre Nosotros
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-[#49382E]">
            VELTRÉ — TIEMPO. AROMA. ELEGANCIA.
          </h1>

          <div className="mt-8 aspect-[16/9] bg-[#E7E5E0] border border-[#E7E5E0] overflow-hidden">
            <img
              src="/src/assets/images/editorial_atelier_1797446495302.jpg"
              alt="Boutique VELTRÉ"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="mt-10 bg-white border border-[#E7E5E0] p-8 sm:p-10 space-y-6 text-[15px] leading-relaxed text-[#242424]/85">
            <div className="pb-4 border-b border-[#E7E5E0] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs tracking-[0.18em] uppercase text-[#A58B72]">
                Dirección y Visión
              </span>
              <span className="text-sm font-semibold text-[#49382E]">
                Fundador: Caleb Ortiz
              </span>
            </div>
            <p>
              <strong>VELTRÉ</strong> es una boutique digital fundada por{' '}
              <strong>Caleb Ortiz</strong> en Honduras, dedicada a la curaduría de relojería
              auténtica y perfumería selecta. Nuestro propósito es ofrecer una experiencia de compra
              serena, transparente y refinada, equivalente a visitar una boutique física de primer
              nivel.
            </p>
            <p>
              Creemos en el lujo accesible: piezas originales con respaldo real, presentadas con
              precios claros en lempiras hondureños y asesoría cercana antes y después de tu compra.
            </p>
            <p>
              Nuestra arquitectura de marca está diseñada para crecer de manera orgánica hacia
              nuevos accesorios y artículos de estilo de vida cuidadosamente seleccionados.
            </p>

            <div className="pt-6 border-t border-[#E7E5E0] grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <ShieldCheck className="w-5 h-5 text-[#C9A96E] mb-2" />
                <h3 className="font-serif text-xl text-[#49382E]">Autenticidad</h3>
                <p className="mt-1 text-xs text-[#242424]/75">
                  Cada reloj y fragancia cuenta con verificación de origen y control de inventario.
                </p>
              </div>
              <div>
                <Truck className="w-5 h-5 text-[#C9A96E] mb-2" />
                <h3 className="font-serif text-xl text-[#49382E]">Cobertura en Honduras</h3>
                <p className="mt-1 text-xs text-[#242424]/75">{settings.shippingCoverage}</p>
              </div>
              <div>
                <MessageCircle className="w-5 h-5 text-[#C9A96E] mb-2" />
                <h3 className="font-serif text-xl text-[#49382E]">Asesoría boutique</h3>
                <p className="mt-1 text-xs text-[#242424]/75">
                  Acompañamiento personalizado para elegir un reloj o fragancia acorde a tu estilo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Contacto
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hola VELTRÉ, mi nombre es ${contactName || 'cliente'}. ${contactMessage || 'Quisiera asesoría sobre sus productos.'}`
  );

  return (
    <div className="bg-[#F5F2EB] min-h-screen py-12 lg:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-xs tracking-[0.2em] text-[#A58B72] uppercase">
          Atención al Cliente
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-[#49382E]">
          Contacto y asesoría
        </h1>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white border border-[#E7E5E0] p-7 space-y-6">
            <div>
              <h2 className="font-serif text-2xl text-[#49382E]">Información comercial</h2>
              <p className="mt-1 text-xs text-[#A58B72]">{settings.businessHours}</p>
            </div>

            <div className="space-y-4 text-sm text-[#242424]/85">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C9A96E] mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-[#49382E]">Cobertura</p>
                  <p className="text-xs text-[#242424]/75 mt-0.5">{settings.contactAddress}</p>
                </div>
              </div>

              {settings.whatsappNumber && (
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-[#C9A96E] mt-1 shrink-0" />
                  <div>
                    <p className="font-medium text-[#49382E]">WhatsApp oficial</p>
                    <p className="text-xs text-[#242424]/75 mt-0.5 tabular-nums">
                      {settings.whatsappNumber}
                    </p>
                  </div>
                </div>
              )}

              {settings.contactEmail && (
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#C9A96E] mt-1 shrink-0" />
                  <div>
                    <p className="font-medium text-[#49382E]">Correo electrónico</p>
                    <p className="text-xs text-[#242424]/75 mt-0.5">{settings.contactEmail}</p>
                  </div>
                </div>
              )}

              {!settings.whatsappNumber && !settings.contactEmail && (
                <p className="text-xs text-[#A58B72] bg-[#F5F2EB] p-3 border border-[#E7E5E0]">
                  Los datos directos de WhatsApp y correo son editables desde el Panel de
                  Administración de VELTRÉ.
                </p>
              )}
            </div>

            <div className="pt-5 border-t border-[#E7E5E0] space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#49382E]">Política de envíos</p>
                <p className="text-xs text-[#242424]/75 mt-1 leading-relaxed">
                  {settings.shippingPolicy}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#49382E]">Política de devoluciones</p>
                <p className="text-xs text-[#242424]/75 mt-1 leading-relaxed">
                  {settings.returnPolicy}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E7E5E0] p-7">
            <h2 className="font-serif text-2xl text-[#49382E]">Escríbenos</h2>
            <p className="mt-1 text-xs text-[#A58B72]">
              Consulta disponibilidad, asesoría olfativa o coordinación de entrega en Honduras.
            </p>

            {contactSent ? (
              <div className="mt-6 p-6 bg-[#F5F2EB] border border-[#E7E5E0]">
                <p className="font-serif text-xl text-[#49382E]">Consulta preparada</p>
                <p className="mt-2 text-sm text-[#242424]/80">
                  {waUrl
                    ? 'Tu mensaje está listo para enviarse directamente por WhatsApp.'
                    : 'Hemos registrado tu consulta. Puedes realizar tu pedido directamente desde la bolsa de compras.'}
                </p>
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#49382E] text-white"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Abrir WhatsApp</span>
                  </a>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="mt-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#49382E] mb-1">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#49382E] mb-1">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#49382E] mb-1">
                    Mensaje o producto de interés
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#F5F2EB] border border-[#E7E5E0] focus:outline-none focus:border-[#49382E]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 text-xs font-medium bg-[#49382E] text-white hover:bg-[#242424] transition-colors cursor-pointer"
                >
                  Enviar consulta
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
