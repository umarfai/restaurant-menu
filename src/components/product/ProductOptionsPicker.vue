<script setup lang="ts">
import { computed } from "vue";
import { Check } from "lucide-vue-next";
import ChoiceGroup from "@/components/order/ChoiceGroup.vue";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductOption, SelectedOptions } from "@/types";

const props = defineProps<{
  options: ProductOption[];
}>();

const selected = defineModel<SelectedOptions>({ required: true });

const sizes = computed(() => props.options.filter((o) => o.kind === "size"));
const doughs = computed(() => props.options.filter((o) => o.kind === "dough"));
const addons = computed(() => props.options.filter((o) => o.kind === "addon"));

function toggleAddon(id: string): void {
  const has = selected.value.addons.includes(id);
  selected.value = {
    ...selected.value,
    addons: has ? selected.value.addons.filter((a) => a !== id) : [...selected.value.addons, id],
  };
}
</script>

<template>
  <div class="space-y-4">
    <div v-if="sizes.length" class="space-y-2">
      <p class="text-sm font-semibold">Размер</p>
      <div
        role="radiogroup"
        aria-label="Размер"
        class="grid gap-1 rounded-md bg-muted p-1"
        :style="{ gridTemplateColumns: `repeat(${sizes.length}, minmax(0, 1fr))` }"
      >
        <button
          v-for="size in sizes"
          :key="size.id"
          type="button"
          role="radio"
          :aria-checked="selected.size === size.id"
          :class="
            cn(
              'flex min-h-11 flex-col items-center justify-center rounded-md px-2 py-1 text-sm font-medium transition-colors',
              selected.size === size.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )
          "
          @click="selected = { ...selected, size: size.id }"
        >
          {{ size.name }}
          <span v-if="size.note" class="text-xs">{{ size.note }}</span>
        </button>
      </div>
    </div>

    <div v-if="doughs.length" class="space-y-2">
      <p class="text-sm font-semibold">Тесто</p>
      <ChoiceGroup
        :model-value="selected.dough"
        :options="doughs.map((d) => ({ value: d.id, label: d.name }))"
        label="Тесто"
        class="[&>button]:h-11"
        @update:model-value="selected = { ...selected, dough: $event }"
      />
    </div>

    <div v-if="addons.length" class="space-y-2">
      <p class="text-sm font-semibold">Добавки</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button
          v-for="addon in addons"
          :key="addon.id"
          type="button"
          :aria-pressed="selected.addons.includes(addon.id)"
          :class="
            cn(
              'relative flex min-h-11 flex-col items-start rounded-md border-2 px-3 py-2 text-left text-sm transition-colors',
              selected.addons.includes(addon.id)
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-foreground/40',
            )
          "
          @click="toggleAddon(addon.id)"
        >
          <span class="font-medium">{{ addon.name }}</span>
          <span class="text-xs text-muted-foreground">+{{ formatPrice(addon.price) }}</span>
          <Check
            v-if="selected.addons.includes(addon.id)"
            class="absolute right-2 top-2 h-4 w-4 text-primary-strong"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </div>
</template>
