<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Input from "@/components/ui/Input.vue";
import Textarea from "@/components/ui/Textarea.vue";
import { useAdminSettings, type DeliverySettings } from "@/composables/useAdminSettings";
import type { SiteSettings } from "@/composables/useWebsiteSettings";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { MapPinned, Pencil } from "lucide-vue-next";
import { normalizeSocial, socialSchema, type SocialSettings } from "@/lib/socialLinks";

const { settings, defaults, isLoading, isError, refetch, saveSetting } = useAdminSettings();

const delivery = reactive<DeliverySettings>({ ...settings.value.delivery_zones });
const site = reactive<SiteSettings>({ ...settings.value.site_settings });

watch(
  () => settings.value,
  (value) => {
    Object.assign(delivery, value.delivery_zones);
    Object.assign(site, value.site_settings);
  },
);

const siteFields: Array<{ key: Exclude<keyof SiteSettings, keyof SocialSettings>; label: string }> =
  [
    { key: "siteName", label: "Название сайта" },
    { key: "phone", label: "Телефон" },
    { key: "region", label: "Регион" },
    { key: "address", label: "Адрес" },
    { key: "deliveryLine", label: "Строка доставки" },
  ];

const socialFields: Array<{ key: keyof SocialSettings; label: string; placeholder: string }> = [
  { key: "whatsapp", label: "WhatsApp", placeholder: "+77011234567" },
  { key: "telegram", label: "Telegram", placeholder: "pech_i_syr" },
  { key: "instagram", label: "Instagram", placeholder: "pech.i.syr" },
];

const socialErrors = ref<Partial<Record<keyof SocialSettings, string>>>({});

function saveSite(): void {
  // Соцсети: пустое поле — иконка скрыта, заполненное проверяем по формату
  const social = normalizeSocial(site);
  const parsed = socialSchema.safeParse(social);
  socialErrors.value = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      socialErrors.value[issue.path[0] as keyof SocialSettings] = issue.message;
    }
    return;
  }

  // Остальные поля: пустое — берём значение по умолчанию
  const value = { ...parsed.data } as SiteSettings;
  for (const f of siteFields) {
    value[f.key] = site[f.key].trim() || defaults.site_settings[f.key];
  }
  value.siteTagline = site.siteTagline.trim() || defaults.site_settings.siteTagline;
  Object.assign(site, parsed.data);
  saveSetting("site_settings", value, "Настройки сайта сохранены");
}
</script>

<template>
  <div v-if="isLoading" class="space-y-4">
    <Skeleton class="h-40 w-full" />
    <Skeleton class="h-72 w-full" />
  </div>
  <StateMessage
    v-else-if="isError"
    variant="error"
    title="Не удалось загрузить настройки"
    @retry="refetch()"
  />
  <div v-else class="space-y-6">
    <section class="space-y-3">
      <h2 class="text-lg font-bold">Зоны доставки</h2>
      <Card class="space-y-4 p-4">
        <div class="space-y-2">
          <label class="text-sm font-medium" for="delivery-zones">Список зон</label>
          <Textarea
            id="delivery-zones"
            v-model="delivery.zones"
            placeholder="Центр, Сити, МКАД..."
          />
        </div>
        <Button @click="saveSetting('delivery_zones', { ...delivery }, 'Зоны доставки сохранены')">
          <MapPinned class="mr-2 h-4 w-4" />
          Сохранить зоны
        </Button>
      </Card>
    </section>

    <section class="space-y-3">
      <h2 class="text-lg font-bold">Общие настройки сайта</h2>
      <Card class="space-y-4 p-4">
        <div class="grid gap-4 md:grid-cols-2">
          <div v-for="f in siteFields" :key="f.key" class="space-y-2">
            <label class="text-sm font-medium" :for="`site-${f.key}`">{{ f.label }}</label>
            <Input
              :id="`site-${f.key}`"
              v-model="site[f.key]"
              :placeholder="defaults.site_settings[f.key]"
            />
          </div>
          <div class="space-y-2 md:col-span-2">
            <label class="text-sm font-medium" for="site-tagline">Подзаголовок/описание</label>
            <Textarea
              id="site-tagline"
              v-model="site.siteTagline"
              placeholder="Описание сайта для футера"
            />
          </div>
        </div>
        <h3 class="pt-2 font-semibold">Мессенджеры и соцсети</h3>
        <p class="text-sm text-muted-foreground">
          Иконки в подвале сайта. Пустое поле — иконка скрыта.
        </p>
        <div class="grid gap-4 md:grid-cols-3">
          <div v-for="f in socialFields" :key="f.key" class="space-y-2">
            <label class="text-sm font-medium" :for="`site-${f.key}`">{{ f.label }}</label>
            <Input
              :id="`site-${f.key}`"
              v-model="site[f.key]"
              :placeholder="f.placeholder"
              :aria-invalid="socialErrors[f.key] ? 'true' : undefined"
              :aria-describedby="socialErrors[f.key] ? `site-${f.key}-error` : undefined"
            />
            <p
              v-if="socialErrors[f.key]"
              :id="`site-${f.key}-error`"
              class="text-xs text-destructive"
            >
              {{ socialErrors[f.key] }}
            </p>
          </div>
        </div>
        <Button @click="saveSite">
          <Pencil class="mr-2 h-4 w-4" />
          Сохранить настройки сайта
        </Button>
      </Card>
    </section>
  </div>
</template>
