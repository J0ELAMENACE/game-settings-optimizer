const { contextBridge, ipcRenderer } = require('electron');

const ALLOWED = new Set([
  'app:ping',
  'hw:detect',
  'configs:list',
  'configs:create',
  'configs:update',
  'configs:delete',
  'configs:export',
  'configs:import',
  'settings:igdbStatus',
  'settings:igdbSave',
  'settings:igdbClear',
  'games:search',
  'games:get',
  'reco:create',
  'reco:get',
  'reco:preview',
  'reco:compute',
  'reco:history',
  'reco:delete',
  'feedback:create',
  'feedback:list',
]);

contextBridge.exposeInMainWorld('api', {
  invoke: (channel, ...args) => {
    if (!ALLOWED.has(channel)) return Promise.reject(new Error(`Canal IPC refusé: ${channel}`));
    return ipcRenderer.invoke(channel, ...args);
  },
});
