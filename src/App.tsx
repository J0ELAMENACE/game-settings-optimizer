import { useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import ConfigsView from './views/ConfigsView';
import GamesView from './views/GamesView';
import HistoryView from './views/HistoryView';
import RecommendView from './views/RecommendView';
import SettingsView from './views/SettingsView';
import { ActiveConfigProvider, useActiveConfig } from './state/ActiveConfig';
import type { Game } from '../shared/types';

const VIEWS = [
  { id: 'games', label: 'Bibliothèque' },
  { id: 'recommend', label: 'Analyse' },
  { id: 'configs', label: 'Configs' },
  { id: 'history', label: 'Historique' },
  { id: 'settings', label: 'Système' },
] as const;
type ViewId = (typeof VIEWS)[number]['id'];

function ActiveConfigSwitch() {
  const { configs, active, setActiveId } = useActiveConfig();
  if (!active) return <span className="text-[11px] uppercase tracking-[0.1em] text-dim">Aucune config</span>;
  return (
    <label className="flex items-center gap-3 text-[11px] uppercase tracking-[0.1em] text-cyan">
      <span className="hidden xl:inline">
        {active.gpu_model.replace(/^NVIDIA GeForce |^AMD Radeon /i, '')} · {active.ram_gb}GB · {active.screen_width}×{active.screen_height}@{active.refresh_hz}
      </span>
      <select
        aria-label="Config active"
        className="border border-edge bg-panel px-2 py-1 text-ink outline-none focus:border-cyan"
        value={active.id}
        onChange={(e) => setActiveId(Number(e.target.value))}
      >
        {configs.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Shell() {
  const [view, setView] = useState<ViewId>('games');
  const [pickedGame, setPickedGame] = useState<Game | null>(null);
  const { reload } = useActiveConfig();


  const go = (v: ViewId) => {
    if (v !== 'configs') reload();
    setView(v);
  };

  return (
    <div className="grid h-full grid-rows-[56px_1fr]">
      <header className="flex items-center gap-8 border-b border-edge px-7">
        <div className="text-[15px] font-bold tracking-hud text-neon">
          GSO<span className="text-cyan">//</span>OPTIMIZER
        </div>
        <nav aria-label="Navigation principale" className="flex h-full items-stretch gap-6">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-current={view === v.id ? 'page' : undefined}
              onClick={() => go(v.id)}
              className={`border-b-2 text-xs uppercase tracking-[0.12em] transition ${view === v.id ? 'border-neon text-neon' : 'border-transparent text-dim hover:text-ink'}`}
            >
              {v.label}
            </button>
          ))}
        </nav>
        <div className="ml-auto">
          <ActiveConfigSwitch />
        </div>
      </header>
      <main className="overflow-y-auto px-7 py-6">
        <ErrorBoundary resetKey={view}>
          {view === 'games' && <GamesView selected={pickedGame} onPick={setPickedGame} />}
          {view === 'recommend' && <RecommendView game={pickedGame} onChooseGame={() => go('games')} onAddConfig={() => go('configs')} />}
          {view === 'configs' && <ConfigsView />}
          {view === 'history' && <HistoryView />}
          {view === 'settings' && <SettingsView />}
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ActiveConfigProvider>
      <Shell />
    </ActiveConfigProvider>
  );
}
