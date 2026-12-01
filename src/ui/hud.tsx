import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Tier } from '../../shared/types';

export const TIER_LABEL: Record<Tier, string> = { low: 'Bas', medium: 'Moyen', high: 'Élevé', ultra: 'Ultra' };
export const TIER_TEXT: Record<Tier, string> = {
  low: 'text-tier-low',
  medium: 'text-tier-medium',
  high: 'text-tier-high',
  ultra: 'text-tier-ultra',
};
const TIER_HEX: Record<Tier, string> = { low: '#7a8196', medium: '#00f0ff', high: '#fcee0a', ultra: '#ff2a6d' };

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
}

export function Button({ variant = 'ghost', className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={`${variant === 'primary' ? 'btn-primary' : 'btn'} ${className}`} {...rest} />;
}

interface PanelProps {
  children: ReactNode;
  className?: string;
  kicker?: string;
  title?: ReactNode;
  actions?: ReactNode;
}

export function Panel({ children, className = '', kicker, title, actions }: PanelProps) {
  return (
    <section className={`card ${className}`}>
      {(kicker || title || actions) && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            {kicker && <p className="text-[10px] uppercase tracking-hud text-hot">// {kicker}</p>}
            {title && <h3 className="mt-1 text-sm uppercase tracking-[0.1em] text-white">{title}</h3>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

interface ChipProps {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

export function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`border px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] transition ${active ? 'border-neon bg-neon-soft text-neon' : 'border-edge text-dim hover:border-cyan hover:text-cyan'}`}
    >
      {children}
    </button>
  );
}

export function TierBadge({ tier, size = 'sm' }: { tier: Tier; size?: 'sm' | 'lg' }) {
  return (
    <span className={`font-bold uppercase tracking-hud ${TIER_TEXT[tier]} ${size === 'lg' ? 'text-xl' : 'text-[11px]'}`}>
      {size === 'sm' && '▸ '}
      {TIER_LABEL[tier]}
    </span>
  );
}

interface RingProps {
  value: number;
  tier: Tier;
  size?: number;
}

export function Ring({ value, tier, size = 96 }: RingProps) {
  const pct = Math.max(0, Math.min(100, value));
  const color = TIER_HEX[tier];
  return (
    <div
      role="img"
      aria-label={`Score ${pct} sur 100`}
      className="grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, background: `conic-gradient(${color} 0 ${pct}%, #1f2430 ${pct}% 100%)` }}
    >
      <div className="grid place-items-center rounded-full bg-panel" style={{ width: size * 0.8, height: size * 0.8 }}>
        <span className="text-2xl font-bold" style={{ color }}>
          {pct}
        </span>
      </div>
    </div>
  );
}

const SEGMENTS = 20;

export function SegBar({ label, value, hint }: { label: string; value: number; hint?: string }) {
  const lit = Math.round((Math.max(0, Math.min(100, value)) / 100) * SEGMENTS);
  return (
    <div className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3 text-[11px]" title={hint}>
      <span className="uppercase tracking-[0.12em] text-dim">{label}</span>
      <div className="flex gap-[2px]" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <i key={i} className={`h-2 flex-1 ${i < lit ? 'bg-cyan' : 'bg-edge'}`} />
        ))}
      </div>
      <span className="text-right text-ink">{value}</span>
    </div>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed border-edge py-2">
      <span className="hud-label">{label}</span>
      <span className="text-right text-cyan">{value}</span>
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'danger' | 'warn' | 'ok'; children: ReactNode }) {
  const styles = {
    danger: 'border-hot/50 bg-hot-soft text-hot',
    warn: 'border-neon/40 bg-neon-soft text-neon',
    ok: 'border-cyan/40 bg-cyan-soft text-cyan',
  }[tone];
  return <p className={`border-l-2 px-3 py-2 text-xs ${styles}`}>{children}</p>;
}
