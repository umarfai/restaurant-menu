import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { CartItem } from "@/types";
import { isOwnImage } from "@/lib/imageUpload";

const CART_STORAGE_KEY = "shop-cart";

function loadFromStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const items: CartItem[] = raw ? JSON.parse(raw) : [];
    // Старые корзины хранят ссылки на чужие домены — показываем заглушку
    return items.map((i) => (isOwnImage(i.image_url ?? "") ? i : { ...i, image_url: "" }));
  } catch {
    return [];
  }
}

function saveToStorage(items: CartItem[]): void {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

export const useCartStore = defineStore("cart", () => {
  const items = ref<CartItem[]>(loadFromStorage());

  const total = computed(() =>
    items.value.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );

  const count = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0));

  function addItem(product: Omit<CartItem, "quantity">, qty = 1): void {
    const existing = items.value.find((i) => i.product_id === product.product_id);
    if (existing) {
      existing.quantity += qty;
    } else {
      items.value.push({ ...product, quantity: qty });
    }
    saveToStorage(items.value);
  }

  function removeItem(productId: string): void {
    items.value = items.value.filter((i) => i.product_id !== productId);
    saveToStorage(items.value);
  }

  function updateQuantity(productId: string, quantity: number): void {
    const item = items.value.find((i) => i.product_id === productId);
    if (item) {
      item.quantity = Math.max(1, quantity);
      saveToStorage(items.value);
    }
  }

  function clearCart(): void {
    items.value = [];
    saveToStorage(items.value);
  }

  function setItems(newItems: CartItem[]): void {
    items.value = newItems;
    saveToStorage(items.value);
  }

  return {
    items,
    total,
    count,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    setItems,
  };
});
