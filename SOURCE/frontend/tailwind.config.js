/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'sportify-green': 'hsl(84, 76%, 47%)',
        primary: {
          DEFAULT: '#8AD31D', // Lime Green
          dark: '#6FA015', // Darker variant for hover states
        },
      },
    },
  },
  plugins: [],
}
