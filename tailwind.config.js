/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--primary)",
          hover: "var(--primary-hover)",
        },
        accent: {
          DEFAULT: "var(--accent)",
        },
        bg: {
          DEFAULT: "var(--bg)",
        },
        card: {
          DEFAULT: "var(--card)",
        },
        border: {
          DEFAULT: "var(--border)",
        },
        text: {
          DEFAULT: "var(--text)",
        },
        muted: {
          DEFAULT: "var(--muted)",
        },
        owed: {
          DEFAULT: "var(--owed)",
        },
        owe: {
          DEFAULT: "var(--owe)",
        },
        danger: {
          DEFAULT: "var(--danger)",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "'Noto Sans Devanagari'", "sans-serif"],
        devanagari: ["'Noto Sans Devanagari'", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(0, 0, 0, 0.05), 0 2px 6px -1px rgba(0, 0, 0, 0.02)",
        softHover: "0 10px 25px -3px rgba(0, 0, 0, 0.08), 0 4px 10px -2px rgba(0, 0, 0, 0.04)",
      },
    },
  },
  plugins: [],
}
