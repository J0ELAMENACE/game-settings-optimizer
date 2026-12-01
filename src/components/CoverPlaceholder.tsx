const ACCENTS = ['#fcee0a', '#00f0ff', '#ff2a6d'];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

interface CoverPlaceholderProps {
  name: string;
  large?: boolean;
  hideName?: boolean;
}

export default function CoverPlaceholder({ name, large, hideName }: CoverPlaceholderProps) {
  const color = ACCENTS[hash(name) % ACCENTS.length];
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center gap-3 bg-raised"
      style={{ backgroundImage: `linear-gradient(135deg, ${color}22 0%, transparent 55%), repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 12px)` }}
    >
      <span className="absolute left-0 top-0 h-[3px] w-1/3" style={{ background: color }} />
      <span className={`font-bold tracking-[0.1em] ${large ? 'text-6xl' : 'text-4xl'}`} style={{ color }}>
        {initials(name)}
      </span>
      {!hideName && <span className="px-4 text-center text-xs uppercase tracking-[0.12em] text-ink">{name}</span>}
      <span className="absolute bottom-2 right-3 text-[9px] uppercase tracking-hud text-dim">no signal</span>
    </div>
  );
}
