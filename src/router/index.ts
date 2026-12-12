import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
} from "vue-router";
import { supabase } from "@/lib/supabaseClient";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: () => import("@/layouts/DefaultLayout.vue"),
    children: [
      {
        path: "",
        name: "home",
        component: () => import("@/views/HomeView.vue"),
      },
      {
        path: "product/:id",
        name: "product",
        component: () => import("@/views/ProductDetailView.vue"),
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
        name: "admin",
        component: () => import("@/views/AdminView.vue"),
        meta: { requiresAuth: true, requiresAdmin: true },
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
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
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
