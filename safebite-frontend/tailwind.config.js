/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      colors: {
        brand: '#1DBF73', // buttons and good news
        page: '#0A0A0A', // background of every page
        card: '#121212', // boxes on it
      },
    },
  },
  plugins: [],
};
