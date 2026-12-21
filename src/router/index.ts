import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import { supabase } from "@/lib/supabaseClient";
import { getCachedUser } from "@/composables/useAuth";
import { setPageMeta, SITE_DESCRIPTION } from "@/lib/seo";
// Входные страницы (главная, товар) и общий layout — в основном чанке:
// первый экран без лишнего шага загрузки
import DefaultLayout from "@/layouts/DefaultLayout.vue";
import HomeView from "@/views/HomeView.vue";
import ProductDetailView from "@/views/ProductDetailView.vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    requiresAdmin?: boolean;
    /** Заголовок вкладки без названия сайта (SEO, src/lib/seo.ts) */
    title?: string;
    description?: string;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: DefaultLayout,
    children: [
      {
        path: "",
        name: "home",
        component: HomeView,
        meta: { description: SITE_DESCRIPTION },
        // Товар — окно поверх меню (как у Dodo): за ним видна главная
        children: [
          {
            path: "product/:id",
            name: "product",
            component: ProductDetailView,
            meta: { title: "Товар" },
          },
          // Корзина — панель справа поверх меню (как у Dodo)
          {
            path: "cart",
            name: "cart",
            component: () => import("@/views/CartView.vue"),
            meta: { title: "Корзина", description: "Ваша корзина в пиццерии «Печь & Сыр»: проверьте заказ и перейдите к оформлению." },
          },
        ],
      },
      {
        path: "wishlist",
        name: "wishlist",
        component: () => import("@/views/WishlistView.vue"),
        meta: { requiresAuth: true, title: "Избранное" },
      },
      {
        path: "checkout",
        name: "checkout",
        component: () => import("@/views/CheckoutView.vue"),
        meta: { requiresAuth: true, title: "Оформление заказа" },
      },
      {
        path: "profile",
        name: "profile",
        component: () => import("@/views/ProfileView.vue"),
        meta: { requiresAuth: true, title: "Профиль" },
      },
      {
        path: "orders",
        name: "orders",
        component: () => import("@/views/OrdersView.vue"),
        meta: { requiresAuth: true, title: "Мои заказы" },
      },
      {
        path: "admin",
        component: () => import("@/layouts/AdminLayout.vue"),
        meta: { requiresAuth: true, requiresAdmin: true },
        children: [
          { path: "", name: "admin", redirect: { name: "admin-catalog" } },
          {
            path: "catalog",
            name: "admin-catalog",
            component: () => import("@/views/admin/AdminCatalogView.vue"),
            meta: { title: "Админка: каталог" },
          },
          {
            path: "orders",
            name: "admin-orders",
            component: () => import("@/views/admin/AdminOrdersView.vue"),
            meta: { title: "Админка: заказы" },
          },
          {
            path: "users",
            name: "admin-users",
            component: () => import("@/views/admin/AdminUsersView.vue"),
            meta: { title: "Админка: пользователи" },
          },
          {
            path: "analytics",
            name: "admin-analytics",
            component: () => import("@/views/admin/AdminAnalyticsView.vue"),
            meta: { title: "Админка: аналитика" },
          },
          {
            path: "content",
            name: "admin-content",
            component: () => import("@/views/admin/AdminContentView.vue"),
            meta: { title: "Админка: контент" },
          },
          {
            path: "settings",
            name: "admin-settings",
            component: () => import("@/views/admin/AdminSettingsView.vue"),
            meta: { title: "Админка: настройки" },
          },
        ],
      },
    ],
  },
  {
    path: "/auth",
    component: () => import("@/layouts/AuthLayout.vue"),
    children: [
      {
        path: "login",
        name: "login",
        component: () => import("@/views/LoginView.vue"),
        meta: { title: "Вход", description: "Войдите в аккаунт пиццерии «Печь & Сыр», чтобы оформлять и отслеживать заказы." },
      },
      {
        path: "register",
        name: "register",
        component: () => import("@/views/RegisterView.vue"),
        meta: { title: "Регистрация", description: "Создайте аккаунт в пиццерии «Печь & Сыр»: заказы, избранное и сохранённый адрес." },
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from) {
    // Якорь (#search) — прокрутку делает сама страница после отрисовки
    if (to.hash) return false;
    // Открытие и закрытие окон поверх меню (товар, корзина) — меню остаётся на месте
    const overlays = ["product", "cart"];
    const isOverlay = (name: unknown) => overlays.includes(String(name ?? ""));
    if (isOverlay(to.name) || (isOverlay(from.name) && to.name === "home")) return false;
    // Смена категории или поиска (меняется только ?query) — экран остаётся на месте
    if (to.path === from.path) return false;
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  // Публичные страницы не ждут сессию: запросы каталога стартуют раньше
  if (!to.meta.requiresAuth && !to.meta.requiresAdmin) return;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (to.meta.requiresAuth && !session) {
    return { name: "login", query: { redirect: to.fullPath } };
  }

  if (to.meta.requiresAdmin && session) {
    // Роль из уже загруженного профиля, иначе — запрос. Это только для UI:
    // настоящая проверка прав — в БД (RLS)
    const cached = getCachedUser();
    let role = cached?.id === session.user.id ? cached.role : undefined;
    if (!role) {
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .single();
      role = data?.role;
    }
    if (role !== "admin") {
      return { name: "home" };
    }
  }
});

// Заголовок и описание по маршруту; товар уточняет их сам по данным товара
router.afterEach((to) => {
  setPageMeta({ title: to.meta.title, description: to.meta.description });
});

export default router;
