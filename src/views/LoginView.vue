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
const { login } = useAuth();
const { toast } = useToast();
const submitting = ref(false);

const schema = toTypedSchema(
  z.object({
    email: z.string().email("Некорректный email"),
    password: z.string().min(6, "Минимум 6 символов"),
  }),
);

const { handleSubmit, errors, defineField } = useForm({
  validationSchema: schema,
});

const [email, emailProps] = defineField("email");
const [password, passwordProps] = defineField("password");

const onSubmit = handleSubmit(async (values) => {
  submitting.value = true;
  try {
    await login(values.email, values.password);
    toast({ title: "Добро пожаловать!" });
    // Только внутренний путь: "/checkout", но не "//evil.com" или "https://..."
    const raw = router.currentRoute.value.query.redirect;
    const redirect =
      typeof raw === "string" && raw.startsWith("/") && !/^\/[/\\]/.test(raw) ? raw : "/";
    router.push(redirect);
  } catch (err) {
    toast({
      title: "Не удалось войти",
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
      <h1 class="text-2xl font-bold">Вход</h1>
      <p class="text-sm text-muted-foreground mt-1">Войдите в свой аккаунт</p>
    </div>

    <form class="space-y-4" @submit="onSubmit">
      <div class="space-y-2">
        <label for="login-email" class="text-sm font-medium">Email</label>
        <Input
          id="login-email"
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
        <label for="login-password" class="text-sm font-medium">Пароль</label>
        <Input
          id="login-password"
          v-model="password"
          v-bind="passwordProps"
          type="password"
          autocomplete="current-password"
          placeholder="••••••"
        />
        <p v-if="errors.password" class="text-xs text-destructive">
          {{ errors.password }}
        </p>
      </div>

      <Button type="submit" class="w-full" :disabled="submitting">
        {{ submitting ? "Входим..." : "Войти" }}
      </Button>
    </form>

    <p class="text-center text-sm text-muted-foreground">
      Нет аккаунта?
      <RouterLink to="/auth/register" class="text-primary-strong hover:underline">
        Зарегистрироваться
      </RouterLink>
    </p>
  </Card>
</template>
