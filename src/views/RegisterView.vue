<script setup lang="ts">
import { ref } from "vue";
import { useRouter, RouterLink } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "zod";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { getErrorMessage } from "@/lib/errors";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Card from "@/components/ui/Card.vue";

const router = useRouter();
const { register } = useAuth();
const { toast } = useToast();
const submitting = ref(false);

const schema = toTypedSchema(
  z
    .object({
      full_name: z.string().trim().min(2, "Минимум 2 символа").max(100, "Максимум 100 символов"),
      email: z.string().email("Некорректный email"),
      password: z.string().min(6, "Минимум 6 символов"),
      confirm_password: z.string(),
    })
    .refine((data) => data.password === data.confirm_password, {
      message: "Пароли не совпадают",
      path: ["confirm_password"],
    }),
);

const { handleSubmit, errors, defineField } = useForm({
  validationSchema: schema,
});

const [fullName, fullNameProps] = defineField("full_name");
const [email, emailProps] = defineField("email");
const [password, passwordProps] = defineField("password");
const [confirmPassword, confirmPasswordProps] = defineField("confirm_password");

const onSubmit = handleSubmit(async (values) => {
  submitting.value = true;
  try {
    await register(values.email, values.password, values.full_name);
    toast({
      title: "Регистрация успешна!",
      description: "Проверьте почту для подтверждения",
    });
    router.push({ name: "login" });
  } catch (err) {
    toast({
      title: "Не удалось зарегистрироваться",
      description: getErrorMessage(err),
      variant: "destructive",
    });
  } finally {
    submitting.value = false;
  }
});
</script>

<template>
  <Card class="p-6 space-y-6">
    <div class="text-center">
      <h1 class="text-2xl font-bold">Регистрация</h1>
      <p class="text-sm text-muted-foreground mt-1">Создайте аккаунт</p>
    </div>

    <form class="space-y-4" @submit="onSubmit">
      <div class="space-y-2">
        <label for="register-name" class="text-sm font-medium">Имя</label>
        <Input
          id="register-name"
          v-model="fullName"
          v-bind="fullNameProps"
          autocomplete="name"
          maxlength="100"
          placeholder="Иван Иванов"
        />
        <p v-if="errors.full_name" class="text-xs text-destructive">
          {{ errors.full_name }}
        </p>
      </div>

      <div class="space-y-2">
        <label for="register-email" class="text-sm font-medium">Email</label>
        <Input
          id="register-email"
          v-model="email"
          v-bind="emailProps"
          type="email"
          autocomplete="email"
          placeholder="you@example.com"
        />
        <p v-if="errors.email" class="text-xs text-destructive">
          {{ errors.email }}
        </p>
      </div>

      <div class="space-y-2">
        <label for="register-password" class="text-sm font-medium">Пароль</label>
        <Input
          id="register-password"
          v-model="password"
          v-bind="passwordProps"
          type="password"
          autocomplete="new-password"
          placeholder="••••••"
        />
        <p v-if="errors.password" class="text-xs text-destructive">
          {{ errors.password }}
        </p>
      </div>

      <div class="space-y-2">
        <label for="register-confirm" class="text-sm font-medium">Подтвердите пароль</label>
        <Input
          id="register-confirm"
          autocomplete="new-password"
          v-model="confirmPassword"
          v-bind="confirmPasswordProps"
          type="password"
          placeholder="••••••"
        />
        <p v-if="errors.confirm_password" class="text-xs text-destructive">
          {{ errors.confirm_password }}
        </p>
      </div>

      <Button type="submit" class="w-full" :disabled="submitting">
        {{ submitting ? "Регистрация..." : "Зарегистрироваться" }}
      </Button>
    </form>

    <p class="text-center text-sm text-muted-foreground">
      Уже есть аккаунт?
      <RouterLink to="/auth/login" class="text-primary-strong hover:underline"> Войти </RouterLink>
    </p>
  </Card>
</template>
