<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { RouterLink, useRouter } from "vue-router";
import { useCart } from "@/composables/useCart";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { supabase } from "@/lib/supabaseClient";
import { getErrorMessage } from "@/lib/errors";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { getDeliverySlots } from "@/lib/deliveryTime";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import Textarea from "@/components/ui/Textarea.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import ChoiceGroup from "@/components/order/ChoiceGroup.vue";
import CheckoutSummary from "@/components/order/CheckoutSummary.vue";
import { ShoppingCart } from "lucide-vue-next";

const router = useRouter();
const { items, total, clearCart } = useCart();
const { user, updateProfile } = useAuth();
const { toast } = useToast();
const submitting = ref(false);
const slots = getDeliverySlots();

const schema = toTypedSchema(
  z.object({
      phone: z.string().refine((v) => normalizePhone(v) !== "", "Введите номер полностью"),
      address: z.string().trim().min(5, "Укажите улицу, дом и квартиру").max(500),
      /** "asap" или ISO-время слота */
      delivery: z.string().min(1),
      comment: z.string().max(500, "Не больше 500 символов"),
      payment_method: z.enum(["card", "cash"]),
      save_to_profile: z.boolean(),
    }),
);

const { handleSubmit, errors, defineField, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    phone: "",
    address: "",
    delivery: "asap",
    comment: "",
    payment_method: "card" as const,
    save_to_profile: true,
  },
});

const [phone, phoneProps] = defineField("phone");
const [address, addressProps] = defineField("address");
const [delivery, deliveryProps] = defineField("delivery");
const [comment, commentProps] = defineField("comment");
const [paymentMethod] = defineField("payment_method");
const [saveToProfile] = defineField("save_to_profile");

// Подставляем телефон и адрес из профиля (профиль может загрузиться позже формы)
watch(
  user,
  (u) => {
    if (!u) return;
    if (!phone.value && u.phone) setFieldValue("phone", formatPhone(u.phone));
    if (!address.value && u.address) setFieldValue("address", u.address);
  },
  { immediate: true },
);

/** Телефон или адрес отличаются от сохранённых в профиле */
const differsFromProfile = computed(
  () =>
    !!user.value &&
    (normalizePhone(phone.value ?? "") !== user.value.phone ||
      (address.value ?? "").trim() !== user.value.address),
);

const onSubmit = handleSubmit(async (values) => {
  if (!user.value || items.value.length === 0) return;
  submitting.value = true;
  const phoneE164 = normalizePhone(values.phone);
  const addressText = values.address.trim();

  try {
    // Цены и сумму считает сервер (RPC create_order), отправляем id, количество и коды опций
    const { error } = await supabase.rpc("create_order", {
      p_items: items.value.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        ...(i.options && { options: i.options }),
      })),
      p_address: addressText,
      p_payment_method: values.payment_method,
      p_phone: phoneE164,
      p_delivery_time: values.delivery === "asap" ? null : values.delivery,
      p_comment: values.comment.trim(),
    });
    if (error) throw error;

    if (values.save_to_profile && differsFromProfile.value) {
      // Заказ уже создан — ошибка сохранения профиля не должна его ломать
      await updateProfile({ phone: phoneE164, address: addressText }).catch(() => {});
    }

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
  <div class="mx-auto max-w-5xl space-y-4 md:space-y-6 md:py-4">
    <h1 class="text-lg font-black md:text-3xl">Оформление заказа</h1>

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

    <p
      v-if="items.length && user?.is_blocked"
      role="alert"
      class="rounded-panel border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
    >
      Ваш аккаунт заблокирован, оформить заказ нельзя. Свяжитесь с поддержкой.
    </p>

    <form v-if="items.length" class="grid gap-3 md:gap-6 lg:grid-cols-[1fr_0.8fr]" @submit="onSubmit">
      <section
        class="space-y-3 rounded-panel border border-border bg-card p-3 shadow-sm md:space-y-4 md:p-5"
      >
        <h2 class="hidden text-base font-bold md:block">Доставка</h2>

        <div class="space-y-1">
          <label for="checkout-phone" class="text-sm font-medium">Телефон</label>
          <Input
            id="checkout-phone"
            :model-value="phone"
            v-bind="phoneProps"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            placeholder="+7 (700) 000-00-00"
            @update:model-value="(v) => (phone = formatPhone(v))"
          />
          <p v-if="errors.phone" class="text-xs text-destructive">{{ errors.phone }}</p>
        </div>

        <div class="space-y-1">
          <label for="checkout-address" class="text-sm font-medium">Адрес</label>
          <Input
            id="checkout-address"
            v-model="address"
            v-bind="addressProps"
            autocomplete="street-address"
            placeholder="ул. Примерная, д. 1, кв. 10"
          />
          <p v-if="errors.address" class="text-xs text-destructive">{{ errors.address }}</p>
        </div>

        <div class="space-y-1">
          <label for="checkout-delivery" class="sr-only text-sm font-medium md:not-sr-only">
            Когда доставить
          </label>
          <Select id="checkout-delivery" v-model="delivery" v-bind="deliveryProps">
            <option value="asap">Как можно скорее (25–40 мин)</option>
            <optgroup label="Ко времени">
              <option v-for="slot in slots" :key="slot.value" :value="slot.value">
                {{ slot.label }}
              </option>
            </optgroup>
          </Select>
        </div>

        <div class="space-y-1">
          <span class="sr-only text-sm font-medium md:not-sr-only">Оплата</span>
          <ChoiceGroup
            v-model="paymentMethod"
            label="Способ оплаты"
            :options="[
              { value: 'card', label: 'Картой' },
              { value: 'cash', label: 'Наличными' },
            ]"
          />
        </div>

        <div class="space-y-1">
          <label for="checkout-comment" class="sr-only">Комментарий к заказу</label>
          <Textarea
            id="checkout-comment"
            v-model="comment"
            v-bind="commentProps"
            :rows="1"
            class="min-h-9 md:min-h-[60px]"
            placeholder="Комментарий: подъезд, этаж, домофон"
          />
          <p v-if="errors.comment" class="text-xs text-destructive">{{ errors.comment }}</p>
        </div>

        <label v-if="differsFromProfile" class="flex items-center gap-2 text-sm">
          <input v-model="saveToProfile" type="checkbox" class="h-4 w-4 accent-primary" />
          Сохранить телефон и адрес в профиле
        </label>
      </section>

      <aside>
        <CheckoutSummary :items="items" :total="total" :submitting="submitting" />
      </aside>
    </form>
  </div>
</template>
