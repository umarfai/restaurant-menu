<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { useMyOrders } from "@/composables/useOrders";
import { useToast } from "@/composables/useToast";
import { getErrorMessage } from "@/lib/errors";
import OrderCard from "@/components/order/OrderCard.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import Button from "@/components/ui/Button.vue";
import ConfirmDialog from "@/components/ui/ConfirmDialog.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { Package } from "lucide-vue-next";

const { data: orders, isLoading, isError, refetch, cancel } = useMyOrders();
const { toast } = useToast();

const confirmOpen = ref(false);
const pendingOrderId = ref<string | null>(null);

function askCancel(orderId: string): void {
  pendingOrderId.value = orderId;
  confirmOpen.value = true;
}

function handleCancel(): void {
  const orderId = pendingOrderId.value;
  if (!orderId) return;
  cancel.mutate(orderId, {
    onSuccess: () => toast({ title: "Заказ отменён" }),
    onError: (err) =>
      toast({
        title: "Не удалось отменить заказ",
        description: getErrorMessage(err),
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

    <StateMessage
      v-else-if="isError"
      variant="error"
      title="Не удалось загрузить заказы"
      @retry="refetch()"
    />

    <div v-else-if="orders && orders.length > 0" class="space-y-4">
      <OrderCard
        v-for="order in orders"
        :key="order.id"
        :order="order"
        :cancelling="cancel.isPending.value && cancel.variables.value === order.id"
        @cancel="askCancel"
      />
    </div>

    <StateMessage
      v-else
      :icon="Package"
      title="У вас пока нет заказов"
      description="Выберите пиццу в меню — заказ появится здесь."
    >
      <RouterLink to="/">
        <Button>Перейти в меню</Button>
      </RouterLink>
    </StateMessage>

    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Отменить заказ?"
      description="Заказ будет отменён. Это действие нельзя отменить."
      confirm-text="Отменить заказ"
      cancel-text="Не отменять"
      destructive
      @confirm="handleCancel"
    />
  </div>
</template>
