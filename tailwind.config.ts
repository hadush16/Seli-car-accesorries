import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0A0B0E',
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#1E222B',
          800: '#14171E',
          900: '#0F1116',
          950: '#0A0B0E',
        },
        seli: {
          blue: '#0066E6',
          'blue-light': '#2B84F5',
          'blue-dark': '#004EB3',
          red: '#E61E1E',
          'red-light': '#FF3B30',
          'red-dark': '#B81414',
        },
        electric: {
          DEFAULT: '#0066E6',
          light: '#2B84F5',
          dark: '#004EB3',
          royal: '#0047AB',
        },
        silver: {
          DEFAULT: '#CBD5E1',
          muted: '#94A3B8',
        },
        fitment: {
          DEFAULT: '#10B981',
          dark: '#059669',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(0, 102, 230, 0.38)',
        'glow-red': '0 0 24px -4px rgba(230, 30, 30, 0.38)',
        'glow-lg': '0 0 40px -6px rgba(0, 71, 171, 0.45)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
