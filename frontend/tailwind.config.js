/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ra: {
          bg:      '#0A0F1E',
          surface: '#111827',
          card:    '#1A2235',
          border:  '#1E2D45',
          teal:    '#00D4AA',
          amber:   '#F59E0B',
          red:     '#EF4444',
          green:   '#10B981',
          blue:    '#3B82F6',
          purple:  '#8B5CF6',
          sidebar: '#080D1A',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'fade-in':    'fadeIn 0.2s ease-out',
        'slide-up':   'slideUp 0.25s ease-out',
        'count-up':   'countUp 1.5s ease-out',
        'pulse-teal': 'pulseTeal 2s infinite',
        'march':      'marchingAnts 0.5s linear infinite',
      },
    },
  },
  plugins: [],
}
