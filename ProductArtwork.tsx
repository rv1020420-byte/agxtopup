import React, { useState } from 'react';
import {
  Crown,
  Flame,
  Gem,
  Gift,
  Heart,
  Shield,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import { Product } from '../types/store';

interface ProductArtworkProps {
  product: Product;
  className?: string;
}

const ARTWORK_THEMES: Record<
  NonNullable<Product['artworkKey']>,
  { bg: string; icon: React.ReactNode; label: string }
> = {
  diamonds: {
    bg: 'from-[#0a4d0a] via-[#0e6b1e] to-[#063006]',
    icon: <Gem className="w-10 h-10 text-[#d8f8ff] drop-shadow" />,
    label: 'UID টপ-আপ',
  },
  membership: {
    bg: 'from-[#0b4710] via-[#145c14] to-[#052905]',
    icon: <Crown className="w-10 h-10 text-[#f5b400] drop-shadow" />,
    label: 'VIP মেম্বারশিপ',
  },
  voucher: {
    bg: 'from-[#083e2b] via-[#0e6041] to-[#05261a]',
    icon: <Ticket className="w-10 h-10 text-[#f5b400] drop-shadow" />,
    label: 'ভাউচার কোড',
  },
  like: {
    bg: 'from-[#0f521a] via-[#146e22] to-[#07300d]',
    icon: <Heart className="w-10 h-10 text-[#ff5a5f] fill-[#ff5a5f] drop-shadow" />,
    label: 'লাইক বুস্ট',
  },
  guild: {
    bg: 'from-[#0a4d0a] via-[#1e5c0a] to-[#062906]',
    icon: <Shield className="w-10 h-10 text-[#f5b400] drop-shadow" />,
    label: 'গিল্ড গ্লোরি',
  },
  'weekly-lite': {
    bg: 'from-[#0e5715] via-[#167a1e] to-[#07330b]',
    icon: <Flame className="w-10 h-10 text-[#f5b400] drop-shadow" />,
    label: 'উইকলি লাইট',
  },
  levelup: {
    bg: 'from-[#0c4a24] via-[#157338] to-[#062a14]',
    icon: <TrendingUp className="w-10 h-10 text-[#f5b400] drop-shadow" />,
    label: 'লেভেল আপ',
  },
  airdrop: {
    bg: 'from-[#1a331a] via-[#2b4d2b] to-[#0f1f0f]',
    icon: <Gift className="w-10 h-10 text-[#f87171] drop-shadow" />,
    label: 'এয়ারড্রপ',
  },
};

export const ProductArtwork: React.FC<ProductArtworkProps> = ({ product, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = ARTWORK_THEMES[product.artworkKey || 'diamonds'];

  if (product.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#0a4d0a] ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center p-3 ${className}`}
    >
      <div
        className="w-16 h-16 rounded-2xl bg-white/10 border border-[#f5b400]/30 flex items-center justify-center backdrop-blur-xs"
        aria-hidden="true"
      >
        {theme.icon}
      </div>
      <span className="mt-2 text-xs font-semibold text-white/90 tracking-wide">
        {theme.label}
      </span>
    </div>
  );
};
