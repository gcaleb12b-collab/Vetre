import type { StoreSettings } from '../types';
import type { NavSection } from './Header';

interface FooterProps {
  settings: StoreSettings;
  onNavigate: (section: NavSection) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#E7E5E0] border-t border-[#A58B72]/25 text-[#242424]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-3">
            <p className="font-serif text-3xl font-semibold tracking-[0.16em] text-[#49382E]">
              VELTRÉ
            </p>
            <p className="text-xs tracking-[0.22em] text-[#49382E]/80 font-medium">
              TIEMPO. AROMA. ELEGANCIA.
            </p>
            <p className="text-xs text-[#242424]/75 leading-relaxed max-w-sm pt-2">
              Boutique digital de relojería y perfumería original en Honduras. Calidad curada,
              transparencia y lujo accesible.
            </p>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-semibold tracking-wide text-[#49382E] uppercase mb-3">
              Boutique
            </p>
            <ul className="space-y-2 text-xs text-[#242424]/80">
              {(
                [
                  { id: 'inicio', label: 'Inicio' },
                  { id: 'relojes', label: 'Relojes' },
                  { id: 'perfumes', label: 'Perfumes' },
                  { id: 'colecciones', label: 'Colecciones' },
                ] as const
              ).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="hover:text-[#49382E] cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-wide text-[#49382E] uppercase mb-3">
              Selecciones y marca
            </p>
            <ul className="space-y-2 text-xs text-[#242424]/80">
              {(
                [
                  { id: 'novedades', label: 'Novedades' },
                  { id: 'mas-vendidos', label: 'Más vendidos' },
                  { id: 'nosotros', label: 'Sobre nosotros' },
                  { id: 'contacto', label: 'Contacto' },
                ] as const
              ).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="hover:text-[#49382E] cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs text-[#242424]/80">
            <p className="text-xs font-semibold tracking-wide text-[#49382E] uppercase mb-3">
              Honduras
            </p>
            <p>{settings.shippingCoverage}</p>
            <p className="pt-1 text-[#49382E]/80">{settings.businessHours}</p>
            {settings.whatsappNumber && (
              <p className="tabular-nums font-medium text-[#49382E]">
                WhatsApp: {settings.whatsappNumber}
              </p>
            )}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#A58B72]/25 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#49382E]/75">
          <p>© {new Date().getFullYear()} VELTRÉ Honduras. Todos los derechos reservados.</p>
          <p>Moneda oficial: Lempiras hondureños (L.)</p>
        </div>
      </div>
    </footer>
  );
}
