<script setup lang="ts">
import { ref, computed } from "vue";
import { RouterLink } from "vue-router";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { useMyOrders } from "@/composables/useOrders";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Card from "@/components/ui/Card.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { getErrorMessage } from "@/lib/errors";
import OrderCard from "@/components/order/OrderCard.vue";
import { User, Package, LogOut, ChevronRight } from "lucide-vue-next";

const { user, logout, updateProfile } = useAuth();
const { toast } = useToast();

const editName = ref(user.value?.full_name ?? "");
const saving = ref(false);

const { data: orders, isLoading: ordersLoading, isError: ordersError, refetch } = useMyOrders();
const recentOrders = computed(() => (orders.value ?? []).slice(0, 3));

async function handleSave(): Promise<void> {
  saving.value = true;
  try {
    await updateProfile({ full_name: editName.value });
    toast({ title: "Профиль обновлён" });
  } catch (err) {
    toast({
      title: "Не удалось сохранить профиль",
      description: getErrorMessage(err),
      variant: "destructive",
    });
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-8">
    <h1 class="text-2xl font-bold">Личный кабинет</h1>

    <!-- Profile -->
    <Card class="p-6 space-y-4">
      <div class="flex items-center gap-3">
        <div class="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
          <User class="h-6 w-6 text-primary-strong" />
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
      <div class="flex items-center justify-between">
        <h2 class="text-xl font-bold flex items-center gap-2">
          <Package class="h-5 w-5" />
          Последние заказы
        </h2>
        <RouterLink to="/orders" class="text-sm text-primary-strong flex items-center hover:underline">
          Все заказы <ChevronRight class="h-4 w-4" />
        </RouterLink>
      </div>

      <div v-if="ordersLoading" class="space-y-4">
        <Skeleton v-for="i in 2" :key="i" class="h-40 w-full rounded-xl" />
      </div>
      <StateMessage
        v-else-if="ordersError"
        variant="error"
        compact
        title="Не удалось загрузить заказы"
        @retry="refetch()"
      />
      <StateMessage
        v-else-if="recentOrders.length === 0"
        :icon="Package"
        compact
        title="У вас пока нет заказов"
      >
        <RouterLink to="/">
          <Button>Перейти в меню</Button>
        </RouterLink>
      </StateMessage>
      <template v-else>
        <OrderCard v-for="order in recentOrders" :key="order.id" :order="order" />
      </template>
    </div>
  </div>
</template>
