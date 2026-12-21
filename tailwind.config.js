/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Unbounded Variable", "Manrope Variable", "sans-serif"],
        sans: ["Manrope Variable", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      colors: {
        /* shadcn-vue CSS переменные */
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          strong: "hsl(var(--primary-strong))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
        "2xl": "1rem",
        "3xl": "1.5rem",
        /* крупные карточки-панели (оформление, главная) */
        panel: "1.75rem",
      },
      backgroundImage: {
        /* тёмный баннер в шапке страниц (оформление заказа) */
        hero: "linear-gradient(135deg, hsl(var(--hero-from)) 0%, hsl(var(--hero-via)) 50%, hsl(var(--hero-to)) 100%)",
        /* мягкое свечение бренда сверху страницы */
        "glow-top": "radial-gradient(circle at top, hsl(var(--primary) / 0.14), transparent 34%)",
      },
      boxShadow: {
        card: "0 2px 12px 0 rgba(0,0,0,0.08)",
        "card-hover": "0 8px 24px 0 rgba(0,0,0,0.12)",
        header: "0 1px 0 0 hsl(var(--border))",
        panel: "0 12px 40px -30px hsl(var(--hero-via) / 0.4)",
        hero: "0 20px 70px -35px hsl(var(--hero-via) / 0.95)",
      },
      keyframes: {
        "cart-bounce": {
          "0%, 100%": { transform: "scale(1)" },
          "40%": { transform: "scale(1.3)" },
          "60%": { transform: "scale(0.9)" },
        },
        "slide-up": {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "card-in": {
          "0%": { opacity: "0", transform: "translateY(16px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "dialog-in": {
          "0%": { transform: "translateY(12px) scale(0.97)", opacity: "0" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
        "drawer-in": { "0%": { transform: "translateX(100%)" }, "100%": { transform: "translateX(0)" } },
        "sheet-up": { "0%": { transform: "translateY(100%)" }, "100%": { transform: "translateY(0)" } },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
        "card-in": "card-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) backwards",
        "dialog-in": "dialog-in 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        "drawer-in": "drawer-in 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
        "sheet-up": "sheet-up 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        "cart-bounce": "cart-bounce 0.4s ease",
        "slide-up": "slide-up 0.25s ease",
      },
    },
  },
  plugins: [],
};
