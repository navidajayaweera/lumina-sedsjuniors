import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "Cormorant Garamond", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        void: "#020817",
        navy: {
          950: "#001233",
          900: "#001845",
          800: "#002855",
        },
        cobalt: {
          700: "#023E7D",
          600: "#0353A4",
          500: "#0466C8",
          400: "#2B85E4",
          300: "#60A5FA",
          200: "#93C5FD",
          100: "#DBEAFE",
        },
        lunar: {
          100: "#E0F2FE",
          200: "#BFDBFE",
          300: "#93C5FD",
        },
        editorial: {
          muted: "#7E98B8",
          secondary: "#9FB5D1",
          label: "#647D9E",
        },
      },
      borderRadius: {
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        "glass-rim": "inset 0 1px 0 rgba(224, 242, 254, 0.16)",
        "cobalt-glow":
          "inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 12px 36px -8px rgba(4, 102, 200, 0.68)",
        "spotlight-card":
          "inset 0 1px 0 rgba(224, 242, 254, 0.36), 0 24px 68px -22px rgba(4, 102, 200, 0.56)",
      },
    },
  },
  plugins: [],
};

export default config;
