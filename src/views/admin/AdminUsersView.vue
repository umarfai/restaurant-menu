<script setup lang="ts">
import Badge from "@/components/ui/Badge.vue";
import Card from "@/components/ui/Card.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { useAdminUsers } from "@/composables/useAdminUsers";
import { Users } from "lucide-vue-next";

const { users, isLoading, isError, refetch } = useAdminUsers();
</script>

<template>
  <div class="space-y-3">
    <h2 class="text-lg font-bold">Пользователи</h2>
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
    <div v-else class="space-y-2">
      <Card
        v-for="profile in users"
        :key="profile.id"
        class="flex items-center justify-between gap-3 p-4"
      >
        <div class="min-w-0">
          <div class="text-sm font-semibold">{{ profile.full_name || "Без имени" }}</div>
          <div class="truncate text-xs text-muted-foreground">
            {{ profile.email || "Нет email" }}
          </div>
        </div>
        <Badge>{{ profile.role || "user" }}</Badge>
      </Card>
    </div>
  </div>
</template>
