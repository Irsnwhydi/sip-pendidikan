import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const c = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem" },
    extend: {
      fontFamily: { sans: ["var(--font-jakarta)", "system-ui", "sans-serif"] },
      colors: {
        background: c("background"),
        foreground: c("foreground"),
        card: { DEFAULT: c("card"), foreground: c("card-foreground") },
        popover: { DEFAULT: c("card"), foreground: c("card-foreground") },
        muted: { DEFAULT: c("muted"), foreground: c("muted-foreground") },
        sidebar: { DEFAULT: c("sidebar"), foreground: c("sidebar-foreground"), muted: c("sidebar-muted") },
        border: c("border"),
        input: c("input"),
        ring: c("ring"),
        primary: { DEFAULT: c("primary"), hover: c("primary-hover"), soft: c("primary-soft"), foreground: c("primary-foreground") },
        secondary: { DEFAULT: c("secondary"), soft: c("secondary-soft"), foreground: c("secondary-foreground") },
        accent: { DEFAULT: c("accent"), soft: c("accent-soft"), foreground: c("accent-foreground") },
        success: { DEFAULT: c("success"), soft: c("success-soft"), foreground: c("success-foreground") },
        warning: { DEFAULT: c("warning"), soft: c("warning-soft"), foreground: c("warning-foreground") },
        danger: { DEFAULT: c("danger"), soft: c("danger-soft"), foreground: c("danger-foreground") },
        info: { DEFAULT: c("info"), soft: c("info-soft"), foreground: c("info-foreground") },
        neutral: {
          50: c("neutral-50"), 100: c("neutral-100"), 200: c("neutral-200"), 300: c("neutral-300"),
          400: c("neutral-400"), 500: c("neutral-500"), 600: c("neutral-600"), 700: c("neutral-700"),
          800: c("neutral-800"), 900: c("neutral-900"),
        },
        chart: { 1: c("chart-1"), 2: c("chart-2"), 3: c("chart-3"), 4: c("chart-4"), 5: c("chart-5"), 6: c("chart-6") },
      },
      borderRadius: { lg: "0.5rem", md: "0.375rem", sm: "0.25rem" },
      boxShadow: { card: "0 1px 2px 0 rgb(15 23 42 / 0.05)" },
    },
  },
  plugins: [animate],
};
export default config;
