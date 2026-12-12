import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";

export type SiteSettings = {
  siteName: string;
  phone: string;
  region: string;
  address: string;
  deliveryLine: string;
  siteTagline: string;
};

const defaultSiteSettings: SiteSettings = {
  siteName: "Dodo Pizza",
  phone: "+7 (800) 700-90-10",
  region: "Астана",
  address: "Астана, пр. Республики 12",
  deliveryLine: "60 минут или пицца бесплатно",
  siteTagline: "Горячая пицца за 60 минут или следующая бесплатно — обещаем!",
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
  });

  const siteSettings = computed<SiteSettings>(() => {
    const payload = settingsData.value?.setting_value as
      | Partial<SiteSettings>
      | undefined;
    return {
      ...defaultSiteSettings,
      ...payload,
    };
  });

  return {
    siteSettings,
  };
}
