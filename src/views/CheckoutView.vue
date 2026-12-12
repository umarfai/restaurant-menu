<script setup lang="ts">
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { useRouter } from "vue-router";
import { useCart } from "@/composables/useCart";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { supabase } from "@/lib/supabaseClient";
import { formatPrice } from "@/lib/utils";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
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
  })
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
  if (!user.value || items.length === 0) return;
  submitting.value = true;

  try {
    const { error } = await supabase.from("orders").insert({
      user_id: user.value.id,
      items: items.map((i) => ({
        product_id: i.product_id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
      total: total,
      address: `${values.address}, ${values.city}, ${values.postal_code}`,
      payment_method: values.payment_method,
      status: "pending",
    });

    if (error) throw error;

    clearCart();
    toast({ title: "Заказ оформлен!", description: "Спасибо за покупку" });
    router.push({ name: "profile" });
  } catch (err) {
    toast({
      title: "Ошибка оформления",
      description: String(err),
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
      class="overflow-hidden rounded-[30px] border border-white/70 bg-[linear-gradient(135deg,_#1f2937_0%,_#111827_50%,_#172554_100%)] text-white shadow-[0_20px_70px_-35px_rgba(17,24,39,0.95)]"
    >
      <div
        class="flex flex-col gap-4 px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6"
      >
        <div>
          <div
            class="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-orange-200"
          >
            Fast premium checkout
          </div>
          <h1 class="text-2xl font-black md:text-3xl">Оформление заказа</h1>
        </div>

        <div class="flex items-center gap-2 text-xs text-slate-200">
          <span class="rounded-full bg-orange-500/20 px-3 py-1"
            >1. Корзина</span
          >
          <span class="rounded-full bg-white/10 px-3 py-1">2. Адрес</span>
          <span class="rounded-full bg-white/10 px-3 py-1">3. Оплата</span>
        </div>
      </div>
    </div>

    <div
      v-if="items.length === 0"
      class="rounded-[28px] border border-dashed border-border bg-card py-12 text-center text-muted-foreground shadow-sm"
    >
      <p class="text-lg font-semibold text-foreground">Корзина пуста.</p>
      <p class="mt-2 text-sm">Добавьте товары перед оформлением.</p>
    </div>

    <form
      v-else
      class="grid gap-6 lg:grid-cols-[1fr_0.92fr]"
      @submit="onSubmit"
    >
      <div class="space-y-6">
        <section
          class="rounded-[28px] border border-border bg-card p-4 shadow-sm md:p-5"
        >
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-base font-bold">Ваш заказ</h2>
            <span
              class="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-semibold uppercase text-orange-600"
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
                <div class="text-xs text-muted-foreground">
                  × {{ item.quantity }}
                </div>
              </div>
              <div class="text-sm font-bold">
                {{ formatPrice(item.price * item.quantity) }}
              </div>
            </div>
          </div>

          <div
            class="mt-4 flex items-center justify-between border-t pt-3 text-base font-black"
          >
            <span>Итого</span>
            <span>{{ formatPrice(total) }}</span>
          </div>
        </section>

        <section
          class="rounded-[28px] border border-border bg-card p-4 shadow-sm md:p-5"
        >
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
                <Input
                  v-model="postalCode"
                  v-bind="postalCodeProps"
                  placeholder="101000"
                />
                <p v-if="errors.postal_code" class="text-xs text-destructive">
                  {{ errors.postal_code }}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <aside class="space-y-6">
        <section
          class="rounded-[28px] border border-border bg-card p-4 shadow-sm md:p-5"
        >
          <h2 class="mb-3 text-base font-bold">Способ оплаты</h2>
          <Select v-model="paymentMethod" v-bind="paymentMethodProps">
            <option value="card">Банковская карта</option>
            <option value="cash">Наличные при получении</option>
          </Select>
        </section>

        <section
          class="rounded-[28px] border border-orange-200 bg-[linear-gradient(180deg,_rgba(255,92,0,0.08),_rgba(255,255,255,0.95))] p-4 shadow-sm md:p-5"
        >
          <div class="mb-3 text-sm font-semibold text-orange-700">
            Премиальный финиш
          </div>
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

          <Button
            type="submit"
            class="mt-4 w-full"
            size="lg"
            :disabled="submitting"
          >
            {{ submitting ? "Оформляем..." : "Подтвердить заказ" }}
          </Button>
        </section>
      </aside>
    </form>
  </div>
</template>
