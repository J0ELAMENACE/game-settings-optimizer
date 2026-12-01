import type { Game, TierPreview } from '../../shared/types';
import { TIER_LABEL, TierBadge } from '../ui/hud';
import CoverImage from './CoverImage';

interface GameCardProps {
  game: Game;
  preview?: TierPreview;
  selected?: boolean;
  onSelect: (game: Game) => void;
}

export default function GameCard({ game, preview, selected, onSelect }: GameCardProps) {
  const incompatible = preview?.compatible === false;
  return (
    <button
      type="button"
      onClick={() => onSelect(game)}
      aria-label={`${game.name}${incompatible ? ' — carte non compatible' : preview ? ` — palier ${TIER_LABEL[preview.tier]}` : ''}`}
      aria-pressed={selected}
      className={`group cut-corners relative block p-[2px] text-left transition ${selected ? 'bg-neon' : 'bg-edge hover:bg-cyan'}`}
    >
      <div className="cut-corners relative aspect-[2/3] overflow-hidden bg-raised">
        <CoverImage name={game.name} steamAppid={game.steam_appid} coverUrl={game.cover_url} hideName className="transition duration-300 group-hover:scale-105" />
        {game.rt_required && <span className="absolute right-2 top-2 bg-black/80 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.12em] text-cyan">RT requis</span>}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg/90 to-transparent px-3 pb-3 pt-10">
          <p className="truncate text-[11px] uppercase tracking-[0.06em] text-white">{game.name}</p>
          <p className="mt-1 text-[10px]">
            {incompatible ? (
              <span className="font-bold uppercase tracking-hud text-hot">▸ Non compatible</span>
            ) : preview ? (
              <TierBadge tier={preview.tier} />
            ) : (
              <span className="text-dim">{game.release_year ?? '—'}</span>
            )}
          </p>
        </div>
      </div>
    </button>
  );
}
