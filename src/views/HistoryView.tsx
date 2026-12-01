import { useEffect, useState } from 'react';
import { api } from '../api';
import { errMsg } from '../errors';
import CoverImage from '../components/CoverImage';
import RecoResult from '../components/RecoResult';
import { Notice, Panel, TierBadge } from '../ui/hud';
import type { RecommendationRecord } from '../../shared/types';

export default function HistoryView() {
  const [items, setItems] = useState<RecommendationRecord[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = () => api.invoke<RecommendationRecord[]>('reco:history').then(setItems).catch((e) => setError(errMsg(e)));
  useEffect(() => {
    reload();
  }, []);

  const remove = async (id: number) => {
    await api.invoke('reco:delete', id).catch((e) => setError(errMsg(e)));
    if (open === id) setOpen(null);
    reload();
  };

  return (
    <div className="space-y-5">
      <h1 className="hud-label">
        <b className="text-neon">{items.length}</b> analyse(s) enregistrée(s)
      </h1>
      {error && <Notice tone="danger">{error}</Notice>}
      {items.length === 0 && (
        <Panel kicker="Journal" title="Historique vide">
          <p className="text-dim">Ouvre un jeu dans la bibliothèque puis « Enregistrer l’analyse » pour le retrouver ici.</p>
        </Panel>
      )}
      <ul className="space-y-3">
        {items.map((r) => {
          const expanded = open === r.id;
          return (
            <li key={r.id} className={`card ${expanded ? 'border-neon/60' : ''}`}>
              <div className="flex items-center gap-4">
                <div className="cut-corner-br relative h-24 w-16 shrink-0 overflow-hidden bg-raised">
                  <CoverImage name={r.game_name} steamAppid={r.game_steam_appid} coverUrl={r.game_cover} hideName />
                </div>
                <button type="button" aria-expanded={expanded} className="min-w-0 flex-1 text-left" onClick={() => setOpen(expanded ? null : r.id)}>
                  <p className="truncate text-sm uppercase tracking-[0.06em] text-white">{r.game_name}</p>
                  <p className="mt-1 text-[11px] text-dim">
                    {r.config_name} · {new Date(r.created_at + 'Z').toLocaleString('fr-FR')}
                    {r.own_feedback_count > 0 && <span className="text-cyan"> · {r.own_feedback_count} retour(s)</span>}
                  </p>
                </button>
                {r.compatible === false ? (
                  <span className="text-[11px] font-bold uppercase tracking-hud text-hot">▸ Non compatible</span>
                ) : (
                  <TierBadge tier={r.tier} />
                )}
                <span className="w-10 text-right text-lg font-bold text-ink">{r.score}</span>
                <button type="button" aria-label={`Supprimer l’analyse de ${r.game_name}`} className="text-dim hover:text-hot" onClick={() => remove(r.id)}>
                  ✕
                </button>
              </div>
              {expanded && (
                <div className="mt-5 border-t border-dashed border-edge pt-5">
                  <RecoResult reco={r} wide />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
