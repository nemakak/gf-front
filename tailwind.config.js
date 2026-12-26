/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#071814', bgSoft: '#191C21', card: '#1A1D22', cardHover: '#23262B',
        border1: '#292C32', border2: '#393B42', borderGlow: '#D4AF37',
        accent: '#D4AF37', accentSoft: '#BCC1CB', title: '#FFFFFF', muted: '#9CA3AF', muted2: '#BCC1CB',
        ruby: '#5A1F35', gold: '#D4AF37', goldLight: '#F3E5AB',
      },
      fontFamily: {
        sans: ['Manrope Variable', 'system-ui', 'sans-serif'],
        product: ['Manrope Variable', 'system-ui', 'sans-serif'],
        btn: ['Manrope Variable', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
