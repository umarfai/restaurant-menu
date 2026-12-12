import { ref } from "vue";

interface Toast {
  id: number;
  title: string;
  description?: string;
  variant?: "default" | "destructive";
}

const toasts = ref<Toast[]>([]);
let nextId = 0;

export function useToast() {
  function toast(options: Omit<Toast, "id">): void {
    const id = nextId++;
    toasts.value.push({ ...options, id });
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id);
    }, 4000);
  }

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  return { toasts, toast, dismiss };
}
