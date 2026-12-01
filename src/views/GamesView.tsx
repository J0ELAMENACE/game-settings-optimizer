import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { errMsg } from '../errors';
import GameCard from '../components/GameCard';
import RecoPanel from '../components/RecoPanel';
import { Chip, Notice } from '../ui/hud';
import { FILTERS, matchesFilter, type LibraryFilter } from '../library/filters';
import { useActiveConfig } from '../state/ActiveConfig';
import type { Game, GameSearchResult, TierPreview } from '../../shared/types';

const DEBOUNCE_MS = 350;

interface GamesViewProps {
  selected: Game | null;
  onPick: (game: Game | null) => void;
}

export default function GamesView({ selected, onPick }: GamesViewProps) {
  const selectedId = selected?.id ?? null;
  const { active } = useActiveConfig();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [result, setResult] = useState<GameSearchResult | null>(null);
  const [previews, setPreviews] = useState<Map<number, TierPreview>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      setLoading(true);
      api
        .invoke<GameSearchResult>('games:search', term)
        .then((r) => {
          if (!cancelled) {
            setResult(r);
            setError(null);
          }
        })
        .catch((e) => !cancelled && setError(errMsg(e)))
        .finally(() => !cancelled && setLoading(false));
    }, term ? DEBOUNCE_MS : 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [term]);

  useEffect(() => {
    if (!active) {
      setPreviews(new Map());
      return;
    }
    let cancelled = false;
    api
      .invoke<TierPreview[]>('reco:preview', active.id)
      .then((list) => !cancelled && setPreviews(new Map(list.map((p) => [p.game_id, p]))))
      .catch(() => !cancelled && setPreviews(new Map()));
    return () => {
      cancelled = true;
    };
  }, [active, result]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onPick(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, onPick]);

  const year = new Date().getFullYear();
  const visible = useMemo(() => (result?.results ?? []).filter((g) => matchesFilter(g, filter, year)), [result, filter, year]);
  const filterLabel = FILTERS.find((f) => f.id === filter)?.label.toLowerCase();

  return (
    <div className={selected && active ? 'grid items-start gap-6 xl:grid-cols-[1fr_430px]' : ''}>
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="hud-label">
          <b className="text-neon">{visible.length}</b> titres indexés · filtre : {filterLabel}
          {result && <span className="ml-2 text-dim">· source {result.source === 'igdb' ? 'IGDB' : 'locale'}</span>}
        </h1>
        <input
          aria-label="Rechercher un jeu"
          className="w-80 border border-edge bg-panel px-4 py-2 text-ink outline-none transition placeholder:text-dim focus:border-cyan"
          placeholder="> rechercher un jeu"
          value={term}
          maxLength={80}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtres">
        {FILTERS.map((f) => (
          <Chip key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {!active && <Notice tone="warn">Aucune config active : crée ou détecte une config pour voir le palier recommandé sur chaque jeu.</Notice>}
      {result?.warning && <Notice tone="warn">{result.warning}</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}

      {result && visible.length === 0 && !loading ? (
        <p className="card text-center text-dim">Aucun jeu ne correspond.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
          {visible.map((g) => (
            <GameCard key={g.id} game={g} preview={previews.get(g.id)} selected={g.id === selectedId} onSelect={onPick} />
          ))}
        </div>
      )}
    </div>
    {selected && active && (
      <aside aria-label={`Analyse de ${selected.name}`} className="card sticky top-0 max-h-[calc(100vh-110px)] overflow-y-auto">
        <button type="button" aria-label="Fermer l’analyse" onClick={() => onPick(null)} className="absolute right-3 top-3 text-dim hover:text-cyan">
          ✕
        </button>
        <RecoPanel game={selected} config={active} />
      </aside>
    )}
    </div>
  );
}
