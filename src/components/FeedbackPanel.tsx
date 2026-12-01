import { useEffect, useState } from 'react';
import { api } from '../api';
import { errMsg } from '../errors';
import { Button, Notice } from '../ui/hud';
import type { FeedbackRecord } from '../../shared/types';

interface FeedbackPanelProps {
  recoId: number;
}

export default function FeedbackPanel({ recoId }: FeedbackPanelProps) {
  const [list, setList] = useState<FeedbackRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [fps, setFps] = useState('');
  const [bench, setBench] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [tested, setTested] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  const reload = () => api.invoke<FeedbackRecord[]>('feedback:list', recoId).then(setList).catch(() => setList([]));
  useEffect(() => {
    reload();
  }, [recoId]);

  const submit = async () => {
    setError(null);
    try {
      await api.invoke('feedback:create', recoId, {
        avg_fps: fps ? Number(fps) : null,
        is_native_benchmark: bench,
        rating,
        tested_settings: tested,
        comment,
      });
      setFps('');
      setBench(false);
      setRating(null);
      setTested('');
      setComment('');
      setOpen(false);
      reload();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <section className="space-y-3 border-t border-dashed border-edge pt-4" aria-label="Retours après session">
      <div className="flex items-center justify-between gap-3">
        <p className="hud-label">{list.length ? `${list.length} retour(s) enregistré(s)` : 'Joué ? Ton retour affine la prochaine analyse.'}</p>
        {!open && (
          <Button variant="primary" onClick={() => setOpen(true)}>
            Envoyer un retour
          </Button>
        )}
      </div>

      {open && (
        <div className="grid grid-cols-2 gap-4">
          <label className="field">
            <span>FPS moyen</span>
            <input type="number" min={1} max={1000} value={fps} onChange={(e) => setFps(e.target.value)} />
          </label>
          <div className="field">
            <span>Satisfaction</span>
            <div className="flex gap-1" role="radiogroup" aria-label="Satisfaction">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} sur 5`}
                  className={`h-9 flex-1 border text-xs ${rating && n <= rating ? 'border-neon bg-neon-soft text-neon' : 'border-edge text-dim hover:border-cyan'}`}
                  onClick={() => setRating(rating === n ? null : n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <label className="col-span-2 flex items-center gap-2 text-xs text-ink">
            <input type="checkbox" className="accent-[#fcee0a]" checked={bench} onChange={(e) => setBench(e.target.checked)} />
            Résultat issu du benchmark intégré au jeu
          </label>
          <label className="field col-span-2">
            <span>Réglages testés</span>
            <input value={tested} maxLength={500} onChange={(e) => setTested(e.target.value)} placeholder="ex. Élevé + DLSS Qualité, ombres Moyen" />
          </label>
          <label className="field col-span-2">
            <span>Commentaire</span>
            <input value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} />
          </label>
          {error && (
            <div className="col-span-2">
              <Notice tone="danger">{error}</Notice>
            </div>
          )}
          <div className="col-span-2 flex justify-end gap-2">
            <Button onClick={() => setOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={submit}>
              Envoyer
            </Button>
          </div>
        </div>
      )}

      {list.length > 0 && (
        <ul className="space-y-1 text-[11px] text-dim">
          {list.map((f) => (
            <li key={f.id}>
              <span className="text-cyan">▸</span> {new Date(f.created_at + 'Z').toLocaleDateString('fr-FR')} ·{' '}
              {f.avg_fps != null && `${f.avg_fps} FPS${f.is_native_benchmark ? ' (benchmark)' : ''} · `}
              {f.rating != null && `${f.rating}/5 · `}
              {f.tested_settings}
              {f.comment && ` — ${f.comment}`}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
