import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import { supabase } from "@/lib/supabaseClient";
// Входные страницы (главная, товар) и общий layout — в основном чанке:
// первый экран без лишнего шага загрузки
import DefaultLayout from "@/layouts/DefaultLayout.vue";
import HomeView from "@/views/HomeView.vue";
import ProductDetailView from "@/views/ProductDetailView.vue";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: DefaultLayout,
    children: [
      {
        path: "",
        name: "home",
        component: HomeView,
      },
      {
        path: "product/:id",
        name: "product",
        component: ProductDetailView,
        props: true,
      },
      {
        path: "cart",
        name: "cart",
        component: () => import("@/views/CartView.vue"),
      },
      {
        path: "wishlist",
        name: "wishlist",
        component: () => import("@/views/WishlistView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "checkout",
        name: "checkout",
        component: () => import("@/views/CheckoutView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "profile",
        name: "profile",
        component: () => import("@/views/ProfileView.vue"),
        meta: { requiresAuth: true },
      },
      {
        path: "orders",
        name: "orders",
        component: () => import("@/views/OrdersView.vue"),
        meta: { requiresAuth: true },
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
          },
          {
            path: "orders",
            name: "admin-orders",
            component: () => import("@/views/admin/AdminOrdersView.vue"),
          },
          {
            path: "users",
            name: "admin-users",
            component: () => import("@/views/admin/AdminUsersView.vue"),
          },
          {
            path: "analytics",
            name: "admin-analytics",
            component: () => import("@/views/admin/AdminAnalyticsView.vue"),
          },
          {
            path: "content",
            name: "admin-content",
            component: () => import("@/views/admin/AdminContentView.vue"),
          },
          {
            path: "settings",
            name: "admin-settings",
            component: () => import("@/views/admin/AdminSettingsView.vue"),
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
      },
      {
        path: "register",
        name: "register",
        component: () => import("@/views/RegisterView.vue"),
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    // Якорь (#search) — прокрутку делает сама страница после отрисовки
    if (to.hash) return false;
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
    const { data } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", session.user.id)
      .single();
    if (data?.role !== "admin") {
      return { name: "home" };
    }
  }
});

export default router;
