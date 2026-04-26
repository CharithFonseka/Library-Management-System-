/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', "system-ui", "Segoe UI", "sans-serif"],
        display: ['"Outfit"', "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#f0f4ff",
          100: "#e0e9ff",
          200: "#c7d6fe",
          500: "#4a6fa5",
          600: "#3d5d8c",
          800: "#1e3a5f",
          900: "#152a45",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(30, 58, 95, 0.06), 0 4px 16px rgba(30, 58, 95, 0.08)",
        "card-lg": "0 4px 6px rgba(30, 58, 95, 0.05), 0 12px 40px rgba(30, 58, 95, 0.1)",
        nav: "0 4px 20px rgba(15, 42, 70, 0.15)",
      },
    },
  },
  plugins: [],
};
