import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import type { Product, StoreSettings } from '../types';
import { buildWhatsAppUrl, formatLempiras } from '../utils/format';
import { ProductImage } from './ProductImage';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  productId: string;
  settings: StoreSettings;
  favoriteIds: Set<string>;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onToggleFavorite: (product: Product) => void;
  onNavigateContact: () => void;
}

export function ProductDetailView({
  productId,
  settings,
  favoriteIds,
  onBack,
  onSelectProduct,
  onAddToCart,
  onToggleFavorite,
  onNavigateContact,
}: ProductDetailViewProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQty(1);
    fetch(`/api/products/${encodeURIComponent(productId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('No encontrado'))))
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setRelated(data.related || []);
        setSelectedImage(data.product?.image || data.product?.images?.[0] || '');
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-[480px] bg-white border border-[#E7E5E0] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#49382E]">Producto no disponible</h1>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 px-5 py-2.5 text-xs font-medium bg-[#49382E] text-white cursor-pointer"
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  const gallery = product.images?.length ? product.images : product.image ? [product.image] : [];
  const isFav = favoriteIds.has(product.id);
  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hola VELTRÉ, me interesa consultar por: ${product.brand} — ${product.name} (${formatLempiras(product.price)}).`
  );

  const handleAdd = () => {
    onAddToCart(product, qty);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="bg-[#F5F2EB] min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#49382E] hover:text-[#242424] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al catálogo</span>
        </button>

        {/* Contiguous PDP Module */}
        <div className="bg-white border border-[#E7E5E0] p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Gallery Left */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <div className="aspect-[4/3] bg-white border border-[#E7E5E0] overflow-hidden flex items-center justify-center">
                <ProductImage
                  src={selectedImage || product.image}
                  alt={`${product.brand} ${product.name}`}
                  category={product.category}
                  className="w-full h-full object-contain p-8"
                />
              </div>
              {gallery.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`aspect-square bg-white border p-2 cursor-pointer ${
                        selectedImage === imgUrl
                          ? 'border-[#49382E]'
                          : 'border-[#E7E5E0] hover:border-[#A58B72]'
                      }`}
                    >
                      <ProductImage
                        src={imgUrl}
                        alt={`${product.name} vista ${idx + 1}`}
                        category={product.category}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Purchase & Details Right */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="text-xs tracking-[0.18em] text-[#A58B72] uppercase">
                  {product.brand}
                  {product.collection ? ` · ${product.collection}` : ''}
                </p>
                <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#49382E] leading-tight">
                  {product.name}
                </h1>
                {product.model && (
                  <p className="mt-1.5 text-xs text-[#A58B72]">
                    Modelo / Referencia: <span className="text-[#242424]">{product.model}</span>
                  </p>
                )}
              </div>

              <div className="py-4 border-y border-[#E7E5E0] flex flex-wrap items-baseline justify-between gap-4">
                <span className="text-2xl sm:text-3xl font-semibold text-[#49382E] tabular-nums">
                  {formatLempiras(product.price)}
                </span>
                <span className="text-xs font-medium text-[#49382E]">
                  {product.available && product.stock > 0
                    ? `Disponible · ${product.stock} ${product.stock === 1 ? 'unidad' : 'unidades'}`
                    : 'Agotado temporalmente'}
                </span>
              </div>

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#242424]/85">
                {product.description}
              </p>

              {/* Quantity + Buy CTAs */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center border border-[#E7E5E0] bg-[#F5F2EB]">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-11 flex items-center justify-center text-[#49382E] hover:bg-[#E7E5E0] cursor-pointer"
                      aria-label="Disminuir cantidad"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(product.stock || 10, q + 1))}
                      className="w-10 h-11 flex items-center justify-center text-[#49382E] hover:bg-[#E7E5E0] cursor-pointer"
                      aria-label="Aumentar cantidad"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!product.available || product.stock <= 0}
                    onClick={handleAdd}
                    className="flex-1 min-w-[200px] h-11 inline-flex items-center justify-center gap-2 px-6 text-xs sm:text-sm font-medium bg-[#49382E] text-white hover:bg-[#242424] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Agregado a tu bolsa</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Agregar al carrito</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(product)}
                    aria-label="Guardar en favoritos"
                    className="w-11 h-11 border border-[#E7E5E0] flex items-center justify-center text-[#49382E] hover:border-[#49382E] cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C9A96E] text-[#C9A96E]' : ''}`} />
                  </button>
                </div>

                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-6 text-xs sm:text-sm font-medium border border-[#49382E] text-[#49382E] hover:bg-[#F5F2EB] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Consultar por WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onNavigateContact}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-6 text-xs sm:text-sm font-medium border border-[#E7E5E0] text-[#49382E] hover:border-[#49382E] transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Solicitar asesoría personalizada</span>
                  </button>
                )}
              </div>

              {/* Specifications Table */}
              <div className="pt-6 border-t border-[#E7E5E0]">
                <h2 className="font-serif text-xl font-medium text-[#49382E] mb-3">
                  Especificaciones
                </h2>
                <dl className="divide-y divide-[#F5F2EB] text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#A58B72]">Marca</dt>
                    <dd className="font-medium text-[#242424] text-right">{product.brand}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#A58B72]">Género</dt>
                    <dd className="font-medium text-[#242424] text-right">{product.gender}</dd>
                  </div>

                  {product.category === 'watch' ? (
                    <>
                      {product.model && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Modelo</dt>
                          <dd className="font-medium text-[#242424] text-right">{product.model}</dd>
                        </div>
                      )}
                      {product.watchType && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Tipo de reloj</dt>
                          <dd className="font-medium text-[#242424] text-right">
                            {product.watchType}
                          </dd>
                        </div>
                      )}
                      {product.material && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Material</dt>
                          <dd className="font-medium text-[#242424] text-right">
                            {product.material}
                          </dd>
                        </div>
                      )}
                      {product.color && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Color</dt>
                          <dd className="font-medium text-[#242424] text-right">{product.color}</dd>
                        </div>
                      )}
                      {product.strap && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Tipo de correa</dt>
                          <dd className="font-medium text-[#242424] text-right">{product.strap}</dd>
                        </div>
                      )}
                      {product.features && (
                        <div className="py-2.5 flex flex-col gap-1">
                          <dt className="text-[#A58B72]">Características principales</dt>
                          <dd className="text-[#242424]/85 text-xs leading-relaxed">
                            {product.features}
                          </dd>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {product.ml && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Presentación</dt>
                          <dd className="font-medium text-[#242424] text-right">{product.ml}</dd>
                        </div>
                      )}
                      {product.concentration && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Concentración</dt>
                          <dd className="font-medium text-[#242424] text-right">
                            {product.concentration}
                          </dd>
                        </div>
                      )}
                      {product.segment && (
                        <div className="py-2.5 flex justify-between gap-4">
                          <dt className="text-[#A58B72]">Categoría</dt>
                          <dd className="font-medium text-[#242424] text-right">
                            {product.segment}
                          </dd>
                        </div>
                      )}
                    </>
                  )}
                </dl>
              </div>

              {/* Verified Olfactory Pyramid for Perfumes */}
              {product.category === 'perfume' && product.olfactory && (
                <div className="pt-6 border-t border-[#E7E5E0]">
                  <h2 className="font-serif text-xl font-medium text-[#49382E] mb-3">
                    Pirámide olfativa
                  </h2>
                  <dl className="space-y-2.5 text-xs sm:text-sm bg-[#F5F2EB] p-4 border border-[#E7E5E0]">
                    <div>
                      <dt className="text-[#A58B72] font-medium">Familia olfativa</dt>
                      <dd className="text-[#242424] mt-0.5">{product.olfactory.family}</dd>
                    </div>
                    <div>
                      <dt className="text-[#A58B72] font-medium">Notas de salida</dt>
                      <dd className="text-[#242424] mt-0.5">{product.olfactory.top}</dd>
                    </div>
                    <div>
                      <dt className="text-[#A58B72] font-medium">Notas de corazón</dt>
                      <dd className="text-[#242424] mt-0.5">{product.olfactory.heart}</dd>
                    </div>
                    <div>
                      <dt className="text-[#A58B72] font-medium">Notas de fondo</dt>
                      <dd className="text-[#242424] mt-0.5">{product.olfactory.base}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#49382E] mb-6">
              Productos relacionados
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  isFavorite={favoriteIds.has(item.id)}
                  onSelect={onSelectProduct}
                  onAddToCart={(p) => onAddToCart(p, 1)}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
