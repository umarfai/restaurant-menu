<script setup lang="ts">
import { RouterLink, useRouter } from "vue-router";
import { useAuth } from "@/composables/useAuth";
import { useCartStore } from "@/stores/cart";
import { useThemeStore } from "@/stores/theme";
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";
import Button from "@/components/ui/Button.vue";
import {
  ShoppingCart,
  User,
  LogOut,
  Sun,
  Moon,
  ShieldCheck,
  Phone,
  MapPin,
  ChevronDown,
  MoreHorizontal,
} from "lucide-vue-next";
import { ref } from "vue";

const { user, isAuthenticated, isAdmin, logout } = useAuth();
const cart = useCartStore();
const theme = useThemeStore();
const router = useRouter();
const mobileMenuOpen = ref(false);
const cartBounce = ref(false);
const showCategoryMenu = ref(false);
const { siteSettings } = useWebsiteSettings();
const categoryItems = ["Пиццы", "Комбо", "Закуски", "Напитки", "Десерты"];
const compactCategories = categoryItems.slice(0, 3);
const overflowCategories = categoryItems.slice(3);

function toggleMenu(): void {
  mobileMenuOpen.value = !mobileMenuOpen.value;
}

function toggleCategoryMenu(): void {
  showCategoryMenu.value = !showCategoryMenu.value;
}

function closeCategoryMenu(): void {
  showCategoryMenu.value = false;
}

async function handleLogout(): Promise<void> {
  await logout();
  mobileMenuOpen.value = false;
}

// Прыжок иконки корзины при добавлении
function triggerCartBounce(): void {
  cartBounce.value = true;
  setTimeout(() => (cartBounce.value = false), 400);
}
</script>

<template>
  <!-- Верхняя полоска — доставка/телефон (как у Dodo) -->
  <div class="bg-dodo-orange text-white text-xs py-1.5 hidden md:block">
    <div class="container mx-auto px-4 flex items-center justify-between">
      <div class="flex items-center gap-4">
        <span class="flex items-center gap-1">
          <Phone class="h-3 w-3" />
          {{ siteSettings.phone }}
        </span>
        <span class="opacity-60">|</span>
        <span>{{ siteSettings.deliveryLine }}</span>
      </div>
      <span class="flex items-center gap-1">
        <MapPin class="h-3 w-3" />
        {{ siteSettings.region }}
      </span>
    </div>
  </div>

  <!-- Основной хедер -->
  <header class="sticky top-0 z-40 w-full bg-card shadow-header">
    <div class="container mx-auto px-4 flex h-16 items-center gap-4">
      <!-- Логотип -->
      <RouterLink to="/" class="flex-shrink-0 flex items-center gap-2">
        <div
          class="w-9 h-9 rounded-full bg-dodo-orange flex items-center justify-center"
        >
          <span class="text-white font-bold text-lg leading-none">D</span>
        </div>
        <span class="font-bold text-lg tracking-tight hidden sm:block">
          {{ siteSettings.siteName.split(" ")[0] }}
          <span class="text-dodo-orange">{{
            siteSettings.siteName.split(" ").slice(1).join(" ")
          }}</span>
        </span>
      </RouterLink>

      <!-- Город / Адрес (как у Dodo) -->
      <button
        class="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border hover:bg-secondary transition-colors text-sm font-medium text-muted-foreground"
      >
        <MapPin class="h-4 w-4 text-dodo-orange" />
        {{ siteSettings.region }}
        <ChevronDown class="h-3.5 w-3.5" />
      </button>

      <!-- Категории (горизонтальный скролл) -->
      <nav
        class="hidden md:flex items-center gap-1 flex-1 overflow-x-auto scrollbar-none"
      >
        <RouterLink
          to="/?category=Пиццы"
          class="flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors hover:bg-secondary"
          active-class="bg-secondary !text-foreground font-semibold"
          >Пиццы</RouterLink
        >
        <RouterLink
          to="/?category=Комбо"
          class="flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors hover:bg-secondary"
          active-class="bg-secondary !text-foreground font-semibold"
          >Комбо</RouterLink
        >
        <RouterLink
          to="/?category=Закуски"
          class="flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors hover:bg-secondary"
          active-class="bg-secondary !text-foreground font-semibold"
          >Закуски</RouterLink
        >
        <RouterLink
          to="/?category=Напитки"
          class="flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors hover:bg-secondary"
          active-class="bg-secondary !text-foreground font-semibold"
          >Напитки</RouterLink
        >
        <RouterLink
          to="/?category=Десерты"
          class="flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors hover:bg-secondary"
          active-class="bg-secondary !text-foreground font-semibold"
          >Десерты</RouterLink
        >
      </nav>

      <!-- Правая часть -->
      <div class="flex items-center gap-2 ml-auto">
        <!-- Тема -->
        <button
          class="p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
          @click="theme.toggle()"
        >
          <Sun v-if="theme.isDark" class="h-5 w-5" />
          <Moon v-else class="h-5 w-5" />
        </button>

        <!-- Профиль -->
        <template v-if="isAuthenticated">
          <RouterLink to="/profile">
            <button
              class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-secondary transition-colors text-sm font-medium"
            >
              <div
                class="w-7 h-7 rounded-full bg-dodo-orange text-white flex items-center justify-center text-xs font-bold"
              >
                {{ user?.full_name?.[0]?.toUpperCase() || "U" }}
              </div>
              <span class="hidden lg:block">{{
                user?.full_name || "Профиль"
              }}</span>
            </button>
          </RouterLink>

          <!-- Кнопка выхода -->
          <button
            class="hidden md:flex p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
            title="Выйти"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" />
          </button>
        </template>
        <template v-else>
          <RouterLink to="/auth/login" class="hidden md:block">
            <button
              class="flex items-center gap-2 px-4 py-2 rounded-full hover:bg-secondary transition-colors text-sm font-medium"
            >
              <User class="h-4 w-4" />
              Войти
            </button>
          </RouterLink>
        </template>

        <!-- Админ -->
        <RouterLink v-if="isAdmin" to="/admin" class="hidden md:block">
          <button
            class="p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
            title="Админ"
          >
            <ShieldCheck class="h-5 w-5 text-dodo-orange" />
          </button>
        </RouterLink>

        <!-- Корзина — главная кнопка (Dodo-стиль) -->
        <RouterLink to="/cart">
          <button
            class="relative flex items-center gap-2 bg-dodo-orange hover:bg-dodo-orange-hover text-white font-semibold text-sm px-4 py-2.5 rounded-full transition-all duration-200 active:scale-95"
            :class="{ 'animate-cart-bounce': cartBounce }"
          >
            <ShoppingCart class="h-5 w-5" />
            <span class="hidden sm:block">Корзина</span>
            <span
              v-if="cart.count > 0"
              class="flex items-center justify-center bg-white text-dodo-orange text-xs font-bold rounded-full h-5 min-w-5 px-1 leading-none"
            >
              {{ cart.count }}
            </span>
          </button>
        </RouterLink>

        <!-- Мобильное меню -->
        <button
          class="flex md:hidden p-2 rounded-full hover:bg-secondary transition-colors"
          @click="toggleMenu"
        >
          <span class="sr-only">Меню</span>
          <div class="flex flex-col gap-1.5 w-5">
            <span
              class="block h-0.5 bg-foreground rounded transition-all"
              :class="mobileMenuOpen ? 'rotate-45 translate-y-2' : ''"
            />
            <span
              class="block h-0.5 bg-foreground rounded transition-all"
              :class="mobileMenuOpen ? 'opacity-0' : ''"
            />
            <span
              class="block h-0.5 bg-foreground rounded transition-all"
              :class="mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''"
            />
          </div>
        </button>
      </div>
    </div>

    <!-- Компактная навигация по категориям для телефонов и планшетов -->
    <div
      class="flex lg:hidden items-center gap-1 px-4 pb-2 overflow-x-auto scrollbar-none relative"
    >
      <RouterLink
        v-for="cat in compactCategories"
        :key="cat"
        :to="`/?category=${cat}`"
        class="flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium bg-secondary transition-colors hover:bg-border"
        active-class="!bg-dodo-orange text-white"
        >{{ cat }}</RouterLink
      >

      <div v-if="overflowCategories.length" class="relative flex-shrink-0">
        <button
          class="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium transition-colors hover:bg-border"
          @click="toggleCategoryMenu"
        >
          <MoreHorizontal class="h-3.5 w-3.5" />
          Ещё
        </button>

        <div
          v-if="showCategoryMenu"
          class="absolute left-0 top-full z-50 mt-2 w-40 rounded-xl border border-border bg-card p-2 shadow-lg"
        >
          <RouterLink
            v-for="cat in overflowCategories"
            :key="cat"
            :to="`/?category=${cat}`"
            class="flex items-center rounded-lg px-3 py-2 text-sm transition-colors hover:bg-secondary"
            active-class="!bg-dodo-orange !text-white"
            @click="closeCategoryMenu"
          >
            {{ cat }}
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- Мобильное меню (разворачивается) -->
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      leave-active-class="transition-all duration-150 ease-in"
      enter-from-class="opacity-0 -translate-y-2"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="mobileMenuOpen"
        class="md:hidden border-t bg-card p-4 space-y-1"
      >
        <div
          class="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
        >
          Категории
        </div>
        <RouterLink
          v-for="cat in categoryItems"
          :key="cat"
          :to="`/?category=${cat}`"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium"
          @click="mobileMenuOpen = false"
        >
          {{ cat }}
        </RouterLink>

        <template v-if="isAuthenticated">
          <RouterLink
            to="/profile"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary"
            @click="mobileMenuOpen = false"
          >
            <div
              class="w-7 h-7 rounded-full bg-dodo-orange text-white flex items-center justify-center text-xs font-bold"
            >
              {{ user?.full_name?.[0]?.toUpperCase() || "U" }}
            </div>
            <span class="text-sm font-medium">{{
              user?.full_name || "Профиль"
            }}</span>
          </RouterLink>
          <button
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm text-muted-foreground"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" />
            Выйти
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/auth/login"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium"
            @click="mobileMenuOpen = false"
          >
            <User class="h-4 w-4" />
            Войти в аккаунт
          </RouterLink>
        </template>
        <RouterLink
          v-if="isAdmin"
          to="/admin"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium text-dodo-orange"
          @click="mobileMenuOpen = false"
        >
          <ShieldCheck class="h-4 w-4" />
          Админ-панель
        </RouterLink>
      </div>
    </Transition>
  </header>
</template>
