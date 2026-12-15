<script setup lang="ts">
import Badge from "@/components/ui/Badge.vue";
import Card from "@/components/ui/Card.vue";
import { useAdminUsers } from "@/composables/useAdminUsers";

const { users, isLoading } = useAdminUsers();
</script>

<template>
  <div class="space-y-3">
    <h2 class="text-lg font-bold">Пользователи</h2>
    <div v-if="isLoading" class="text-muted-foreground">Загрузка пользователей...</div>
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
