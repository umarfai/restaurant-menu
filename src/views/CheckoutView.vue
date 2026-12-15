<script setup lang="ts">
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { RouterLink, useRouter } from "vue-router";
import { useCart } from "@/composables/useCart";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { supabase } from "@/lib/supabaseClient";
import { formatPrice } from "@/lib/utils";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { getErrorMessage } from "@/lib/errors";
import { ShoppingCart } from "lucide-vue-next";
import { ref } from "vue";

const router = useRouter();
const { items, total, clearCart } = useCart();
const { user } = useAuth();
const { toast } = useToast();
const submitting = ref(false);

const schema = toTypedSchema(
  z.object({
    address: z.string().min(5, "Укажите адрес"),
    city: z.string().min(2, "Укажите город"),
    postal_code: z.string().min(5, "Укажите почтовый индекс"),
    payment_method: z.enum(["card", "cash"]),
  }),
);

const { handleSubmit, errors, defineField } = useForm({
  validationSchema: schema,
  initialValues: {
    address: "",
    city: "",
    postal_code: "",
    payment_method: "card" as const,
  },
});

const [address, addressProps] = defineField("address");
const [city, cityProps] = defineField("city");
const [postalCode, postalCodeProps] = defineField("postal_code");
const [paymentMethod, paymentMethodProps] = defineField("payment_method");

const onSubmit = handleSubmit(async (values) => {
  if (!user.value || items.value.length === 0) return;
  submitting.value = true;

  try {
    // Цены и сумму считает сервер (RPC create_order), отправляем только id и количество
    const { error } = await supabase.rpc("create_order", {
      p_items: items.value.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
      })),
      p_address: `${values.address}, ${values.city}, ${values.postal_code}`,
      p_payment_method: values.payment_method,
    });

    if (error) throw error;

    clearCart();
    toast({ title: "Заказ оформлен!", description: "Спасибо за покупку" });
    router.push({ name: "orders" });
  } catch (err) {
    toast({
      title: "Не удалось оформить заказ",
      description: getErrorMessage(err),
      variant: "destructive",
    });
  } finally {
    submitting.value = false;
  }
});
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-6 px-3 py-4 md:px-0">
    <div
      class="overflow-hidden rounded-panel border border-white/70 bg-hero text-white shadow-hero"
    >
      <div
        class="flex flex-col gap-4 px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6"
      >
        <div>
          <div class="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
            Fast premium checkout
          </div>
          <h1 class="text-2xl font-black md:text-3xl">Оформление заказа</h1>
        </div>

        <div class="flex items-center gap-2 text-xs text-white/80">
          <span class="rounded-full bg-primary/20 px-3 py-1">1. Корзина</span>
          <span class="rounded-full bg-white/10 px-3 py-1">2. Адрес</span>
          <span class="rounded-full bg-white/10 px-3 py-1">3. Оплата</span>
        </div>
      </div>
    </div>

    <StateMessage
      v-if="items.length === 0"
      :icon="ShoppingCart"
      title="Корзина пуста"
      description="Добавьте товары перед оформлением."
    >
      <RouterLink to="/">
        <Button>Перейти в меню</Button>
      </RouterLink>
    </StateMessage>

    <form v-else class="grid gap-6 lg:grid-cols-[1fr_0.92fr]" @submit="onSubmit">
      <div class="space-y-6">
        <section class="rounded-panel border border-border bg-card p-4 shadow-sm md:p-5">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-base font-bold">Ваш заказ</h2>
            <span
              class="rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold uppercase text-accent-foreground"
            >
              {{ items.length }} позиций
            </span>
          </div>

          <div class="space-y-3">
            <div
              v-for="item in items"
              :key="item.product_id"
              class="flex items-center justify-between gap-3 rounded-2xl bg-muted/50 px-3 py-2"
            >
              <div>
                <div class="text-sm font-semibold">{{ item.name }}</div>
                <div class="text-xs text-muted-foreground">× {{ item.quantity }}</div>
              </div>
              <div class="text-sm font-bold">
                {{ formatPrice(item.price * item.quantity) }}
              </div>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between border-t pt-3 text-base font-black">
            <span>Итого</span>
            <span>{{ formatPrice(total) }}</span>
          </div>
        </section>

        <section class="rounded-panel border border-border bg-card p-4 shadow-sm md:p-5">
          <h2 class="mb-4 text-base font-bold">Адрес доставки</h2>

          <div class="space-y-4">
            <div class="space-y-2">
              <label class="text-sm font-medium">Адрес</label>
              <Input
                v-model="address"
                v-bind="addressProps"
                placeholder="ул. Примерная, д. 1, кв. 10"
              />
              <p v-if="errors.address" class="text-xs text-destructive">
                {{ errors.address }}
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-2">
                <label class="text-sm font-medium">Город</label>
                <Input v-model="city" v-bind="cityProps" placeholder="Москва" />
                <p v-if="errors.city" class="text-xs text-destructive">
                  {{ errors.city }}
                </p>
              </div>
              <div class="space-y-2">
                <label class="text-sm font-medium">Индекс</label>
                <Input v-model="postalCode" v-bind="postalCodeProps" placeholder="101000" />
                <p v-if="errors.postal_code" class="text-xs text-destructive">
                  {{ errors.postal_code }}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <aside class="space-y-6">
        <section class="rounded-panel border border-border bg-card p-4 shadow-sm md:p-5">
          <h2 class="mb-3 text-base font-bold">Способ оплаты</h2>
          <Select v-model="paymentMethod" v-bind="paymentMethodProps">
            <option value="card">Банковская карта</option>
            <option value="cash">Наличные при получении</option>
          </Select>
        </section>

        <section
          class="rounded-panel border border-border bg-accent/40 p-4 shadow-sm md:p-5"
        >
          <div class="mb-3 text-sm font-semibold text-accent-foreground">Премиальный финиш</div>
          <div class="space-y-2 text-sm text-muted-foreground">
            <div class="flex items-center justify-between">
              <span>Сервис</span>
              <span class="font-semibold text-foreground">VIP</span>
            </div>
            <div class="flex items-center justify-between">
              <span>Срок</span>
              <span class="font-semibold text-foreground">25–40 мин</span>
            </div>
            <div class="flex items-center justify-between">
              <span>Статус</span>
              <span class="font-semibold text-foreground">Ожидает курьера</span>
            </div>
          </div>

          <Button type="submit" class="mt-4 w-full" size="lg" :disabled="submitting">
            {{ submitting ? "Оформляем..." : "Подтвердить заказ" }}
          </Button>
        </section>
      </aside>
    </form>
  </div>
</template>
