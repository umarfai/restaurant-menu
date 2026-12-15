<script setup lang="ts" generic="T extends string">
import { cn } from "@/lib/utils";

defineProps<{
  modelValue?: T;
  options: { value: T; label: string }[];
  label: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: T] }>();
</script>

<template>
  <div role="radiogroup" :aria-label="label" class="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="modelValue === option.value"
      :class="
        cn(
          'h-8 whitespace-nowrap rounded-md px-2 text-sm font-medium transition-colors',
          modelValue === option.value
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground',
        )
      "
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
