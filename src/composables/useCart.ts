import { storeToRefs } from "pinia";
import { useCartStore } from "@/stores/cart";
import { useAuth } from "@/composables/useAuth";
import { supabase } from "@/lib/supabaseClient";
import type { CartItem } from "@/types";

export function useCart() {
  const store = useCartStore();
  const { user, isAuthenticated } = useAuth();
  // Реактивные ссылки: обычная деструктуризация store теряет реактивность
  const { items, total, count } = storeToRefs(store);

  async function syncWithServer(): Promise<void> {
    if (!isAuthenticated.value || !user.value) return;

    const { data } = await supabase
      .from("carts")
      .select("items")
      .eq("user_id", user.value.id)
      .single();

    if (data?.items) {
      const serverItems = data.items as CartItem[];
      if (serverItems.length > 0 && store.items.length === 0) {
        store.setItems(serverItems);
      } else {
        await saveToServer();
      }
    }
  }

  async function saveToServer(): Promise<void> {
    if (!isAuthenticated.value || !user.value) return;

    await supabase.from("carts").upsert(
      {
        user_id: user.value.id,
        items: store.items,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  }

  function addItem(product: Omit<CartItem, "quantity">, qty = 1): void {
    store.addItem(product, qty);
    saveToServer();
  }

  function removeItem(productId: string): void {
    store.removeItem(productId);
    saveToServer();
  }

  function updateQuantity(productId: string, quantity: number): void {
    store.updateQuantity(productId, quantity);
    saveToServer();
  }

  function clearCart(): void {
    store.clearCart();
    saveToServer();
  }

  return {
    items,
    total,
    count,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    syncWithServer,
  };
}
