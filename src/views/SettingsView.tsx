import { useEffect, useState } from 'react';
import { api } from '../api';
import { errMsg } from '../errors';
import { Button, Notice, Panel } from '../ui/hud';

interface IgdbStatus {
  configured: boolean;
  encryption: boolean;
}

export default function SettingsView() {
  const [status, setStatus] = useState<IgdbStatus | null>(null);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = () => api.invoke<IgdbStatus>('settings:igdbStatus').then(setStatus);
  useEffect(() => {
    reload();
  }, []);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.invoke('settings:igdbSave', { clientId, clientSecret });
      setClientId('');
      setClientSecret('');
      setMsg({ ok: true, text: 'Identifiants vérifiés et enregistrés (chiffrés).' });
      reload();
    } catch (e) {
      setMsg({ ok: false, text: errMsg(e) });
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    await api.invoke('settings:igdbClear');
    setMsg({ ok: true, text: 'Identifiants supprimés.' });
    reload();
  };

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="hud-label">Système · sources de données</h1>
      <Panel
        kicker="Module IGDB"
        title="Base de jeux exhaustive"
        actions={
          <span className={`text-[11px] font-bold uppercase tracking-hud ${status?.configured ? 'text-cyan' : 'text-dim'}`}>
            {status?.configured ? '● En ligne' : '○ Hors ligne'}
          </span>
        }
      >
        <div className="space-y-4">
        <p className="text-xs leading-relaxed text-dim">
          Crée une application sur dev.twitch.tv (catégorie « Application Integration »), puis colle ici son Client ID et un Client Secret. Ils sont
          chiffrés par le système (DPAPI) et ne quittent jamais le processus principal.
        </p>
        {status && !status.encryption && <Notice tone="danger">Chiffrement système indisponible : enregistrement impossible.</Notice>}
        <label className="field">
          <span>Client ID</span>
          <input value={clientId} onChange={(e) => setClientId(e.target.value)} autoComplete="off" spellCheck={false} />
        </label>
        <label className="field">
          <span>Client Secret</span>
          <input type="password" value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} autoComplete="off" />
        </label>
        {msg && <Notice tone={msg.ok ? 'ok' : 'danger'}>{msg.text}</Notice>}
        <div className="flex justify-end gap-2">
          {status?.configured && <Button onClick={clear}>Supprimer</Button>}
          <Button variant="primary" onClick={save} disabled={busy || !clientId || !clientSecret || status?.encryption === false}>
            {busy ? 'Vérification…' : 'Vérifier et enregistrer'}
          </Button>
        </div>
        </div>
      </Panel>
      <Panel kicker="Module covers" title="Cache local Steam">
        <p className="text-xs leading-relaxed text-dim">
          Les covers sont téléchargées une seule fois depuis le CDN d’images de Steam, sans clé, puis lues depuis le disque : l’app fonctionne hors
          ligne. Les jeux absents de Steam utilisent IGDB si le module est en ligne, sinon un visuel généré.
        </p>
      </Panel>
    </div>
  );
}
