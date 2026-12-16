<script setup lang="ts">
import { ref, computed, watch } from "vue";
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
import { formatPhone, normalizePhone } from "@/lib/phone";
import OrderCard from "@/components/order/OrderCard.vue";
import { User, Package, LogOut, ChevronRight } from "lucide-vue-next";

const { user, logout, updateProfile } = useAuth();
const { toast } = useToast();

const editName = ref("");
const editPhone = ref("");
const editAddress = ref("");

// Профиль может загрузиться позже страницы
watch(
  () => user.value?.id,
  () => {
    editName.value = user.value?.full_name ?? "";
    editPhone.value = formatPhone(user.value?.phone ?? "");
    editAddress.value = user.value?.address ?? "";
  },
  { immediate: true },
);
const saving = ref(false);

const { data: orders, isLoading: ordersLoading, isError: ordersError, refetch } = useMyOrders();
const recentOrders = computed(() => (orders.value ?? []).slice(0, 3));

async function handleSave(): Promise<void> {
  const phone = normalizePhone(editPhone.value);
  if (editPhone.value && !phone) {
    toast({ title: "Введите телефон полностью", variant: "destructive" });
    return;
  }
  saving.value = true;
  try {
    await updateProfile({
      full_name: editName.value.trim(),
      phone,
      address: editAddress.value.trim(),
    });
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

      <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="handleSave">
        <div class="space-y-1">
          <label for="profile-name" class="text-sm font-medium">Имя</label>
          <Input
            id="profile-name"
            v-model="editName"
            autocomplete="name"
            maxlength="100"
            placeholder="Ваше имя"
          />
        </div>
        <div class="space-y-1">
          <label for="profile-phone" class="text-sm font-medium">Телефон</label>
          <Input
            id="profile-phone"
            :model-value="editPhone"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            placeholder="+7 (700) 000-00-00"
            @update:model-value="(v) => (editPhone = formatPhone(v))"
          />
        </div>
        <div class="space-y-1 sm:col-span-2">
          <label for="profile-address" class="text-sm font-medium">Адрес доставки</label>
          <Input
            id="profile-address"
            v-model="editAddress"
            autocomplete="street-address"
            placeholder="ул. Примерная, д. 1, кв. 10"
          />
        </div>
        <div class="sm:col-span-2">
          <Button type="submit" :disabled="saving">
            {{ saving ? "Сохранение..." : "Сохранить" }}
          </Button>
        </div>
      </form>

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
        <RouterLink
          to="/orders"
          class="text-sm text-primary-strong flex items-center hover:underline"
        >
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
        <Button to="/">Перейти в меню</Button>
      </StateMessage>
      <template v-else>
        <OrderCard v-for="order in recentOrders" :key="order.id" :order="order" />
      </template>
    </div>
  </div>
</template>
