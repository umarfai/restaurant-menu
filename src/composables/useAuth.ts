import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import { supabase } from "@/lib/supabaseClient";
import type { User } from "@/types";

const currentUser = ref<User | null>(null);
const loading = ref(true);
let initialized = false;

/** Профиль из памяти (для защиты маршрутов без лишнего запроса). null — ещё не загружен. */
export function getCachedUser(): User | null {
  return currentUser.value;
}

export function useAuth() {
  const router = useRouter();
  const isAuthenticated = computed(() => !!currentUser.value);
  const isAdmin = computed(() => currentUser.value?.role === "admin");

  async function fetchProfile(userId: string, email: string): Promise<void> {
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();

    if (data) {
      currentUser.value = {
        id: data.id,
        email,
        full_name: data.full_name,
        role: data.role,
        is_blocked: data.is_blocked ?? false,
        phone: data.phone ?? "",
        address: data.address ?? "",
        avatar_url: data.avatar_url,
        created_at: data.created_at,
      };
    }
  }

  async function init(): Promise<void> {
    if (initialized) return;
    initialized = true;
    loading.value = true;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      await fetchProfile(session.user.id, session.user.email ?? "");
    }
    loading.value = false;

    // Колбэк синхронный и ничего не ждёт: Supabase вызывает его под своей
    // блокировкой, и вызов supabase внутри (запрос, getUser) ждал бы сам себя —
    // авторизация зависала после возврата на вкладку (SIGNED_IN при фокусе).
    // Профиль грузим уже после события и только если сменился пользователь.
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        const { id, email } = session.user;
        if (currentUser.value?.id === id) return;
        setTimeout(() => void fetchProfile(id, email ?? ""), 0);
      } else if (event === "SIGNED_OUT") {
        currentUser.value = null;
      }
    });
  }

  async function login(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  }

  async function register(email: string, password: string, fullName: string): Promise<void> {
    // Сначала разлогиниваемся, чтобы убрать битую сессию из памяти SDK
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // ignore
    }

    // signUp без метаданных — чтобы кириллица не попала в HTTP-заголовки
    const { data: signUpData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin + "/auth/login",
      },
    });
    if (error) throw error;

    // Сохраняем кириллическое имя через REST API (POST body, не headers)
    if (signUpData.user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: signUpData.user.id, full_name: fullName });
      if (profileError) {
        console.warn("Profile upsert deferred:", profileError.message);
      }
    }
  }

  async function logout(): Promise<void> {
    await supabase.auth.signOut();
    currentUser.value = null;
    router.push({ name: "home" });
  }

  async function updateProfile(
    data: Partial<Pick<User, "full_name" | "phone" | "address">>,
  ): Promise<void> {
    if (!currentUser.value) return;
    const { error } = await supabase.from("profiles").update(data).eq("id", currentUser.value.id);
    if (error) throw error;
    if (currentUser.value) Object.assign(currentUser.value, data);
  }

  return {
    user: currentUser,
    loading,
    isAuthenticated,
    isAdmin,
    init,
    login,
    register,
    logout,
    updateProfile,
  };
}
