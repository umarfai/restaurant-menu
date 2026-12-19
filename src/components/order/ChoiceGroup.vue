<script setup lang="ts" generic="T extends string">
import { computed, ref } from "vue";
import { cn } from "@/lib/utils";

// Переключатель-«таблетка» (как у Dodo): общая дорожка, выбранный пункт —
// бегунок, который плавно переезжает. Стрелки ← → меняют выбор.
const props = defineProps<{
  modelValue?: T;
  options: { value: T; label: string; ariaLabel?: string }[];
  label: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: T] }>();

const activeIndex = computed(() => props.options.findIndex((o) => o.value === props.modelValue));
const buttons = ref<HTMLButtonElement[]>([]);

function onKeydown(e: KeyboardEvent, i: number): void {
  const step =
    e.key === "ArrowRight" || e.key === "ArrowDown"
      ? 1
      : e.key === "ArrowLeft" || e.key === "ArrowUp"
        ? -1
        : 0;
  if (!step) return;
  e.preventDefault();
  const next = (i + step + props.options.length) % props.options.length;
  emit("update:modelValue", props.options[next].value);
  buttons.value[next]?.focus();
}
</script>

<template>
  <div
    role="radiogroup"
    :aria-label="label"
    class="relative grid rounded-full bg-muted p-1"
    :style="{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }"
  >
    <!-- Бегунок под выбранным пунктом -->
    <span
      v-if="activeIndex >= 0"
      aria-hidden="true"
      class="absolute inset-y-1 left-1 rounded-full bg-card shadow-md transition-transform duration-300 ease-out motion-reduce:transition-none"
      :style="{
        width: `calc((100% - 0.5rem) / ${options.length})`,
        transform: `translateX(${activeIndex * 100}%)`,
      }"
    />
    <button
      v-for="(option, i) in options"
      :key="option.value"
      ref="buttons"
      type="button"
      role="radio"
      :aria-checked="modelValue === option.value"
      :aria-label="option.ariaLabel"
      :tabindex="modelValue === option.value || (activeIndex < 0 && i === 0) ? 0 : -1"
      :class="
        cn(
          'relative z-10 h-11 whitespace-nowrap rounded-full px-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          modelValue === option.value
            ? 'font-semibold text-foreground'
            : 'font-medium text-muted-foreground hover:text-foreground',
        )
      "
      @click="emit('update:modelValue', option.value)"
      @keydown="onKeydown($event, i)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
