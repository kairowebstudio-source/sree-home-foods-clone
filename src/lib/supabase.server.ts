import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client.
 * Supports the newer secret key as well as the legacy service-role key.
 */
function getSupabaseKey(): string | undefined {
  return (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ROLE_KEY
  );
}

export function supabaseAdmin(): SupabaseClient {
  const url = process.env["SUPABASE_URL"]?.trim() || "https://ahwbkbekcvbaoyhuixxt.supabase.co";

  const key = getSupabaseKey();

  if (!key) {
    throw new Error("Missing Supabase server key. Set SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY in Vercel.");
  }

  // A publishable/anon key cannot be used for trusted server-side order writes.
  if (key.startsWith("sb_publishable_")) {
    throw new Error("The Supabase server key is a publishable key. Use the Secret key (sb_secret_...) in SUPABASE_SECRET_KEY, or the legacy service_role key.");
  }

  return createClient(url, key, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((value, name) => headers.set(name, value));
        }
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/** Returns true when the deployed Supabase server environment is configured. */
export function supabaseEnabled(): boolean {
  return Boolean(getSupabaseKey());
}
