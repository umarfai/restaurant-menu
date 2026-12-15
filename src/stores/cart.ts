import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { CartItem } from "@/types";
import { isOwnImage } from "@/lib/imageUpload";

const CART_STORAGE_KEY = "shop-cart";

/** Старые корзины: без ключа строки (до UX-3) и со ссылками на чужие домены */
export function normalizeItems(items: CartItem[]): CartItem[] {
  return items.map((i) => ({
    ...i,
    key: i.key ?? i.product_id,
    image_url: isOwnImage(i.image_url ?? "") ? i.image_url : "",
  }));
}

function loadFromStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return normalizeItems(raw ? JSON.parse(raw) : []);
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
    // Тот же товар с тем же набором опций — та же строка
    const existing = items.value.find((i) => i.key === product.key);
    if (existing) {
      existing.quantity += qty;
    } else {
      items.value.push({ ...product, quantity: qty });
    }
    saveToStorage(items.value);
  }

  function removeItem(key: string): void {
    items.value = items.value.filter((i) => i.key !== key);
    saveToStorage(items.value);
  }

  function updateQuantity(key: string, quantity: number): void {
    const item = items.value.find((i) => i.key === key);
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
    items.value = normalizeItems(newItems);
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
