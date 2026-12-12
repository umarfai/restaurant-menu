<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { formatPrice } from "@/lib/utils";
import Button from "@/components/ui/Button.vue";
import Input from "@/components/ui/Input.vue";
import Textarea from "@/components/ui/Textarea.vue";
import Card from "@/components/ui/Card.vue";
import Badge from "@/components/ui/Badge.vue";
import { useToast } from "@/composables/useToast";
import {
  Plus,
  Pencil,
  ShieldCheck,
  LayoutGrid,
  Image as ImageIcon,
  ShoppingBag,
  BarChart3,
  Users,
  Trash2,
  Megaphone,
  MapPinned,
  BadgePercent,
} from "lucide-vue-next";
import type { Product, Order } from "@/types";

const { toast } = useToast();
const queryClient = useQueryClient();
const activeTab = ref<
  | "catalog"
  | "stories"
  | "orders"
  | "analytics"
  | "users"
  | "promo"
  | "delivery"
  | "site"
>("catalog");
const activeCatalogTab = ref<string>("Пиццы");
const showForm = ref(false);
const editingProduct = ref<Product | null>(null);
const newCategoryName = ref("");
const newCategorySlug = ref("");

const categories = ref<
  Array<{
    id: number;
    name: string;
    slug: string;
    sort_order: number;
  }>
>([]);

const catalogTabs = computed(() => categories.value.map((item) => item.name));
const categoryOptions = computed(() =>
  categories.value.map((item) => item.name)
);

const formName = ref("");
const formDescription = ref("");
const formPrice = ref(0);
const formCategory = ref("Пиццы");
const formBrand = ref("");
const formImageUrl = ref("");
const formStock = ref(0);

const storyTitle = ref("");
const storySubtitle = ref("");
const storyImage = ref("");
const storyCategory = ref("Пиццы");
const stories = ref<
  Array<{
    id: string;
    title: string;
    subtitle: string;
    image: string;
    category: string;
  }>
>([]);
const promoTitle = ref("Соберите свой день вкусно");
const promoSubtitle = ref(
  "Промо-блок для главной страницы и акционных подборок."
);
const promoImage = ref(
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80"
);
const deliveryZones = ref("Центр, Сити, Тверская, МКАД, Промзона");
const siteName = ref("Dodo Pizza");
const sitePhone = ref("+7 (800) 700-90-10");
const siteRegion = ref("Астана");
const siteAddress = ref("Астана, пр. Республики 12");
const siteDeliveryLine = ref("60 минут или пицца бесплатно");
const siteTagline = ref(
  "Горячая пицца за 60 минут или следующая бесплатно — обещаем!"
);

function resetForm(): void {
  formName.value = "";
  formDescription.value = "";
  formPrice.value = 0;
  formCategory.value = activeCatalogTab.value;
  formBrand.value = "";
  formImageUrl.value = "";
  formStock.value = 0;
  editingProduct.value = null;
}

function openEdit(p: Product): void {
  editingProduct.value = p;
  formName.value = p.name;
  formDescription.value = p.description;
  formPrice.value = p.price;
  formCategory.value = p.category;
  formBrand.value = p.brand;
  formImageUrl.value = p.image_url;
  formStock.value = p.stock;
  showForm.value = true;
}

function openNew(): void {
  resetForm();
  showForm.value = true;
}

const { data: categoriesData } = useQuery({
  queryKey: ["catalog-categories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return (data ?? []) as Array<{
      id: number;
      name: string;
      slug: string;
      sort_order: number;
    }>;
  },
});

const { data: storiesData, isLoading: storiesLoading } = useQuery({
  queryKey: ["admin-home-stories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("home_stories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as Array<{
      id: string;
      title: string;
      subtitle: string;
      image: string;
      category: string;
    }>;
  },
});

const { data: settingsData } = useQuery({
  queryKey: ["website-settings"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("website_settings")
      .select("*")
      .in("setting_key", ["promo", "delivery_zones", "site_settings"]);

    if (error) throw error;
    return (data ?? []) as Array<{
      setting_key: string;
      setting_value: Record<string, unknown>;
    }>;
  },
});

watch(
  categoriesData,
  (value) => {
    categories.value = value ?? [];

    if (
      !categories.value.some((item) => item.name === activeCatalogTab.value)
    ) {
      activeCatalogTab.value = categories.value[0]?.name ?? "Пиццы";
    }

    if (!categories.value.some((item) => item.name === formCategory.value)) {
      formCategory.value = activeCatalogTab.value;
    }
  },
  { immediate: true }
);

watch(
  storiesData,
  (value) => {
    stories.value = value ?? [];
  },
  { immediate: true }
);

watch(
  settingsData,
  (rows) => {
    const normalizedRows = Array.isArray(rows)
      ? rows
      : rows
      ? [
          rows as {
            setting_key: string;
            setting_value: Record<string, unknown>;
          },
        ]
      : [];

    const promo = normalizedRows.find(
      (item) => item.setting_key === "promo"
    )?.setting_value;
    const zones = normalizedRows.find(
      (item) => item.setting_key === "delivery_zones"
    )?.setting_value;
    const site = normalizedRows.find(
      (item) => item.setting_key === "site_settings"
    )?.setting_value;

    if (promo && typeof promo === "object") {
      const payload = promo as {
        title?: string;
        subtitle?: string;
        image?: string;
      };
      if (payload.title) promoTitle.value = payload.title;
      if (payload.subtitle) promoSubtitle.value = payload.subtitle;
      if (payload.image) promoImage.value = payload.image;
    }

    if (zones && typeof zones === "object") {
      const payload = zones as { zones?: string };
      if (payload.zones) deliveryZones.value = payload.zones;
    }

    if (site && typeof site === "object") {
      const payload = site as {
        siteName?: string;
        phone?: string;
        region?: string;
        address?: string;
        deliveryLine?: string;
        siteTagline?: string;
      };
      if (payload.siteName) siteName.value = payload.siteName;
      if (payload.phone) sitePhone.value = payload.phone;
      if (payload.region) siteRegion.value = payload.region;
      if (payload.address) siteAddress.value = payload.address;
      if (payload.deliveryLine) siteDeliveryLine.value = payload.deliveryLine;
      if (payload.siteTagline) siteTagline.value = payload.siteTagline;
    }
  },
  { immediate: true }
);

async function savePromoSettings(): Promise<void> {
  const { error } = await supabase.from("website_settings").upsert(
    {
      setting_key: "promo",
      setting_value: {
        title: promoTitle.value,
        subtitle: promoSubtitle.value,
        image: promoImage.value,
      },
    },
    { onConflict: "setting_key" }
  );

  if (error) {
    toast({
      title: "Ошибка",
      description: error.message,
      variant: "destructive",
    });
    return;
  }

  queryClient.invalidateQueries({ queryKey: ["website-settings"] });
  toast({ title: "Промо-баннер сохранён" });
}

async function saveDeliveryZones(): Promise<void> {
  const { error } = await supabase.from("website_settings").upsert(
    {
      setting_key: "delivery_zones",
      setting_value: {
        zones: deliveryZones.value,
      },
    },
    { onConflict: "setting_key" }
  );

  if (error) {
    toast({
      title: "Ошибка",
      description: error.message,
      variant: "destructive",
    });
    return;
  }

  queryClient.invalidateQueries({ queryKey: ["website-settings"] });
  toast({ title: "Зоны доставки сохранены" });
}

async function saveSiteSettings(): Promise<void> {
  const { error } = await supabase.from("website_settings").upsert(
    {
      setting_key: "site_settings",
      setting_value: {
        siteName: siteName.value.trim() || "Dodo Pizza",
        phone: sitePhone.value.trim() || "+7 (800) 700-90-10",
        region: siteRegion.value.trim() || "Астана",
        address: siteAddress.value.trim() || "Астана, пр. Республики 12",
        deliveryLine:
          siteDeliveryLine.value.trim() || "60 минут или пицца бесплатно",
        siteTagline:
          siteTagline.value.trim() ||
          "Горячая пицца за 60 минут или следующая бесплатно — обещаем!",
      },
    },
    { onConflict: "setting_key" }
  );

  if (error) {
    toast({
      title: "Ошибка",
      description: error.message,
      variant: "destructive",
    });
    return;
  }

  queryClient.invalidateQueries({ queryKey: ["website-settings"] });
  toast({ title: "Настройки сайта сохранены" });
}

async function addCategory(): Promise<void> {
  const name = newCategoryName.value.trim();
  if (!name) {
    toast({ title: "Введите название категории", variant: "destructive" });
    return;
  }

  const slug = (newCategorySlug.value.trim() || name.toLowerCase())
    .trim()
    .replace(/[^a-zа-яё0-9\s-]/gi, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  const { error } = await supabase.from("categories").insert({
    name,
    slug,
    sort_order: (categories.value.length + 1) * 10,
  });

  if (error) {
    toast({
      title: "Ошибка",
      description: error.message,
      variant: "destructive",
    });
    return;
  }

  newCategoryName.value = "";
  newCategorySlug.value = "";
  activeCatalogTab.value = name;
  formCategory.value = name;
  queryClient.invalidateQueries({ queryKey: ["catalog-categories"] });
  queryClient.invalidateQueries({ queryKey: ["products"] });
  toast({ title: "Категория добавлена" });
}

async function addStory(): Promise<void> {
  if (!storyTitle.value.trim() || !storySubtitle.value.trim()) {
    toast({ title: "Заполните заголовок и описание", variant: "destructive" });
    return;
  }

  const { error } = await supabase.from("home_stories").insert({
    title: storyTitle.value.trim(),
    subtitle: storySubtitle.value.trim(),
    image:
      storyImage.value.trim() ||
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80",
    category: storyCategory.value,
    is_active: true,
    sort_order: 0,
  });

  if (error) {
    toast({
      title: "Ошибка",
      description: error.message,
      variant: "destructive",
    });
    return;
  }

  storyTitle.value = "";
  storySubtitle.value = "";
  storyImage.value = "";
  storyCategory.value = "Пиццы";
  queryClient.invalidateQueries({ queryKey: ["admin-home-stories"] });
  queryClient.invalidateQueries({ queryKey: ["home-stories"] });
  toast({ title: "Stories обновлены" });
}

async function removeStory(id: string): Promise<void> {
  const { error } = await supabase.from("home_stories").delete().eq("id", id);
  if (error) {
    toast({
      title: "Ошибка",
      description: error.message,
      variant: "destructive",
    });
    return;
  }

  queryClient.invalidateQueries({ queryKey: ["admin-home-stories"] });
  queryClient.invalidateQueries({ queryKey: ["home-stories"] });
}

const { data: products, isLoading: productsLoading } = useQuery({
  queryKey: ["admin-products"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as Product[];
  },
});

const { data: orders, isLoading: ordersLoading } = useQuery({
  queryKey: ["admin-orders"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data as Order[];
  },
});

const { data: users, isLoading: usersLoading } = useQuery({
  queryKey: ["admin-users"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("*");
    if (error) throw error;
    return data as Array<{
      id: string;
      email?: string;
      role?: string;
      full_name?: string;
    }>;
  },
});

const filteredProducts = computed(() => {
  return (products.value ?? []).filter(
    (p) => p.category === activeCatalogTab.value
  );
});

const totalRevenue = computed(() =>
  (orders.value ?? []).reduce((sum, item) => sum + Number(item.total ?? 0), 0)
);

const completedOrders = computed(
  () =>
    (orders.value ?? []).filter((item) => item.status === "delivered").length
);

const { mutateAsync: saveProduct, isPending: savingProduct } = useMutation({
  mutationFn: async () => {
    const payload = {
      name: formName.value,
      description: formDescription.value,
      price: formPrice.value,
      category: formCategory.value,
      brand: formBrand.value,
      image_url: formImageUrl.value,
      stock: formStock.value,
    };

    if (editingProduct.value) {
      const { error } = await supabase
        .from("products")
        .update(payload)
        .eq("id", editingProduct.value.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("products").insert(payload);
      if (error) throw error;
    }
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    showForm.value = false;
    resetForm();
    toast({
      title: editingProduct.value ? "Товар обновлён" : "Товар добавлен",
    });
  },
  onError: (err) => {
    toast({
      title: "Ошибка",
      description: String(err),
      variant: "destructive",
    });
  },
});

const statusMap: Record<string, string> = {
  pending: "Ожидает",
  processing: "В обработке",
  shipped: "Отправлен",
  delivered: "Доставлен",
  cancelled: "Отменён",
};
</script>

<template>
  <div class="space-y-6 px-3 py-4 md:px-0">
    <div class="flex items-center gap-2">
      <ShieldCheck class="h-6 w-6 text-primary" />
      <h1 class="text-2xl font-bold">Админ-панель</h1>
    </div>

    <div class="grid gap-2 border-b md:flex md:flex-wrap">
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'catalog'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'catalog'"
      >
        <LayoutGrid class="h-4 w-4" />
        Каталог
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'stories'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'stories'"
      >
        <Megaphone class="h-4 w-4" />
        Stories
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'orders'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'orders'"
      >
        <ShoppingBag class="h-4 w-4" />
        Заказы
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'analytics'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'analytics'"
      >
        <BarChart3 class="h-4 w-4" />
        Аналитика
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'users'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'users'"
      >
        <Users class="h-4 w-4" />
        Пользователи
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'promo'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'promo'"
      >
        <BadgePercent class="h-4 w-4" />
        Промо
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'delivery'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'delivery'"
      >
        <MapPinned class="h-4 w-4" />
        Доставка
      </button>
      <button
        :class="[
          'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'site'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        ]"
        @click="activeTab = 'site'"
      >
        <MapPinned class="h-4 w-4" />
        Сайт
      </button>
    </div>

    <div v-if="activeTab === 'catalog'" class="space-y-4">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="tab in catalogTabs"
          :key="tab"
          :class="[
            'rounded-full px-4 py-2 text-sm font-semibold transition',
            activeCatalogTab === tab
              ? 'bg-orange-500 text-white'
              : 'bg-muted text-muted-foreground hover:bg-muted/80',
          ]"
          @click="
            activeCatalogTab = tab;
            formCategory = tab;
          "
        >
          {{ tab }}
        </button>
      </div>

      <Card class="space-y-4 p-4">
        <div class="text-sm font-semibold">Добавить новую категорию</div>
        <div class="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div class="space-y-2">
            <label class="text-sm font-medium">Название</label>
            <Input v-model="newCategoryName" placeholder="Кофе и чай" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Слаг</label>
            <Input v-model="newCategorySlug" placeholder="coffee-and-tea" />
          </div>
          <Button @click="addCategory">Добавить</Button>
        </div>
      </Card>

      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold">Управление каталогом</h2>
          <p class="text-sm text-muted-foreground">
            Все категории построены как отдельные вкладки внутри админки.
          </p>
        </div>
        <Button @click="openNew">
          <Plus class="mr-2 h-4 w-4" />
          Добавить товар
        </Button>
      </div>

      <Transition
        enter-active-class="transition-all duration-200"
        leave-active-class="transition-all duration-150"
        enter-from-class="opacity-0 -translate-y-2"
        leave-to-class="opacity-0 -translate-y-2"
      >
        <Card v-if="showForm" class="space-y-4 p-6">
          <h3 class="font-semibold">
            {{ editingProduct ? "Редактировать товар" : "Новый товар" }}
          </h3>
          <div class="grid gap-4 md:grid-cols-2">
            <div class="space-y-2">
              <label class="text-sm font-medium">Название</label>
              <Input v-model="formName" placeholder="Название товара" />
            </div>
            <div class="space-y-2">
              <label class="text-sm font-medium">Цена</label>
              <Input v-model="formPrice" type="number" placeholder="0" />
            </div>
            <div class="space-y-2">
              <label class="text-sm font-medium">Категория</label>
              <select
                v-model="formCategory"
                class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-orange-500"
              >
                <option v-for="cat in categoryOptions" :key="cat" :value="cat">
                  {{ cat }}
                </option>
              </select>
            </div>
            <div class="space-y-2">
              <label class="text-sm font-medium">Бренд</label>
              <Input v-model="formBrand" placeholder="Бренд" />
            </div>
            <div class="space-y-2">
              <label class="text-sm font-medium">URL изображения</label>
              <Input v-model="formImageUrl" placeholder="https://..." />
            </div>
            <div class="space-y-2">
              <label class="text-sm font-medium">На складе</label>
              <Input v-model="formStock" type="number" placeholder="0" />
            </div>
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Описание</label>
            <Textarea v-model="formDescription" placeholder="Описание товара" />
          </div>
          <div class="flex gap-2">
            <Button :disabled="savingProduct" @click="saveProduct()">
              {{ savingProduct ? "Сохранение..." : "Сохранить" }}
            </Button>
            <Button
              variant="outline"
              @click="
                showForm = false;
                resetForm();
              "
            >
              Отмена
            </Button>
          </div>
        </Card>
      </Transition>

      <div v-if="productsLoading" class="text-muted-foreground">
        Загрузка...
      </div>
      <div v-else class="space-y-2">
        <Card
          v-for="p in filteredProducts"
          :key="p.id"
          class="flex items-center gap-4 p-4"
        >
          <img
            :src="p.image_url"
            :alt="p.name"
            class="h-12 w-12 rounded object-cover shrink-0"
          />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium">{{ p.name }}</p>
            <p class="text-xs text-muted-foreground">
              {{ p.category }} · {{ p.brand }}
            </p>
          </div>
          <span class="whitespace-nowrap text-sm font-semibold">{{
            formatPrice(p.price)
          }}</span>
          <Badge>{{ p.stock }} шт</Badge>
          <Button variant="ghost" size="icon" @click="openEdit(p)">
            <Pencil class="h-4 w-4" />
          </Button>
        </Card>
      </div>
    </div>

    <div v-else-if="activeTab === 'stories'" class="space-y-4">
      <div class="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card class="space-y-4 p-4">
          <div class="flex items-center gap-2 text-sm font-semibold">
            <ImageIcon class="h-4 w-4 text-orange-500" />
            Редактор stories
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Заголовок</label>
            <Input v-model="storyTitle" placeholder="Например: Комбо день" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Описание</label>
            <Textarea
              v-model="storySubtitle"
              placeholder="Короткий текст для карточки"
            />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Изображение</label>
            <Input v-model="storyImage" placeholder="https://..." />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Категория</label>
            <Input v-model="storyCategory" placeholder="Пиццы" />
          </div>
          <Button @click="addStory">
            <Plus class="mr-2 h-4 w-4" />
            Добавить story
          </Button>
        </Card>

        <div class="space-y-2">
          <Card
            v-for="story in stories"
            :key="story.id"
            class="overflow-hidden p-0"
          >
            <div class="grid gap-0 md:grid-cols-[180px_1fr]">
              <img
                :src="story.image"
                :alt="story.title"
                class="h-full w-full object-cover"
              />
              <div class="p-4">
                <div class="mb-2 flex items-center justify-between gap-2">
                  <span
                    class="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-bold uppercase text-orange-600"
                    >{{ story.category }}</span
                  >
                  <button
                    class="text-xs text-destructive"
                    @click="removeStory(story.id)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
                <div class="text-sm font-bold">{{ story.title }}</div>
                <div class="mt-1 text-xs text-muted-foreground">
                  {{ story.subtitle }}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'orders'" class="space-y-3">
      <div v-if="ordersLoading" class="text-muted-foreground">
        Загрузка заказов...
      </div>
      <div v-else class="space-y-2">
        <Card v-for="order in orders" :key="order.id" class="p-4">
          <div
            class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <div class="text-sm font-semibold">
                Заказ №{{ order.id.slice(0, 6) }}
              </div>
              <div class="text-xs text-muted-foreground">
                {{ order.address }}
              </div>
            </div>
            <div class="flex items-center gap-2">
              <Badge>{{ statusMap[order.status || "pending"] }}</Badge>
              <span class="text-sm font-semibold">{{
                formatPrice(order.total)
              }}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>

    <div
      v-else-if="activeTab === 'analytics'"
      class="grid gap-4 md:grid-cols-3"
    >
      <Card class="p-4">
        <div class="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Выручка
        </div>
        <div class="mt-2 text-2xl font-black">
          {{ formatPrice(totalRevenue) }}
        </div>
      </Card>
      <Card class="p-4">
        <div class="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Доставлено
        </div>
        <div class="mt-2 text-2xl font-black">{{ completedOrders }}</div>
      </Card>
      <Card class="p-4">
        <div class="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Товаров в каталоге
        </div>
        <div class="mt-2 text-2xl font-black">{{ products?.length ?? 0 }}</div>
      </Card>
    </div>

    <div v-else-if="activeTab === 'users'" class="space-y-2">
      <div v-if="usersLoading" class="text-muted-foreground">
        Загрузка пользователей...
      </div>
      <div v-else class="space-y-2">
        <Card
          v-for="profile in users"
          :key="profile.id"
          class="flex items-center justify-between p-4"
        >
          <div>
            <div class="text-sm font-semibold">
              {{ profile.full_name || "Без имени" }}
            </div>
            <div class="text-xs text-muted-foreground">
              {{ profile.email || "Нет email" }}
            </div>
          </div>
          <Badge>{{ profile.role || "user" }}</Badge>
        </Card>
      </div>
    </div>

    <div v-else-if="activeTab === 'promo'" class="space-y-4">
      <Card class="space-y-4 p-4">
        <div class="text-sm font-semibold">Промо-баннер</div>
        <div class="space-y-2">
          <label class="text-sm font-medium">Заголовок</label>
          <Input v-model="promoTitle" placeholder="Соберите свой день вкусно" />
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium">Описание</label>
          <Textarea v-model="promoSubtitle" placeholder="Промо-описание" />
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium">Изображение</label>
          <Input v-model="promoImage" placeholder="https://..." />
        </div>
        <Button @click="savePromoSettings">
          <Plus class="mr-2 h-4 w-4" />
          Сохранить промо
        </Button>
      </Card>
    </div>

    <div v-else-if="activeTab === 'delivery'" class="space-y-4">
      <Card class="space-y-4 p-4">
        <div class="text-sm font-semibold">Зоны и районы доставки</div>
        <div class="space-y-2">
          <label class="text-sm font-medium">Список зон</label>
          <Textarea
            v-model="deliveryZones"
            placeholder="Центр, Сити, МКАД..."
          />
        </div>
        <Button @click="saveDeliveryZones">
          <MapPinned class="mr-2 h-4 w-4" />
          Сохранить зоны
        </Button>
      </Card>
    </div>

    <div v-else-if="activeTab === 'site'" class="space-y-4">
      <Card class="space-y-4 p-4">
        <div class="text-sm font-semibold">Общие настройки сайта</div>
        <div class="grid gap-4 md:grid-cols-2">
          <div class="space-y-2">
            <label class="text-sm font-medium">Название сайта</label>
            <Input v-model="siteName" placeholder="Dodo Pizza" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Телефон</label>
            <Input v-model="sitePhone" placeholder="+7 (800) 700-90-10" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Регион</label>
            <Input v-model="siteRegion" placeholder="Астана" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Адрес</label>
            <Input
              v-model="siteAddress"
              placeholder="Астана, пр. Республики 12"
            />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Строка доставки</label>
            <Input
              v-model="siteDeliveryLine"
              placeholder="60 минут или пицца бесплатно"
            />
          </div>
          <div class="space-y-2 md:col-span-2">
            <label class="text-sm font-medium">Подзаголовок/описание</label>
            <Textarea
              v-model="siteTagline"
              placeholder="Описание сайта для футера"
            />
          </div>
        </div>
        <Button @click="saveSiteSettings">
          <Pencil class="mr-2 h-4 w-4" />
          Сохранить настройки сайта
        </Button>
      </Card>
    </div>
  </div>
</template>
