<script setup lang="ts">
import { computed } from "vue";
import Badge from "@/components/ui/Badge.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Select from "@/components/ui/Select.vue";
import { ROLE_LABELS, type AdminUser } from "@/composables/useAdminUsers";
import { formatPhone } from "@/lib/phone";
import type { User } from "@/types";

const props = defineProps<{
  user: AdminUser;
  /** Это текущий админ — себя менять нельзя */
  isSelf?: boolean;
  saving?: boolean;
}>();

const emit = defineEmits<{
  "change-role": [role: User["role"]];
  "toggle-block": [];
}>();

const roles = Object.keys(ROLE_LABELS) as User["role"][];

const since = computed(() =>
  new Date(props.user.created_at).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }),
);

function onRole(value: string): void {
  if (value !== props.user.role) emit("change-role", value as User["role"]);
}
</script>

<template>
  <Card
    class="flex flex-col gap-3 p-3 md:flex-row md:items-center md:p-4"
    data-testid="admin-user"
  >
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-sm font-semibold">{{ user.full_name || "Без имени" }}</span>
        <Badge v-if="isSelf" class="border-transparent bg-muted text-muted-foreground">Вы</Badge>
        <Badge
          v-if="user.is_blocked"
          class="border-transparent bg-destructive text-destructive-foreground"
        >
          Заблокирован
        </Badge>
      </div>
      <div class="truncate text-xs text-muted-foreground">
        {{ user.email || "Нет email" }}
        <template v-if="user.phone"> · {{ formatPhone(user.phone) }}</template>
      </div>
      <div class="text-xs text-muted-foreground">
        С {{ since }} · заказов: {{ user.orders_count }}
      </div>
    </div>

    <div class="flex items-center gap-2">
      <Select
        :model-value="user.role"
        class="h-8 flex-1 md:w-auto md:flex-none"
        aria-label="Роль пользователя"
        :disabled="saving || isSelf"
        @update:model-value="onRole"
      >
        <option v-for="r in roles" :key="r" :value="r">{{ ROLE_LABELS[r] }}</option>
      </Select>
      <Button
        size="sm"
        :variant="user.is_blocked ? 'outline' : 'destructive'"
        :disabled="saving || isSelf"
        @click="emit('toggle-block')"
      >
        {{ user.is_blocked ? "Разблокировать" : "Заблокировать" }}
      </Button>
    </div>
  </Card>
</template>
