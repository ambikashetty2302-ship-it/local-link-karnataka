import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        maroon: {
          DEFAULT: "#7A1F2B",
          dark: "#5E1620",
        },
        turmeric: {
          DEFAULT: "#D99A1E",
          soft: "#F7ECD2",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "var(--font-noto-kannada)",
          "system-ui",
          "sans-serif",
        ],
        heading: [
          "var(--font-fraunces)",
          "var(--font-noto-kannada)",
          "Georgia",
          "serif",
        ],
        serif: [
          "var(--font-fraunces)",
          "var(--font-noto-kannada)",
          "Georgia",
          "serif",
        ],
        kannada: ["var(--font-noto-kannada)", "var(--font-inter)", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "calc(var(--radius) + 4px)",
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(31, 26, 23, 0.06), 0 2px 8px -2px rgba(31, 26, 23, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
