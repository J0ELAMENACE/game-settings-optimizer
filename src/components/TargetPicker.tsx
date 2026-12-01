import type { PcConfig } from '../../shared/types';

export interface RecoTarget {
  width: number;
  height: number;
  fps: number;
}

const RESOLUTIONS: [number, number][] = [
  [1280, 720],
  [1600, 900],
  [1920, 1080],
  [2560, 1080],
  [2560, 1440],
  [3440, 1440],
  [3840, 2160],
];
const FPS = [30, 60, 90, 120, 144, 165, 240, 360];

const SELECT = 'border border-edge bg-panel px-2 py-1 text-ink outline-none focus:border-cyan';

export function defaultTarget(config: PcConfig): RecoTarget {
  return { width: config.screen_width, height: config.screen_height, fps: config.refresh_hz >= 144 ? 144 : 60 };
}

interface TargetPickerProps {
  config: PcConfig;
  value: RecoTarget;
  onChange: (t: RecoTarget) => void;
}

export default function TargetPicker({ config, value, onChange }: TargetPickerProps) {
  const res = RESOLUTIONS.some(([w, h]) => w === config.screen_width && h === config.screen_height)
    ? RESOLUTIONS
    : [...RESOLUTIONS, [config.screen_width, config.screen_height] as [number, number]];
  return (
    <div className="flex flex-wrap items-center gap-3 border border-edge p-3 text-xs">
      <span className="hud-label">Cible</span>
      <label className="flex items-center gap-2 text-dim">
        Résolution
        <select
          aria-label="Résolution visée"
          className={SELECT}
          value={`${value.width}x${value.height}`}
          onChange={(e) => {
            const [w, h] = e.target.value.split('x').map(Number);
            onChange({ ...value, width: w, height: h });
          }}
        >
          {res.map(([w, h]) => (
            <option key={`${w}x${h}`} value={`${w}x${h}`}>
              {w}×{h}
              {w === config.screen_width && h === config.screen_height ? ' (écran)' : ''}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-dim">
        FPS visés
        <select aria-label="FPS visés" className={SELECT} value={value.fps} onChange={(e) => onChange({ ...value, fps: Number(e.target.value) })}>
          {FPS.map((f) => (
            <option key={f} value={f}>
              {f}
              {f > config.refresh_hz ? ' (> écran)' : ''}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
