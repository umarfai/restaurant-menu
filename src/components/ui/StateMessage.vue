<script setup lang="ts">
import { computed, type Component } from "vue";
import { AlertTriangle, Inbox } from "lucide-vue-next";
import Button from "@/components/ui/Button.vue";
import { cn } from "@/lib/utils";
import { ERROR_TEXT } from "@/lib/errors";

// Единый блок для пустого состояния и ошибки загрузки.
// variant="error" + обработчик @retry показывает кнопку «Повторить».
const props = withDefaults(
  defineProps<{
    variant?: "empty" | "error";
    title?: string;
    description?: string;
    icon?: Component;
    compact?: boolean;
    class?: string;
  }>(),
  {
    variant: "empty",
    title: undefined,
    description: undefined,
    icon: undefined,
    compact: false,
    class: undefined,
  },
);

const emit = defineEmits<{ retry: [] }>();
const isError = computed(() => props.variant === "error");
</script>

<template>
  <div
    :role="isError ? 'alert' : undefined"
    :data-testid="isError ? 'state-error' : 'state-empty'"
    :class="
      cn(
        'flex flex-col items-center gap-2 rounded-panel border border-dashed text-center',
        compact ? 'px-4 py-6' : 'px-4 py-12',
        isError ? 'border-destructive/40 bg-destructive/5' : 'border-border bg-card/80',
        props.class,
      )
    "
  >
    <component
      :is="icon ?? (isError ? AlertTriangle : Inbox)"
      :class="['h-10 w-10', isError ? 'text-destructive' : 'text-muted-foreground opacity-60']"
      aria-hidden="true"
    />
    <p class="text-lg font-semibold">{{ title ?? (isError ? ERROR_TEXT.load : "Здесь пока пусто") }}</p>
    <p v-if="description ?? isError" class="max-w-sm text-sm text-muted-foreground">
      {{ description ?? ERROR_TEXT.loadHint }}
    </p>
    <div v-if="$slots.default || isError" class="mt-2 flex flex-wrap justify-center gap-2">
      <slot />
      <Button v-if="isError" variant="outline" class="h-11 sm:h-9" @click="emit('retry')">
        Повторить
      </Button>
    </div>
  </div>
</template>
