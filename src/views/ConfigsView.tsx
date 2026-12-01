import { useState } from 'react';
import { api } from '../api';
import { errMsg } from '../errors';
import { Button, KeyValue, Notice, Panel } from '../ui/hud';
import { useActiveConfig } from '../state/ActiveConfig';
import type { ConfigInput, PcConfig } from '../../shared/types';

const EMPTY: ConfigInput = {
  name: '',
  form_factor: 'desktop',
  cpu_model: '',
  cpu_cores: 6,
  cpu_threads: 12,
  cpu_ghz: 4,
  gpu_model: '',
  gpu_vram_mb: 8192,
  ram_gb: 16,
  screen_width: 1920,
  screen_height: 1080,
  refresh_hz: 144,
};

type NumKey = Exclude<keyof ConfigInput, 'name' | 'form_factor' | 'cpu_model' | 'gpu_model'>;

const NUM_FIELDS: { key: NumKey; label: string; step?: number }[] = [
  { key: 'cpu_cores', label: 'Cœurs CPU' },
  { key: 'cpu_threads', label: 'Threads CPU' },
  { key: 'cpu_ghz', label: 'Fréquence max (GHz)', step: 0.1 },
  { key: 'gpu_vram_mb', label: 'VRAM (Mo)' },
  { key: 'ram_gb', label: 'RAM (Go)' },
  { key: 'screen_width', label: 'Largeur écran (px)' },
  { key: 'screen_height', label: 'Hauteur écran (px)' },
  { key: 'refresh_hz', label: 'Rafraîchissement (Hz)' },
];

export default function ConfigsView() {
  const { configs, active, setActiveId, reload } = useActiveConfig();
  const [form, setForm] = useState<ConfigInput | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const detect = () =>
    run(async () => {
      const hw = await api.invoke<Omit<ConfigInput, 'name'>>('hw:detect');
      setEditingId(null);
      setForm({ ...hw, name: hw.form_factor === 'laptop' ? 'Mon portable' : 'Mon PC fixe' });
    });

  const startNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY });
    setError(null);
  };

  const edit = (c: PcConfig) => {
    const { id, created_at: _c, updated_at: _u, ...input } = c;
    setEditingId(id);
    setForm(input);
    setError(null);
  };

  const save = () =>
    run(async () => {
      if (!form) return;
      const saved = editingId
        ? await api.invoke<PcConfig>('configs:update', editingId, form)
        : await api.invoke<PcConfig>('configs:create', form);
      setForm(null);
      await reload();
      if (!editingId) setActiveId(saved.id);
    });

  const remove = (id: number) => {
    if (!window.confirm('Supprimer cette config et ses analyses ?')) return;
    run(async () => {
      await api.invoke('configs:delete', id);
      if (editingId === id) setForm(null);
      await reload();
    });
  };

  const transfer = (channel: 'configs:export' | 'configs:import', verb: string) =>
    run(async () => {
      const { count } = await api.invoke<{ count: number }>(channel);
      if (count > 0) setInfo(`${count} config(s) ${verb}.`);
      if (channel === 'configs:import') await reload();
    });

  const set = <K extends keyof ConfigInput>(k: K, v: ConfigInput[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="hud-label">
          <b className="text-neon">{configs.length}</b> config(s) enregistrée(s)
        </h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={detect} disabled={busy}>
            {busy ? 'Scan…' : 'Détecter ce PC'}
          </Button>
          <Button onClick={startNew}>Saisie manuelle</Button>
          <Button onClick={() => transfer('configs:import', 'importée(s)')} disabled={busy}>
            Importer
          </Button>
          <Button onClick={() => transfer('configs:export', 'exportée(s)')} disabled={busy || configs.length === 0}>
            Exporter
          </Button>
        </div>
      </div>

      {info && <Notice tone="ok">{info}</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}

      {form && (
        <Panel kicker={editingId ? 'Modification' : 'Nouvelle entrée'} title={editingId ? 'Modifier la config' : 'Nouvelle config'}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <label className="field col-span-2">
              <span>Nom</span>
              <input value={form.name} maxLength={60} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label className="field col-span-2">
              <span>Type</span>
              <select value={form.form_factor} onChange={(e) => set('form_factor', e.target.value as ConfigInput['form_factor'])}>
                <option value="desktop">PC fixe</option>
                <option value="laptop">PC portable</option>
              </select>
            </label>
            <label className="field col-span-2">
              <span>CPU</span>
              <input value={form.cpu_model} maxLength={120} onChange={(e) => set('cpu_model', e.target.value)} />
            </label>
            <label className="field col-span-2">
              <span>GPU</span>
              <input value={form.gpu_model} maxLength={120} onChange={(e) => set('gpu_model', e.target.value)} />
            </label>
            {NUM_FIELDS.map(({ key, label, step }) => (
              <label key={key} className="field">
                <span>{label}</span>
                <input type="number" step={step ?? 1} min={0} value={form[key]} onChange={(e) => set(key, Number(e.target.value))} />
              </label>
            ))}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button onClick={() => setForm(null)}>Annuler</Button>
            <Button variant="primary" onClick={save} disabled={busy}>
              Enregistrer
            </Button>
          </div>
        </Panel>
      )}

      {configs.length === 0 && !form ? (
        <Panel kicker="Système" title="Aucune config">
          <p className="text-dim">Lance la détection automatique pour scanner ce PC.</p>
        </Panel>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {configs.map((c) => {
            const isActive = active?.id === c.id;
            return (
              <li key={c.id}>
                <Panel
                  kicker={c.form_factor === 'laptop' ? 'Portable' : 'Fixe'}
                  title={c.name}
                  className={isActive ? 'border-neon' : ''}
                  actions={
                    <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.1em]">
                      {isActive ? (
                        <span className="text-neon">● Active</span>
                      ) : (
                        <button type="button" className="text-cyan hover:underline" onClick={() => setActiveId(c.id)}>
                          Activer
                        </button>
                      )}
                      <button type="button" className="text-dim hover:text-ink" onClick={() => edit(c)}>
                        Modifier
                      </button>
                      <button type="button" className="text-hot hover:underline" onClick={() => remove(c.id)}>
                        Supprimer
                      </button>
                    </div>
                  }
                >
                  <KeyValue label="CPU" value={`${c.cpu_model} · ${c.cpu_cores}C/${c.cpu_threads}T · ${c.cpu_ghz} GHz`} />
                  <KeyValue label="GPU" value={`${c.gpu_model} · ${Math.round(c.gpu_vram_mb / 1024)} Go`} />
                  <KeyValue label="RAM" value={`${c.ram_gb} Go`} />
                  <KeyValue label="Écran" value={`${c.screen_width}×${c.screen_height} @ ${c.refresh_hz} Hz`} />
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
