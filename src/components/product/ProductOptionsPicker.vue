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

// Строка-итог над переключателями: «Маленькая 25 см, традиционное тесто»
const summary = computed(() => {
  const size = sizes.value.find((o) => o.id === selected.value.size);
  const dough = doughs.value.find((o) => o.id === selected.value.dough);
  return [size && `${size.name} ${size.note}`.trim(), dough && `${dough.name.toLowerCase()} тесто`]
    .filter(Boolean)
    .join(", ");
});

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
    <div v-if="sizes.length || doughs.length" class="space-y-2">
      <p v-if="summary" class="text-sm text-muted-foreground" data-testid="options-summary">
        {{ summary }}
      </p>
      <ChoiceGroup
        v-if="sizes.length"
        :model-value="selected.size"
        :options="
          sizes.map((s) => ({
            value: s.id,
            label: s.note || s.name,
            ariaLabel: `${s.name} ${s.note}`.trim(),
          }))
        "
        label="Размер"
        @update:model-value="selected = { ...selected, size: $event }"
      />
      <ChoiceGroup
        v-if="doughs.length"
        :model-value="selected.dough"
        :options="doughs.map((d) => ({ value: d.id, label: d.name }))"
        label="Тесто"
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
