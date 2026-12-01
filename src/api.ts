interface BridgeApi {
  invoke: <T = unknown>(channel: string, ...args: unknown[]) => Promise<T>;
}

declare global {
  interface Window {
    api: BridgeApi;
  }
}

export const api = window.api;
