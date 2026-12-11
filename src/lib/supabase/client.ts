import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** False until .env.local is filled in — the app then runs on in-memory demo data. */
export const isConfigured = Boolean(url && key);

let instance: SupabaseClient | null = null;
export function getClient(): SupabaseClient | null {
  if (!isConfigured) return null;
  if (!instance) instance = createBrowserClient(url as string, key as string);
  return instance;
}
