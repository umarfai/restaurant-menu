<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useMyOrders } from "@/composables/useOrders";
import { useToast } from "@/composables/useToast";
import OrderCard from "@/components/order/OrderCard.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import Button from "@/components/ui/Button.vue";
import { Package } from "lucide-vue-next";

const { data: orders, isLoading, isError, cancel } = useMyOrders();
const { toast } = useToast();

function handleCancel(orderId: string): void {
  if (!confirm("Отменить этот заказ?")) return;
  cancel.mutate(orderId, {
    onSuccess: () => toast({ title: "Заказ отменён" }),
    onError: (err) =>
      toast({
        title: "Не удалось отменить",
        description: err instanceof Error ? err.message : String(err),
        variant: "destructive",
      }),
  });
}
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <h1 class="text-2xl font-bold flex items-center gap-2">
      <Package class="h-6 w-6" />
      История заказов
    </h1>

    <div v-if="isLoading" class="space-y-4">
      <Skeleton v-for="i in 3" :key="i" class="h-48 w-full rounded-xl" />
    </div>

    <p v-else-if="isError" class="text-center py-12 text-destructive">
      Не удалось загрузить заказы. Обновите страницу.
    </p>

    <div v-else-if="orders && orders.length > 0" class="space-y-4">
      <OrderCard
        v-for="order in orders"
        :key="order.id"
        :order="order"
        :cancelling="cancel.isPending.value && cancel.variables.value === order.id"
        @cancel="handleCancel"
      />
    </div>

    <div v-else class="text-center py-12 text-muted-foreground space-y-4">
      <Package class="h-12 w-12 mx-auto opacity-50" />
      <p class="text-lg">У вас пока нет заказов</p>
      <RouterLink to="/">
        <Button>Перейти в меню</Button>
      </RouterLink>
    </div>
  </div>
</template>
