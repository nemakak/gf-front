/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#041A12', bgSoft: '#072A1D', card: '#07241A', cardHover: '#0B3324',
        border1: '#24402F', border2: '#5C4F1E', borderGlow: '#D4AF37',
        accent: '#D4AF37', accentSoft: '#C9A959', title: '#F7F3E8', muted: '#A9A27A', muted2: '#C9A959',
        ruby: '#8F1426', gold: '#D4AF37', goldLight: '#F7E2A6',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        product: ['Onest', 'system-ui', 'sans-serif'],
        btn: ['Unbounded', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
