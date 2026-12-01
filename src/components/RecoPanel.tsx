import { useEffect, useState } from 'react';
import { api } from '../api';
import { errMsg } from '../errors';
import { Notice } from '../ui/hud';
import RecoResult from './RecoResult';
import TargetPicker, { defaultTarget, type RecoTarget } from './TargetPicker';
import type { Game, PcConfig, RecommendationDraft, RecommendationRecord } from '../../shared/types';

interface RecoPanelProps {
  game: Game;
  config: PcConfig;
  wide?: boolean;
}

export default function RecoPanel({ game, config, wide }: RecoPanelProps) {
  const [reco, setReco] = useState<RecommendationDraft | RecommendationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [target, setTarget] = useState<RecoTarget>(() => defaultTarget(config));

  useEffect(() => {
    setTarget(defaultTarget(config));
  }, [game.id, config.id, config.updated_at]);

  useEffect(() => {
    let cancelled = false;
    setReco(null);
    setError(null);
    api
      .invoke<RecommendationDraft>('reco:compute', config.id, game.id, target)
      .then((r) => !cancelled && setReco(r))
      .catch((e) => !cancelled && setError(errMsg(e)));
    return () => {
      cancelled = true;
    };
  }, [game.id, config.id, config.updated_at, target.width, target.height, target.fps]);

  const save = async () => {
    setSaving(true);
    try {
      setReco(await api.invoke<RecommendationRecord>('reco:create', config.id, game.id, target));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <TargetPicker config={config} value={target} onChange={setTarget} />
      {error ? (
        <Notice tone="danger">{error}</Notice>
      ) : !reco ? (
        <p className="hud-label animate-pulse">Analyse en cours…</p>
      ) : (
        <RecoResult reco={reco} wide={wide} saving={saving} onSave={save} />
      )}
    </div>
  );
}
