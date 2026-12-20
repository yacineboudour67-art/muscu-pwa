/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0f1115',
        card: '#191c22',
        card2: '#22262e',
        line: '#2b2f38',
        week: '#E8821E',
        weekdim: '#b8661a',
        head: '#2F5496',
        headlight: '#3f6ac0',
        txt: '#e8eaed',
        muted: '#9aa0ac',
        good: '#2ecc71',
        warn: '#f1c40f',
        danger: '#e74c3c',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
