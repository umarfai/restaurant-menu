<script setup lang="ts">
import { ref } from "vue";
import AdminUserRow from "@/components/admin/AdminUserRow.vue";
import Button from "@/components/ui/Button.vue";
import ConfirmDialog from "@/components/ui/ConfirmDialog.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import {
  ROLE_LABELS,
  useAdminUsers,
  type AdminUser,
  type RoleFilter,
} from "@/composables/useAdminUsers";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { getErrorMessage } from "@/lib/errors";
import { SearchX, Users } from "lucide-vue-next";
import type { User } from "@/types";

const { users, filteredUsers, isLoading, isError, refetch, search, filter, updateUser } =
  useAdminUsers();
const { user: me } = useAuth();
const { toast } = useToast();

// Блокировку подтверждаем диалогом, разблокировку — сразу.
// Диалог закрывается раньше, чем шлёт confirm, поэтому цель не сбрасываем при закрытии.
const blockTarget = ref<AdminUser | null>(null);
const confirmOpen = ref(false);

function setFilter(value: string): void {
  filter.value = value as RoleFilter;
}

function resetFilters(): void {
  search.value = "";
  filter.value = "all";
}

function save(
  u: AdminUser,
  change: { role?: User["role"]; is_blocked?: boolean },
  success: string,
): void {
  updateUser.mutate(
    { id: u.id, ...change },
    {
      onSuccess: () => toast({ title: success }),
      onError: (err) =>
        toast({
          title: "Не удалось изменить пользователя",
          description: getErrorMessage(err),
          variant: "destructive",
        }),
    },
  );
}

function changeRole(u: AdminUser, role: User["role"]): void {
  save(u, { role }, `Роль: ${ROLE_LABELS[role]}`);
}

function toggleBlock(u: AdminUser): void {
  if (u.is_blocked) save(u, { is_blocked: false }, "Пользователь разблокирован");
  else {
    blockTarget.value = u;
    confirmOpen.value = true;
  }
}

function confirmBlock(): void {
  if (blockTarget.value) save(blockTarget.value, { is_blocked: true }, "Пользователь заблокирован");
}
</script>

<template>
  <div class="space-y-4">
    <h2 class="text-lg font-bold">Пользователи</h2>

    <div class="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
      <Input
        v-model="search"
        placeholder="Имя, email или телефон"
        aria-label="Поиск пользователей"
      />
      <Select :model-value="filter" aria-label="Фильтр пользователей" @update:model-value="setFilter">
        <option value="all">Все</option>
        <option value="user">Покупатели</option>
        <option value="admin">Администраторы</option>
        <option value="blocked">Заблокированные</option>
      </Select>
      <Button variant="outline" @click="resetFilters">Сбросить</Button>
    </div>

    <div v-if="isLoading" class="space-y-2">
      <Skeleton v-for="i in 4" :key="i" class="h-16 w-full" />
    </div>
    <StateMessage
      v-else-if="isError"
      variant="error"
      title="Не удалось загрузить пользователей"
      @retry="refetch()"
    />
    <StateMessage v-else-if="!users?.length" :icon="Users" title="Пользователей пока нет" />
    <StateMessage
      v-else-if="!filteredUsers.length"
      :icon="SearchX"
      title="Ничего не найдено"
      description="Измените запрос или сбросьте фильтры."
    >
      <Button variant="outline" @click="resetFilters">Сбросить фильтры</Button>
    </StateMessage>
    <div v-else class="space-y-2">
      <p class="text-xs text-muted-foreground">Найдено: {{ filteredUsers.length }}</p>
      <AdminUserRow
        v-for="u in filteredUsers"
        :key="u.id"
        :user="u"
        :is-self="u.id === me?.id"
        :saving="updateUser.isPending.value && updateUser.variables.value?.id === u.id"
        @change-role="changeRole(u, $event)"
        @toggle-block="toggleBlock(u)"
      />
    </div>

    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Заблокировать пользователя?"
      :description="`${blockTarget?.full_name || blockTarget?.email || 'Пользователь'} не сможет оформлять заказы, пока вы его не разблокируете.`"
      confirm-text="Заблокировать"
      destructive
      @confirm="confirmBlock"
    />
  </div>
</template>
