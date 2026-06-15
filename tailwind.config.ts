import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Cool, premium neutral foundation (one consistent gray family)
        canvas: "#F8F9FB",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#15161A",
          soft: "#5B5F6B",
          faint: "#9CA0AC",
        },
        line: "#E9EAEF",
        // Refined brand accent — deep emerald, confident but calm
        brand: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
          900: "#064E3B",
        },
        positive: "#059669",
        negative: "#DC2626",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        // Shadows tinted with the cool neutral hue, not pure black
        card: "0 1px 2px rgba(20,26,45,0.04), 0 1px 3px rgba(20,26,45,0.05)",
        lift: "0 8px 28px -8px rgba(20,26,45,0.12), 0 3px 8px -4px rgba(20,26,45,0.06)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
