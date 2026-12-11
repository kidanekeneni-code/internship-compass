import { isBackendConfigured } from './supabaseClient';

export const BACKEND_STATUS_MESSAGES = {
  connected: 'Backend connected',
  demo: 'Demo mode — backend not connected yet. Data is saved only in this browser.',
} as const;

export interface BackendStatus {
  connected: boolean;
  label: string;
}

export function getBackendStatus(): BackendStatus {
  const connected = isBackendConfigured();
  return {
    connected,
    label: connected ? BACKEND_STATUS_MESSAGES.connected : BACKEND_STATUS_MESSAGES.demo,
  };
}
