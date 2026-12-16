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

const REST_PREFIX = `${supabaseUrl}/rest/v1/`;

declare global {
  interface Window {
    /** Заготовленный в index.html запрос первого экрана */
    __restPrefetch?: { url: string; at: number; response: Promise<Response> };
  }
}

/**
 * Ответ на запрос, уже начатый скриптом в index.html (тот же адрес, не старше
 * 10 с). Используется один раз; если заготовка не удалась — null.
 */
function takePrefetched(url: string): Promise<Response> | null {
  const prefetch = window.__restPrefetch;
  if (!prefetch || prefetch.url !== url) return null;
  window.__restPrefetch = undefined;
  if (Date.now() - prefetch.at > 10_000) return null;
  return prefetch.response;
}
/** Заголовки supabase-js, которые для анонимного GET можно не отправлять */
const ANON_HEADERS = new Set(["apikey", "authorization", "x-client-info", "content-type"]);

/**
 * Анонимный GET к REST (гость, без сессии) превращаем в «простой» запрос:
 * ключ — в адрес (?apikey=), свои заголовки убираем. Тогда браузеру не нужен
 * CORS-preflight — минус один круг до сервера на каждый запрос каталога.
 * Возвращает null, если запрос не подходит (есть сессия, фильтры Prefer и т.п.).
 */
function toSimpleRequest(
  url: string,
  headers: Array<[string, string]>,
): [string, Array<[string, string]>] | null {
  const kept: Array<[string, string]> = [];
  for (const [name, value] of headers) {
    const key = name.toLowerCase();
    if (key === "authorization" && value !== `Bearer ${supabaseAnonKey}`) return null;
    if (key === "accept-profile" && value !== "public") return null;
    if (key === "accept") kept.push([name, value]);
    else if (!ANON_HEADERS.has(key) && key !== "accept-profile") return null;
  }
  const simple = new URL(url);
  simple.searchParams.set("apikey", supabaseAnonKey);
  return [simple.toString(), kept];
}

/**
 * Обёртка над fetch: очищает все заголовки от non-ISO-8859-1 символов
 * ДО передачи в браузерный fetch.
 */
async function safeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!init?.headers) return fetch(input, init);

  const raw = headerEntries(init.headers);
  const cleaned: Array<[string, string]> = raw.map(([k, v]) => [sanitize(k), sanitize(v)]);

  const url = typeof input === "string" ? input : input instanceof URL ? input.href : null;
  const method = (init.method ?? "GET").toUpperCase();
  const simple =
    url?.startsWith(REST_PREFIX) && method === "GET" ? toSimpleRequest(url, cleaned) : null;
  if (simple) {
    const accept = simple[1].find(([k]) => k.toLowerCase() === "accept")?.[1] ?? "";
    const prefetched = accept.includes("vnd.pgrst") ? null : takePrefetched(url!);
    const res = prefetched
      ? await prefetched.catch(() => fetch(simple[0], { ...init, headers: simple[1] }))
      : await fetch(simple[0], { ...init, headers: simple[1] });
    // Если шлюз не принял ключ из адреса — обычный запрос
    if (res.status !== 401) return res;
  }
  return fetch(input, { ...init, headers: cleaned });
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
