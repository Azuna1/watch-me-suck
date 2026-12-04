import { useState } from 'react';
import { getHeroImageUrl } from '../lib/dotaConstants';
import type { HeroInfo } from '../types/dota';

interface HeroAvatarProps {
  hero?: HeroInfo;
  heroId: number;
  size?: 'sm' | 'md';
}

export function HeroAvatar({ hero, heroId, size = 'md' }: HeroAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const url = hero ? getHeroImageUrl(hero.img) : '';
  const name = hero?.localized_name ?? `Hero #${heroId}`;
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const dims = size === 'sm' ? 'h-7 w-12 text-[10px]' : 'h-9 w-16 text-xs';

  if (!url || imgError) {
    return (
      <div
        className={`${dims} shrink-0 rounded border border-slate-700 bg-slate-800 font-semibold text-slate-300 flex items-center justify-center`}
        title={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={name}
      title={name}
      loading="lazy"
      onError={() => setImgError(true)}
      className={`${dims} shrink-0 rounded border border-slate-700/80 object-cover bg-slate-900`}
    />
  );
}
