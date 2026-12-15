import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";

export type AdminProfile = {
  id: string;
  email?: string;
  role?: string;
  full_name?: string;
};

/** Профили пользователей */
export function useAdminUsers() {
  const { data: users, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*");
      if (error) throw error;
      return data as AdminProfile[];
    },
  });

  return { users, isLoading, isError, refetch };
}
