import { useState } from 'react';
import { Laptop, Monitor, Package } from 'lucide-react';
import type { ProductCategory } from '../types';

interface ProductImageProps {
  src: string;
  alt: string;
  category?: ProductCategory;
  className?: string;
}

export function ProductImage({
  src,
  alt,
  category = 'Laptops',
  className = 'w-full h-full object-cover',
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    const Icon =
      category === 'Desktops' ? Monitor : category === 'Accessories' ? Package : Laptop;
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500 p-4 text-center"
      >
        <Icon className="w-10 h-10 text-slate-400" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[200px]">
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
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
