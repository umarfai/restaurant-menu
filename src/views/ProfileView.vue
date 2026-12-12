<script setup lang="ts">
import { ref } from "vue";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { formatPrice } from "@/lib/utils";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Card from "@/components/ui/Card.vue";
import Badge from "@/components/ui/Badge.vue";
import { User, Package, LogOut } from "lucide-vue-next";
import type { Order } from "@/types";

interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

const { user, logout, updateProfile } = useAuth();
const { toast } = useToast();

const editName = ref(user.value?.full_name ?? "");
const saving = ref(false);

const { data: orders } = useQuery({
  queryKey: ["my-orders", user.value?.id],
  queryFn: async () => {
    if (!user.value) return [];
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.value.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as Order[];
  },
  enabled: !!user.value,
});

async function handleSave(): Promise<void> {
  saving.value = true;
  try {
    await updateProfile({ full_name: editName.value });
    toast({ title: "Профиль обновлён" });
  } catch (err) {
    toast({
      title: "Ошибка",
      description: String(err),
      variant: "destructive",
    });
  } finally {
    saving.value = false;
  }
}

const statusMap: Record<string, string> = {
  pending: "Ожидает",
  processing: "В обработке",
  shipped: "Отправлен",
  delivered: "Доставлен",
  cancelled: "Отменён",
};

function getOrderItems(order: Order): OrderItem[] {
  return (order.items ?? []) as unknown as OrderItem[];
}
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-8">
    <h1 class="text-2xl font-bold">Личный кабинет</h1>

    <!-- Profile -->
    <Card class="p-6 space-y-4">
      <div class="flex items-center gap-3">
        <div
          class="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center"
        >
          <User class="h-6 w-6 text-primary" />
        </div>
        <div>
          <p class="font-semibold">{{ user?.full_name || "Пользователь" }}</p>
          <p class="text-sm text-muted-foreground">{{ user?.email }}</p>
        </div>
      </div>

      <div class="space-y-2">
        <label class="text-sm font-medium">Имя</label>
        <div class="flex gap-2">
          <Input v-model="editName" placeholder="Ваше имя" />
          <Button :disabled="saving" @click="handleSave">
            {{ saving ? "Сохранение..." : "Сохранить" }}
          </Button>
        </div>
      </div>

      <Button variant="outline" class="text-destructive" @click="logout">
        <LogOut class="h-4 w-4 mr-2" />
        Выйти из аккаунта
      </Button>
    </Card>

    <!-- Orders -->
    <div class="space-y-4">
      <h2 class="text-xl font-bold flex items-center gap-2">
        <Package class="h-5 w-5" />
        Мои заказы
      </h2>

      <div
        v-if="!orders || orders.length === 0"
        class="text-center py-8 text-muted-foreground"
      >
        <p>У вас пока нет заказов</p>
      </div>

      <Card v-for="order in orders" :key="order.id" class="p-4 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-sm text-muted-foreground">
            {{ new Date(order.created_at).toLocaleDateString("ru-RU") }}
          </span>
          <Badge>{{ statusMap[order.status] ?? order.status }}</Badge>
        </div>
        <div class="text-sm space-y-1">
          <div
            v-for="(item, idx) in getOrderItems(order)"
            :key="idx"
            class="flex justify-between"
          >
            <span>{{ item.name }} × {{ item.quantity }}</span>
            <span>{{ formatPrice(item.price * item.quantity) }}</span>
          </div>
        </div>
        <div class="flex justify-between font-semibold border-t pt-2">
          <span>Итого:</span>
          <span>{{ formatPrice(order.total) }}</span>
        </div>
        <p class="text-xs text-muted-foreground">Адрес: {{ order.address }}</p>
      </Card>
    </div>
  </div>
</template>
