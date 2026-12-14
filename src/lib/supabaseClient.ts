import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawAnonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

const isPlaceholder = (value: string) =>
  !value ||
  value.startsWith('YOUR_') ||
  value.startsWith('MY_') ||
  value.includes('your-project-ref');

const configured = !isPlaceholder(rawUrl) && !isPlaceholder(rawAnonKey);

export function isBackendConfigured(): boolean {
  return configured;
}

export const supabase: SupabaseClient | null = configured
  ? createClient(rawUrl, rawAnonKey)
  : null;
