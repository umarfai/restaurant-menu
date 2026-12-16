import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { CATALOG_STALE_TIME } from "@/composables/useProducts";
import type { SocialSettings } from "@/lib/socialLinks";

export type SiteSettings = {
  siteName: string;
  phone: string;
  region: string;
  address: string;
  deliveryLine: string;
  siteTagline: string;
} & SocialSettings;

export const defaultSiteSettings: SiteSettings = {
  siteName: "Печь & Сыр",
  phone: "+7 (800) 700-90-10",
  region: "Астана",
  address: "Астана, пр. Республики 12",
  deliveryLine: "60 минут или пицца бесплатно",
  siteTagline: "Горячая пицца за 60 минут или следующая бесплатно — обещаем!",
  // Пусто — иконка в подвале скрыта (UX-5)
  whatsapp: "",
  telegram: "",
  instagram: "",
};

export function useWebsiteSettings() {
  const { data: settingsData } = useQuery({
    queryKey: ["website-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("website_settings")
        .select("setting_key, setting_value")
        .in("setting_key", ["site_settings"])
        .maybeSingle();

      if (error) throw error;
      return data as {
        setting_key: string;
        setting_value: Partial<SiteSettings>;
      } | null;
    },
    staleTime: CATALOG_STALE_TIME,
  });

  const siteSettings = computed<SiteSettings>(() => {
    const payload = settingsData.value?.setting_value as Partial<SiteSettings> | undefined;
    return {
      ...defaultSiteSettings,
      ...payload,
    };
  });

  return {
    siteSettings,
  };
}
