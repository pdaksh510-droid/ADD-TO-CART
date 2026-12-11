import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductMediaProps {
  src?: string;
  alt: string;
  preset?: string;
  category?: string;
  className?: string;
  aspectClass?: string;
}

function ArchitecturalStudioGraphic({ preset, category }: { preset?: string; category?: string }) {
  const key = (preset || category || '').toLowerCase();

  if (key.includes('keyboard')) {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="kbBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EEF2F7" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#kbBg)" />
        <rect x="44" y="88" width="312" height="128" rx="14" fill="#0F1E3C" />
        <rect x="52" y="96" width="296" height="112" rx="9" fill="#172B52" />
        {[0, 1, 2, 3].map((row) =>
          Array.from({ length: 12 }).map((_, col) => {
            const isAccent = (row === 0 && col === 0) || (row === 2 && col === 11);
            return (
              <rect
                key={`${row}-${col}`}
                x={62 + col * 23}
                y={106 + row * 24}
                width={19}
                height={19}
                rx="3"
                fill={isAccent ? '#EA580C' : row === 3 && col >= 3 && col <= 7 ? '#CBD5E1' : '#F8FAFC'}
              />
            );
          })
        )}
      </svg>
    );
  }

  if (key.includes('grocery') || key.includes('coffee')) {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
        <rect width="400" height="300" fill="#F1F5F9" />
        <ellipse cx="200" cy="242" rx="108" ry="14" fill="#CBD5E1" opacity="0.65" />
        <rect x="128" y="64" width="144" height="176" rx="12" fill="#0F1E3C" />
        <rect x="144" y="96" width="112" height="86" rx="6" fill="#FFFFFF" />
        <rect x="160" y="114" width="80" height="8" rx="4" fill="#0F1E3C" />
        <rect x="172" y="132" width="56" height="5" rx="2.5" fill="#94A3B8" />
        <circle cx="200" cy="158" r="10" fill="#EA580C" />
        <rect x="150" y="54" width="100" height="16" rx="4" fill="#1E3A5F" />
      </svg>
    );
  }

  if (key.includes('sport')) {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
        <rect width="400" height="300" fill="#F1F5F9" />
        <ellipse cx="195" cy="238" rx="125" ry="15" fill="#CBD5E1" opacity="0.6" />
        <rect x="74" y="118" width="186" height="110" rx="26" fill="#0F1E3C" />
        <path d="M126 118 C126 78, 208 78, 208 118" fill="none" stroke="#1E3A5F" strokeWidth="10" strokeLinecap="round" />
        <rect x="108" y="162" width="118" height="8" rx="4" fill="#EA580C" />
        <rect x="278" y="92" width="48" height="136" rx="16" fill="#334155" />
        <rect x="288" y="76" width="28" height="20" rx="5" fill="#0F1E3C" />
        <rect x="278" y="140" width="48" height="10" fill="#EA580C" />
      </svg>
    );
  }

  if (key.includes('book')) {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
        <rect width="400" height="300" fill="#F1F5F9" />
        <ellipse cx="200" cy="248" rx="96" ry="12" fill="#CBD5E1" opacity="0.65" />
        <rect x="122" y="48" width="156" height="196" rx="6" fill="#0F1E3C" />
        <rect x="122" y="48" width="18" height="196" rx="3" fill="#081020" />
        <rect x="156" y="78" width="96" height="10" rx="3" fill="#FFFFFF" />
        <rect x="156" y="98" width="68" height="6" rx="3" fill="#94A3B8" />
        <circle cx="204" cy="172" r="34" fill="none" stroke="#EA580C" strokeWidth="4" />
        <rect x="186" y="154" width="36" height="36" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
      </svg>
    );
  }

  if (key.includes('toy') || key.includes('stem')) {
    return (
      <svg viewBox="0 0 400 300" className="w-full h-full" aria-hidden="true">
        <rect width="400" height="300" fill="#F1F5F9" />
        <line x1="66" y1="226" x2="334" y2="226" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        <polygon points="88,226 144,104 200,226" fill="none" stroke="#0F1E3C" strokeWidth="8" strokeLinejoin="round" />
        <polygon points="200,226 256,104 312,226" fill="none" stroke="#0F1E3C" strokeWidth="8" strokeLinejoin="round" />
        <line x1="144" y1="104" x2="256" y2="104" stroke="#EA580C" strokeWidth="8" strokeLinecap="round" />
        <circle cx="144" cy="104" r="9" fill="#EA580C" />
        <circle cx="256" cy="104" r="9" fill="#EA580C" />
        <circle cx="200" cy="226" r="9" fill="#0F1E3C" />
      </svg>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400 dark:text-slate-500 p-6 text-center">
      <Package className="w-10 h-10 mb-2 stroke-[1.5]" />
      <span className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
        {category || 'Add to Cart Studio'}
      </span>
    </div>
  );
}

export const ProductMedia: React.FC<ProductMediaProps> = ({
  src,
  alt,
  preset,
  category,
  className = '',
  aspectClass = 'aspect-[4/3]',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800/80 ${aspectClass} ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <ArchitecturalStudioGraphic preset={preset} category={category} />
      )}
    </div>
  );
};
