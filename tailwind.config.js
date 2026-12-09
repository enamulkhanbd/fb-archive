/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Present-day Facebook colors (2025/2026)
        'fb-blue': '#0866FF',
        'fb-blue-hover': '#0055E5',
        'fb-dark': '#0055E5',
        'fb-light': '#EBF5FF',
        'fb-gray': '#F0F2F5',
        'fb-gray-hover': '#E4E6EB',
        'fb-gray-dark': '#CED0D4',
        'fb-text': '#050505',
        'fb-text-light': '#65676B',
        // Dark mode surfaces
        'fb-dm-bg': '#18191A',
        'fb-dm-card': '#242526',
        'fb-dm-hover': '#3A3B3C',
        'fb-dm-border': '#3E4042',
        'fb-dm-text': '#E4E6EB',
        'fb-dm-text-light': '#B0B3B8',
      },
      fontFamily: {
        'sans': ['Segoe UI', 'Helvetica Neue', 'Helvetica', 'Arial', 'Noto Sans Bengali', 'sans-serif'],
      },
      boxShadow: {
        'fb-card': '0 1px 2px rgba(0, 0, 0, 0.1)',
        'fb-nav': '0 2px 4px rgba(0, 0, 0, 0.08)',
        'fb-popover': '0 12px 28px 0 rgba(0, 0, 0, 0.2), 0 2px 4px 0 rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
};
