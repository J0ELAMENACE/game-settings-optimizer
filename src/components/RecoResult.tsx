import type { RecommendationDraft, RecommendationRecord } from '../../shared/types';
import { Button, KeyValue, Notice, Ring, SegBar, TIER_LABEL, TIER_TEXT } from '../ui/hud';
import CoverImage from './CoverImage';
import FeedbackPanel from './FeedbackPanel';

export { TIER_LABEL };

const SETTING_LABEL: Record<string, string> = {
  preset: 'Préréglage',
  textures: 'Textures',
  shadows: 'Ombres',
  anti_aliasing: 'Anticrénelage',
  effects: 'Effets',
  view_distance: 'Distance',
  upscaling: 'Upscaling',
  ray_tracing: 'Ray tracing',
  resolution: 'Résolution',
  target_fps: 'FPS visés',
};

interface RecoResultProps {
  reco: RecommendationRecord | RecommendationDraft;
  wide?: boolean;
  saving?: boolean;
  onSave?: () => void;
}

export default function RecoResult({ reco, wide, saving, onSave }: RecoResultProps) {
  const { note, ...rest } = reco.settings;
  const incompatible = reco.compatible === false;

  return (
    <div className={wide ? 'grid gap-8 lg:grid-cols-[260px_1fr]' : 'space-y-5'}>
      <div className={wide ? '' : 'flex gap-4'}>
        <div className={`cut-corners relative shrink-0 overflow-hidden bg-raised ${wide ? 'aspect-[2/3] w-full' : 'aspect-[2/3] w-28'}`}>
          <CoverImage name={reco.game_name} steamAppid={reco.game_steam_appid} coverUrl={reco.game_cover} large={wide} hideName={!wide} />
        </div>
        {!wide && (
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-hud text-hot">// Analyse {reco.id ? 'enregistrée' : 'terminée'}</p>
            <h2 className="mt-1 text-lg uppercase leading-tight tracking-[0.04em] text-white">{reco.game_name}</h2>
            <p className="mt-1 text-[11px] text-dim">
              {reco.game_year ?? '—'} · {reco.config_name}
            </p>
          </div>
        )}
      </div>

      <div className="space-y-5">
        {wide && (
          <div>
            <p className="text-[10px] uppercase tracking-hud text-hot">// Analyse {reco.id ? 'enregistrée' : 'terminée'}</p>
            <h2 className="mt-1 text-2xl uppercase tracking-[0.04em] text-white">{reco.game_name}</h2>
            <p className="mt-1 text-xs text-dim">
              {reco.game_year ?? '—'} · config « {reco.config_name} »
            </p>
          </div>
        )}

        <div className="flex items-center gap-5 border border-edge p-4">
          <Ring value={reco.score} tier={reco.tier} />
          <div>
            <p className={`text-xl font-bold uppercase tracking-hud ${incompatible ? 'text-hot' : TIER_TEXT[reco.tier]}`}>
              {incompatible ? 'Non compatible' : TIER_LABEL[reco.tier]}
            </p>
            <p className="mt-1 text-[11px] text-dim">
              palier recommandé · {reco.method === 'preset' ? 'presets du jeu' : 'estimation'}
              {reco.feedback_count > 0 && ` · ${reco.adjustment > 0 ? '+' : ''}${reco.adjustment} via ${reco.feedback_count} retour(s)`}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <SegBar label="GPU" value={reco.breakdown.gpu} />
          <SegBar label="CPU" value={reco.breakdown.cpu} />
          <SegBar label="RAM" value={reco.breakdown.ram} />
        </div>

        {reco.warnings.map((w) => (
          <Notice key={w} tone={incompatible ? 'danger' : 'warn'}>
            {w}
          </Notice>
        ))}
        {reco.bottleneck && !reco.warnings.some((w) => w.includes('CPU')) && (
          <Notice tone="warn">Goulot : {reco.bottleneck === 'gpu' ? 'la carte graphique' : 'le processeur'} limite les performances.</Notice>
        )}

        <div className="border-t border-dashed border-edge">
          {Object.entries(rest).map(([k, v]) => (
            <KeyValue key={k} label={SETTING_LABEL[k] ?? k} value={v} />
          ))}
        </div>
        {note && <Notice tone="ok">{note}</Notice>}

        {reco.id === null ? (
          onSave && (
            <Button variant="primary" className="w-full" onClick={onSave} disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer l’analyse'}
            </Button>
          )
        ) : (
          <FeedbackPanel recoId={reco.id} />
        )}
      </div>
    </div>
  );
}
