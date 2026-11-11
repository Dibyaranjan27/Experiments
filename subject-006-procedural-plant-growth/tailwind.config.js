/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        nature: {
          50: '#f2f9f0',
          100: '#e1f2dd',
          200: '#c5e5be',
          300: '#9bd290',
          400: '#6eb75f',
          500: '#4d9b3e',
          600: '#3c7d2f',
          700: '#316328',
          800: '#2a4f23',
          900: '#244220',
          950: '#0f240c',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
