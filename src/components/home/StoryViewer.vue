<script setup lang="ts">
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "radix-vue";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { ChevronLeft, ChevronRight, X } from "lucide-vue-next";
import Button from "@/components/ui/Button.vue";
import { fallbackToOriginal, imageVariantUrl } from "@/lib/imageUpload";
import type { Story } from "@/types";

// Просмотр историй на весь экран, как статус: полоски прогресса,
// автопереход, нажатие слева/справа, удержание — пауза.
const DURATION = 5000;

const props = defineProps<{ stories: Story[] }>();
const open = defineModel<boolean>("open", { required: true });
const index = defineModel<number>("index", { required: true });
const emit = defineEmits<{ viewed: [id: string]; "select-category": [category: string] }>();

const story = computed(() => props.stories[index.value]);
const progress = ref(0);
const paused = ref(false);

let frame = 0;
let last = 0;

function tick(now: number): void {
  if (!paused.value) progress.value += (now - last) / DURATION;
  last = now;
  if (progress.value >= 1) {
    next();
    return;
  }
  frame = requestAnimationFrame(tick);
}

function start(): void {
  cancelAnimationFrame(frame);
  progress.value = 0;
  last = performance.now();
  frame = requestAnimationFrame(tick);
  if (story.value) emit("viewed", story.value.id);
  // Заранее грузим картинку следующей истории
  const upcoming = props.stories[index.value + 1];
  if (upcoming) new Image().src = imageVariantUrl(upcoming.image, "medium");
}

function next(): void {
  if (index.value < props.stories.length - 1) index.value++;
  else open.value = false;
}

function prev(): void {
  if (index.value > 0) index.value--;
  else start();
}

watch(
  [open, index],
  ([isOpen]) => {
    if (isOpen) start();
    else cancelAnimationFrame(frame);
  },
  { immediate: true },
);
onBeforeUnmount(() => cancelAnimationFrame(frame));

// Короткое нажатие листает (левая треть — назад), удержание — пауза
let pressedAt = 0;
function onPointerDown(): void {
  pressedAt = performance.now();
  paused.value = true;
}
function onPointerUp(e: PointerEvent): void {
  paused.value = false;
  if (performance.now() - pressedAt > 250) return;
  const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
  if (e.clientX - box.left < box.width / 3) prev();
  else next();
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === "ArrowRight") next();
  else if (e.key === "ArrowLeft") prev();
}

function goToCategory(): void {
  if (!story.value) return;
  emit("select-category", story.value.category);
  open.value = false;
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm" />
      <DialogContent
        v-if="story"
        data-testid="story-viewer"
        class="fixed inset-0 z-50 flex items-center justify-center outline-none sm:p-6"
        @keydown="onKeydown"
      >
        <div
          class="relative flex h-full w-full flex-col overflow-hidden bg-black sm:h-[min(88vh,760px)] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl"
        >
          <!-- Полоски прогресса -->
          <div class="absolute inset-x-0 top-0 z-10 flex gap-1 px-3 pt-3">
            <div
              v-for="(s, i) in stories"
              :key="s.id"
              class="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <div
                class="h-full bg-white"
                :style="{
                  width:
                    i < index ? '100%' : i === index ? `${Math.min(progress, 1) * 100}%` : '0%',
                }"
              />
            </div>
          </div>

          <div class="absolute inset-x-0 top-5 z-10 flex items-center justify-between px-3">
            <DialogTitle class="text-sm font-bold text-white drop-shadow">
              {{ story.title }}
            </DialogTitle>
            <button
              type="button"
              aria-label="Закрыть"
              class="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
              @click="open = false"
            >
              <X class="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <!-- Область нажатия: слева назад, справа вперёд, удержание — пауза -->
          <div
            class="relative flex-1 touch-none select-none"
            @pointerdown="onPointerDown"
            @pointerup="onPointerUp"
            @pointerleave="paused = false"
            @contextmenu.prevent
          >
            <!-- Маленькая копия уже в кэше (кружок) — видна сразу, чёткая грузится поверх -->
            <img
              :key="`${story.id}-small`"
              :src="imageVariantUrl(story.image, 'small')"
              alt=""
              class="absolute inset-0 h-full w-full scale-110 object-cover blur-md"
              draggable="false"
              @error="fallbackToOriginal($event, story.image)"
            />
            <img
              :key="story.id"
              :src="imageVariantUrl(story.image, 'medium')"
              :alt="story.title"
              class="absolute inset-0 h-full w-full animate-slide-up object-cover"
              draggable="false"
              @error="fallbackToOriginal($event, story.image)"
            />
            <div
              class="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80"
            />
          </div>

          <div class="absolute inset-x-0 bottom-0 z-10 space-y-3 p-5 pb-8">
            <DialogDescription class="text-base font-semibold leading-snug text-white">
              {{ story.subtitle }}
            </DialogDescription>
            <Button
              v-if="story.category"
              class="w-full rounded-full"
              size="lg"
              @click="goToCategory"
            >
              Смотреть: {{ story.category }}
            </Button>
          </div>

          <!-- Кнопки листания для мыши и клавиатуры (на телефоне — нажатием) -->
          <button
            type="button"
            aria-label="Предыдущая история"
            class="absolute left-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 sm:flex"
            @click="prev"
          >
            <ChevronLeft class="h-6 w-6" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Следующая история"
            class="absolute right-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 sm:flex"
            @click="next"
          >
            <ChevronRight class="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
