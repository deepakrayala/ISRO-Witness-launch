/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#040712',
          900: '#070D1F',
          850: '#0B132B',
          800: '#0F1A36',
          700: '#162447',
        },
        orbit: {
          blue: '#2563EB',
          electric: '#38BDF8',
          cyan: '#06B6D4',
          glow: '#22D3EE',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(2, 6, 23, 0.45)',
        'glow-cyan': '0 0 24px -4px rgba(34, 211, 238, 0.28)',
        'glow-blue': '0 0 32px -8px rgba(56, 189, 248, 0.35)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'orbit-slow': 'spin 60s linear infinite',
        'orbit-reverse': 'spin 90s linear infinite reverse',
        'fade-in': 'fadeIn 0.35s ease-out both',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
