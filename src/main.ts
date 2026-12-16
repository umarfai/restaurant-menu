import { createApp } from "vue";
import { createPinia } from "pinia";
import { VueQueryPlugin } from "@tanstack/vue-query";
import App from "./App.vue";
import router from "./router";
import "@/assets/main.css";
import { loadFontsLater } from "@/lib/fonts";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(VueQueryPlugin);

app.config.errorHandler = (err, _instance, info) => {
  console.error("Global error:", err, info);
};

app.mount("#app");

loadFontsLater();
