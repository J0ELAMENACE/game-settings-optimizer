import { useState } from 'react';
import CoverPlaceholder from './CoverPlaceholder';

interface CoverImageProps {
  name: string;
  steamAppid: number | null;
  coverUrl: string | null;
  large?: boolean;
  hideName?: boolean;
  className?: string;
}

function sources(steamAppid: number | null, coverUrl: string | null): string[] {
  const list: string[] = [];
  if (steamAppid && Number.isInteger(steamAppid) && steamAppid > 0) list.push(`gso-cover://steam/${steamAppid}`);
  if (coverUrl) list.push(coverUrl);
  return list;
}

export default function CoverImage({ name, steamAppid, coverUrl, large, hideName, className = '' }: CoverImageProps) {
  const list = sources(steamAppid, coverUrl);
  const [index, setIndex] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const key = `${steamAppid}|${coverUrl}`;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setIndex(0);
  }

  if (index >= list.length) return <CoverPlaceholder name={name} large={large} hideName={hideName} />;
  const src = list[index];
  const loaded = loadedSrc === src;
  return (
    <div className={`absolute inset-0 ${loaded ? '' : 'animate-pulse bg-raised'}`}>
      <img
        src={src}
        alt={name}
        loading="lazy"
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setIndex((i) => i + 1)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
      />
    </div>
  );
}
