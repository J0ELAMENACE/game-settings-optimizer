import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../api';
import type { PcConfig } from '../../shared/types';

const STORAGE_KEY = 'gso.activeConfigId';

interface ActiveConfigState {
  configs: PcConfig[];
  active: PcConfig | null;
  setActiveId: (id: number) => void;
  reload: () => Promise<void>;
}

const Ctx = createContext<ActiveConfigState | null>(null);

function readStoredId(): number | null {
  try {
    const n = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function ActiveConfigProvider({ children }: { children: ReactNode }) {
  const [configs, setConfigs] = useState<PcConfig[]>([]);
  const [activeId, setActiveIdState] = useState<number | null>(readStoredId);

  const reload = useCallback(async () => {
    const list = await api.invoke<PcConfig[]>('configs:list').catch(() => [] as PcConfig[]);
    setConfigs(list);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const setActiveId = useCallback((id: number) => {
    setActiveIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, String(id));
    } catch {}
  }, []);

  const active = useMemo(() => configs.find((c) => c.id === activeId) ?? configs[0] ?? null, [configs, activeId]);
  const value = useMemo(() => ({ configs, active, setActiveId, reload }), [configs, active, setActiveId, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useActiveConfig(): ActiveConfigState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useActiveConfig hors de ActiveConfigProvider');
  return v;
}
