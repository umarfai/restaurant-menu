<script setup lang="ts">
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from "radix-vue";
import Button from "@/components/ui/Button.vue";

// Диалог подтверждения (замена системного окна браузера). Открывается через v-model:open.
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    destructive?: boolean;
  }>(),
  { description: "", confirmText: "Подтвердить", cancelText: "Отмена", destructive: false },
);

const open = defineModel<boolean>("open", { default: false });
const emit = defineEmits<{ confirm: [] }>();
</script>

<template>
  <AlertDialogRoot v-model:open="open">
    <AlertDialogPortal>
      <AlertDialogOverlay class="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm" />
      <AlertDialogContent
        class="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-panel border bg-card p-6 text-card-foreground shadow-card-hover focus:outline-none"
      >
        <AlertDialogTitle class="text-lg font-bold">{{ title }}</AlertDialogTitle>
        <AlertDialogDescription v-if="description" class="text-sm text-muted-foreground">
          {{ description }}
        </AlertDialogDescription>
        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel as-child>
            <Button variant="outline" class="h-11 sm:h-9">{{ cancelText }}</Button>
          </AlertDialogCancel>
          <AlertDialogAction as-child @click="emit('confirm')">
            <Button :variant="destructive ? 'destructive' : 'default'" class="h-11 sm:h-9">
              {{ confirmText }}
            </Button>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>
