<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";
import { Phone, MapPin, Instagram, MessageCircle } from "lucide-vue-next";

const { siteSettings } = useWebsiteSettings();
</script>

<template>
  <footer class="bg-card border-t mt-auto">
    <div class="container mx-auto px-4 py-10">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
        <!-- Бренд -->
        <div class="md:col-span-1">
          <div class="flex items-center gap-2 mb-3">
            <div
              class="w-9 h-9 rounded-full bg-dodo-orange flex items-center justify-center"
            >
              <span class="text-white font-bold text-lg leading-none">D</span>
            </div>
            <span class="font-bold text-lg"
              >{{ siteSettings.siteName.split(" ")[0] }}
              <span class="text-dodo-orange">{{
                siteSettings.siteName.split(" ").slice(1).join(" ")
              }}</span></span
            >
          </div>
          <p class="text-sm text-muted-foreground leading-relaxed">
            {{ siteSettings.siteTagline }}
          </p>
          <!-- Соцсети -->
          <div class="flex items-center gap-3 mt-4">
            <a
              href="#"
              class="p-2 rounded-full bg-secondary hover:bg-dodo-orange hover:text-white transition-colors"
            >
              <Instagram class="h-4 w-4" />
            </a>
            <a
              href="#"
              class="p-2 rounded-full bg-secondary hover:bg-dodo-orange hover:text-white transition-colors"
            >
              <MessageCircle class="h-4 w-4" />
            </a>
          </div>
        </div>

        <!-- Меню -->
        <div>
          <h4
            class="font-semibold text-sm mb-4 uppercase tracking-wide text-muted-foreground"
          >
            Меню
          </h4>
          <ul class="space-y-2.5 text-sm">
            <li
              v-for="cat in ['Пиццы', 'Комбо', 'Закуски', 'Напитки', 'Десерты']"
              :key="cat"
            >
              <RouterLink
                :to="`/?category=${cat}`"
                class="text-muted-foreground hover:text-dodo-orange transition-colors"
                >{{ cat }}</RouterLink
              >
            </li>
          </ul>
        </div>

        <!-- Аккаунт -->
        <div>
          <h4
            class="font-semibold text-sm mb-4 uppercase tracking-wide text-muted-foreground"
          >
            Аккаунт
          </h4>
          <ul class="space-y-2.5 text-sm">
            <li>
              <RouterLink
                to="/profile"
                class="text-muted-foreground hover:text-dodo-orange transition-colors"
                >Профиль</RouterLink
              >
            </li>
            <li>
              <RouterLink
                to="/orders"
                class="text-muted-foreground hover:text-dodo-orange transition-colors"
                >Мои заказы</RouterLink
              >
            </li>
            <li>
              <RouterLink
                to="/cart"
                class="text-muted-foreground hover:text-dodo-orange transition-colors"
                >Корзина</RouterLink
              >
            </li>
          </ul>
        </div>

        <!-- Контакты -->
        <div>
          <h4
            class="font-semibold text-sm mb-4 uppercase tracking-wide text-muted-foreground"
          >
            Контакты
          </h4>
          <ul class="space-y-3 text-sm text-muted-foreground">
            <li class="flex items-center gap-2">
              <Phone class="h-4 w-4 text-dodo-orange flex-shrink-0" />
              {{ siteSettings.phone }}
            </li>
            <li class="flex items-center gap-2">
              <MapPin class="h-4 w-4 text-dodo-orange flex-shrink-0" />
              {{ siteSettings.address }}
            </li>
          </ul>
          <div
            class="mt-4 inline-flex items-center gap-1.5 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-medium px-3 py-1.5 rounded-full"
          >
            <span
              class="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"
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
