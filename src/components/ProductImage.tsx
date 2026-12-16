import { useState } from 'react';
import { Watch, Sparkles } from 'lucide-react';
import type { ProductCategory } from '../types';

interface ProductImageProps {
  src?: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

export function ProductImage({ src, alt, category, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F5F2EB] text-[#A58B72] p-6 text-center ${className}`}
        aria-label={alt}
      >
        {category === 'watch' ? (
          <Watch className="w-8 h-8 stroke-[1.25] mb-2 text-[#49382E]/60" />
        ) : (
          <Sparkles className="w-8 h-8 stroke-[1.25] mb-2 text-[#49382E]/60" />
        )}
        <span className="text-xs font-medium text-[#49382E]/70 line-clamp-2 max-w-[180px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
