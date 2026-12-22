import React from 'react';
import { Crown } from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', tone = 'light' }) => {
  const sizes = {
    sm: { crown: 'w-3.5 h-3.5 -mb-1', text: 'text-lg', sub: 'text-sm' },
    md: { crown: 'w-4 h-4 -mb-1.5', text: 'text-xl', sub: 'text-base' },
    lg: { crown: 'w-7 h-7 -mb-2', text: 'text-4xl', sub: 'text-3xl' },
  }[size];

  return (
    <span className="inline-flex flex-col items-start select-none leading-none whitespace-nowrap shrink-0">
      <Crown
        className={`${sizes.crown} text-[#f5b400] fill-[#f5b400] ml-2.5 drop-shadow-sm`}
        aria-hidden="true"
      />
      <span className="inline-flex items-baseline gap-0.5 font-brand tracking-tight">
        <span
          className={`${sizes.text} font-black bg-gradient-to-r ${
            tone === 'dark'
              ? 'from-[#2be82b] via-[#19c419] to-[#f5b400]'
              : 'from-[#0a4d0a] via-[#158415] to-[#1fb51f]'
          } bg-clip-text text-transparent`}
        >
          AGX
        </span>
        <span
          className={`${sizes.sub} font-extrabold ${
            tone === 'dark' ? 'text-white' : 'text-[#112411]'
          }`}
        >
          TOPUP
        </span>
      </span>
    </span>
  );
};
