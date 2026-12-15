<script setup lang="ts">
import AdminOrderRow from "@/components/admin/AdminOrderRow.vue";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import { useAdminOrders, type StatusFilter } from "@/composables/useAdminOrders";
import { ORDER_STATUS_LABELS } from "@/composables/useOrders";
import { useToast } from "@/composables/useToast";
import StateMessage from "@/components/ui/StateMessage.vue";
import { getErrorMessage } from "@/lib/errors";
import { ClipboardList, SearchX } from "lucide-vue-next";
import type { Order } from "@/types";

const { orders, filteredOrders, isLoading, isError, refetch, status, date, search, updateStatus } =
  useAdminOrders();
const { toast } = useToast();

const statuses = Object.keys(ORDER_STATUS_LABELS) as Order["status"][];

function setStatus(value: string): void {
  status.value = value as StatusFilter;
}

function resetFilters(): void {
  status.value = "all";
  date.value = "";
  search.value = "";
}

function changeStatus(order: Order, next: Order["status"]): void {
  updateStatus.mutate(
    { id: order.id, status: next },
    {
      onSuccess: () => toast({ title: `Статус: ${ORDER_STATUS_LABELS[next]}` }),
      onError: (err) =>
        toast({
          title: "Не удалось изменить статус",
          description: getErrorMessage(err),
          variant: "destructive",
        }),
    },
  );
}
</script>

<template>
  <div class="space-y-4">
    <h2 class="text-lg font-bold">Заказы</h2>

    <div class="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
      <Input v-model="search" placeholder="Поиск по номеру" aria-label="Поиск по номеру" />
      <Select
        :model-value="status"
        aria-label="Фильтр по статусу"
        @update:model-value="setStatus"
      >
        <option value="all">Все статусы</option>
        <option v-for="s in statuses" :key="s" :value="s">{{ ORDER_STATUS_LABELS[s] }}</option>
      </Select>
      <Input v-model="date" type="date" aria-label="Фильтр по дате" />
      <Button variant="outline" @click="resetFilters">Сбросить</Button>
    </div>

    <div v-if="isLoading" class="space-y-2">
      <Skeleton v-for="i in 4" :key="i" class="h-16 w-full" />
    </div>
    <StateMessage
      v-else-if="isError"
      variant="error"
      title="Не удалось загрузить заказы"
      @retry="refetch()"
    />
    <StateMessage v-else-if="!orders?.length" :icon="ClipboardList" title="Заказов пока нет" />
    <StateMessage
      v-else-if="!filteredOrders.length"
      :icon="SearchX"
      title="Ничего не найдено"
      description="Измените фильтры или сбросьте их."
    >
      <Button variant="outline" @click="resetFilters">Сбросить фильтры</Button>
    </StateMessage>
    <div v-else class="space-y-2">
      <p class="text-xs text-muted-foreground">Найдено: {{ filteredOrders.length }}</p>
      <AdminOrderRow
        v-for="order in filteredOrders"
        :key="order.id"
        :order="order"
        :saving="updateStatus.isPending.value && updateStatus.variables.value?.id === order.id"
        @change-status="changeStatus(order, $event)"
      />
    </div>
  </div>
</template>
