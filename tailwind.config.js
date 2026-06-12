/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#0F1117',
        card: '#1A1D26',
        border: '#2B2F3A',
        primary: '#7C5CFC',
        accent: '#00C2FF',
        text: '#F5F7FA',
        subtext: '#9AA4B2',
      },
      fontFamily: {
        sans: ['Pretendard Variable', 'Pretendard', 'Inter', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
}
