/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#00C896',
          dark: '#00A57B',
          light: '#E6FAF5',
        },
        background: '#F8FAFB',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#0F172A',
          secondary: '#475569',
          tertiary: '#94A3B8',
        },
        line: '#E2E8F0',
        danger: '#EF4444',
        warning: '#F59E0B',
        info: '#3B82F6',
        macro: {
          protein: '#3B82F6',
          carbs: '#F59E0B',
          fat: '#A855F7',
        },
      },
      fontFamily: {
        cairo: ['Cairo_400Regular'],
        'cairo-semibold': ['Cairo_600SemiBold'],
        'cairo-bold': ['Cairo_700Bold'],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
      },
    },
  },
  plugins: [],
};
