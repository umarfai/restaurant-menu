import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

/**
 * Убираем non-ISO-8859-1 символы (кириллицу и т.д.) из строки.
 * Браузерный fetch разрешает только ISO-8859-1 в заголовках.
 */
function sanitize(str: string): string {
  return str.replace(/[^\x00-\xFF]/g, "?");
}

/**
 * Извлекает пары [key, value] из любого формата headers,
 * БЕЗ использования конструктора new Headers() — он сам падает на non-ASCII.
 */
function headerEntries(headers: HeadersInit): Array<[string, string]> {
  // Headers instance
  if (headers instanceof Headers) {
    const entries: Array<[string, string]> = [];
    headers.forEach((v, k) => entries.push([k, v]));
    return entries;
  }
  // Array of tuples
  if (Array.isArray(headers)) {
    return headers as Array<[string, string]>;
  }
  // Plain object
  return Object.entries(headers);
}

/**
 * Обёртка над fetch: очищает все заголовки от non-ISO-8859-1 символов
 * ДО передачи в браузерный fetch.
 */
function safeFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  if (init?.headers) {
    const raw = headerEntries(init.headers);
    const cleaned: Array<[string, string]> = raw.map(([k, v]) => [
      sanitize(k),
      sanitize(v),
    ]);
    return fetch(input, { ...init, headers: cleaned });
  }
  return fetch(input, init);
}

// Принудительная очистка битых Supabase-сессий из localStorage
try {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
      const raw = localStorage.getItem(key);
      if (raw && /[^\x00-\xFF]/.test(raw)) {
        console.warn("Removing corrupted Supabase session from localStorage");
        localStorage.removeItem(key);
      }
    }
  }
} catch {
  // ignore
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    headers: {
      "X-Client-Info": "online-shop/1.0.0",
    },
    fetch: safeFetch,
  },
});
