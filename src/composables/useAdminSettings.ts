import { computed } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/composables/useToast";
import { ERROR_TEXT, getErrorMessage } from "@/lib/errors";
import { defaultSiteSettings, type SiteSettings } from "@/composables/useWebsiteSettings";

export type PromoSettings = { title: string; subtitle: string; image: string };
export type DeliverySettings = { zones: string };

type SettingsMap = {
  promo: PromoSettings;
  delivery_zones: DeliverySettings;
  site_settings: SiteSettings;
};

const defaults: SettingsMap = {
  promo: {
    title: "Соберите свой день вкусно",
    subtitle: "Промо-блок для главной страницы и акционных подборок.",
    image: "",
  },
  delivery_zones: { zones: "Центр, Сити, Тверская, МКАД, Промзона" },
  site_settings: defaultSiteSettings,
};

/** Настройки сайта из website_settings: чтение и сохранение по ключу */
export function useAdminSettings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: rows, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-website-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("website_settings")
        .select("setting_key, setting_value")
        .in("setting_key", Object.keys(defaults));
      if (error) throw error;
      return (data ?? []) as Array<{ setting_key: string; setting_value: Record<string, unknown> }>;
    },
  });

  /** Значения из БД поверх значений по умолчанию (пустые поля не затирают) */
  const settings = computed<SettingsMap>(() => {
    const result = structuredClone(defaults);
    for (const row of rows.value ?? []) {
      const key = row.setting_key as keyof SettingsMap;
      if (!(key in result) || !row.setting_value) continue;
      const filled = Object.fromEntries(
        Object.entries(row.setting_value).filter(([, v]) => typeof v === "string" && v),
      );
      Object.assign(result[key], filled);
    }
    return result;
  });

  async function saveSetting<K extends keyof SettingsMap>(
    key: K,
    value: SettingsMap[K],
    successTitle: string,
  ): Promise<void> {
    const { error } = await supabase
      .from("website_settings")
      .upsert({ setting_key: key, setting_value: value }, { onConflict: "setting_key" });

    if (error) {
      toast({ title: ERROR_TEXT.save, description: getErrorMessage(error), variant: "destructive" });
      return;
    }

    queryClient.invalidateQueries({ queryKey: ["admin-website-settings"] });
    queryClient.invalidateQueries({ queryKey: ["website-settings"] });
    toast({ title: successTitle });
  }

  return { settings, defaults, isLoading, isError, refetch, saveSetting };
}
