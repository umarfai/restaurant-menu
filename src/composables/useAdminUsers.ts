import { computed, ref } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import type { User } from "@/types";

export type AdminUser = {
  id: string;
  email: string | null;
  full_name: string;
  phone: string;
  role: User["role"];
  is_blocked: boolean;
  created_at: string;
  orders_count: number;
};

export type RoleFilter = User["role"] | "blocked" | "all";

export const ROLE_LABELS: Record<User["role"], string> = {
  user: "Покупатель",
  admin: "Администратор",
};

/** Пользователи (RPC admin_list_users пускает только админа), поиск, роль и блокировка */
export function useAdminUsers() {
  const queryClient = useQueryClient();

  const { data: users, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_users");
      if (error) throw error;
      return (data ?? []) as AdminUser[];
    },
  });

  const search = ref("");
  const filter = ref<RoleFilter>("all");

  const filteredUsers = computed(() => {
    const q = search.value.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return (users.value ?? []).filter((u) => {
      if (filter.value === "blocked" && !u.is_blocked) return false;
      if ((filter.value === "user" || filter.value === "admin") && u.role !== filter.value)
        return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q) ||
        (digits.length >= 3 && u.phone.includes(digits))
      );
    });
  });

  // Права проверяет функция в БД: только админ и не сам себе
  const updateUser = useMutation({
    mutationFn: async (vars: { id: string; role?: User["role"]; is_blocked?: boolean }) => {
      const { error } = await supabase.rpc("admin_update_user", {
        p_user_id: vars.id,
        p_role: vars.role ?? null,
        p_is_blocked: vars.is_blocked ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  return { users, filteredUsers, isLoading, isError, refetch, search, filter, updateUser };
}
