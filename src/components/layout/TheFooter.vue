<script setup lang="ts">
import { RouterLink } from "vue-router";
import BrandLogo from "@/components/layout/BrandLogo.vue";
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";
import SocialIcon from "@/components/layout/SocialIcon.vue";
import { buildSocialLinks } from "@/lib/socialLinks";
import { computed } from "vue";
import { Phone, MapPin } from "lucide-vue-next";

const { siteSettings } = useWebsiteSettings();
const socialLinks = computed(() => buildSocialLinks(siteSettings.value));
</script>

<template>
  <footer class="bg-card border-t mt-auto">
    <div class="container mx-auto px-4 py-10">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
        <!-- Бренд -->
        <div class="md:col-span-1">
          <BrandLogo class="mb-3" />
          <p class="text-sm text-muted-foreground leading-relaxed">
            {{ siteSettings.siteTagline }}
          </p>
          <!-- Соцсети: только заполненные в Админка → Настройки -->
          <ul
            v-if="socialLinks.length"
            class="flex items-center gap-3 mt-4"
            data-testid="footer-social"
          >
            <li v-for="link in socialLinks" :key="link.key">
              <a
                :href="link.href"
                target="_blank"
                rel="noopener"
                :aria-label="link.label"
                class="flex h-11 w-11 items-center justify-center rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                <SocialIcon :name="link.key" />
              </a>
            </li>
          </ul>
        </div>

        <!-- Меню -->
        <div>
          <h2
            class="font-sans font-semibold text-sm mb-4 uppercase tracking-wide text-muted-foreground"
          >
            Меню
          </h2>
          <ul class="space-y-2.5 text-sm">
            <li v-for="cat in ['Пиццы', 'Комбо', 'Закуски', 'Напитки', 'Десерты']" :key="cat">
              <RouterLink
                :to="`/?category=${cat}`"
                class="text-muted-foreground hover:text-primary-strong transition-colors"
                >{{ cat }}</RouterLink
              >
            </li>
          </ul>
        </div>

        <!-- Аккаунт -->
        <div>
          <h2
            class="font-sans font-semibold text-sm mb-4 uppercase tracking-wide text-muted-foreground"
          >
            Аккаунт
          </h2>
          <ul class="space-y-2.5 text-sm">
            <li>
              <RouterLink
                to="/profile"
                class="text-muted-foreground hover:text-primary-strong transition-colors"
                >Профиль</RouterLink
              >
            </li>
            <li>
              <RouterLink
                to="/orders"
                class="text-muted-foreground hover:text-primary-strong transition-colors"
                >Мои заказы</RouterLink
              >
            </li>
            <li>
              <RouterLink
                to="/cart"
                class="text-muted-foreground hover:text-primary-strong transition-colors"
                >Корзина</RouterLink
              >
            </li>
          </ul>
        </div>

        <!-- Контакты -->
        <div>
          <h2
            class="font-sans font-semibold text-sm mb-4 uppercase tracking-wide text-muted-foreground"
          >
            Контакты
          </h2>
          <ul class="space-y-3 text-sm text-muted-foreground">
            <li class="flex items-center gap-2">
              <Phone class="h-4 w-4 text-primary-strong flex-shrink-0" aria-hidden="true" />
              {{ siteSettings.phone }}
            </li>
            <li class="flex items-center gap-2">
              <MapPin class="h-4 w-4 text-primary-strong flex-shrink-0" aria-hidden="true" />
              {{ siteSettings.address }}
            </li>
          </ul>
          <div
            class="mt-4 inline-flex items-center gap-1.5 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-400 text-xs font-medium px-3 py-1.5 rounded-full"
          >
            <span
              class="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"
              aria-hidden="true"
            ></span>
            Принимаем заказы 24/7
          </div>
        </div>
      </div>

      <div
        class="mt-10 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground"
      >
        <span>© 2025 {{ siteSettings.siteName }}. Все права защищены.</span>
        <span>{{ siteSettings.deliveryLine }}</span>
      </div>
    </div>
  </footer>
</template>
