/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // BOS brand palette — industrial clarity
        brand: {
          50:  '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d6fe',
          300: '#a5b8fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        // Status colours — hardcoded for operational clarity, never change
        status: {
          created:           '#94a3b8', // slate-400
          'material-confirmed': '#60a5fa', // blue-400
          released:          '#a78bfa', // violet-400
          'in-progress':     '#34d399', // emerald-400
          qc:                '#fbbf24', // amber-400
          packing:           '#fb923c', // orange-400
          'ready-dispatch':  '#4ade80', // green-400
          dispatched:        '#86efac', // green-300
          invoiced:          '#d1fae5', // green-100 bg
        },
        // Client class colours — used everywhere, must be consistent
        class: {
          a: '#ef4444', // red-500 — top priority, visible
          b: '#f59e0b', // amber-500
          c: '#6b7280', // gray-500
        },
        // Alert colours
        alert: {
          flag:       '#f59e0b', // amber
          escalation: '#ef4444', // red
          note:       '#6b7280', // gray
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};
