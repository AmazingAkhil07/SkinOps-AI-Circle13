/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./*.{tsx,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        'tactical': {
          bg: '#000000',
          panel: '#0d0d0d',
          border: '#222222',
          accent: '#00ff41',
          dim: '#555555',
          alert: '#ff0033',
          warning: '#ffcc00'
        }
      },
      animation: {
        'pulse-fast': 'pulse 0.8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-slow': 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flicker': 'flicker 0.15s linear infinite',
        'scan': 'scan 8s linear infinite',
        'loading': 'loading 2s infinite',
        'data-scroll-fast': 'data-scroll 12s linear infinite',
        'data-scroll-slow': 'data-scroll 30s linear infinite',
        'scanline': 'scanline 10s linear infinite',
        'blink': 'blink 1s infinite',
        'fade-in': 'fade-in 0.3s ease-in',
      },
      keyframes: {
        flicker: {
          '0%, 19%, 21%, 23%, 25%, 54%, 56%, 100%': {
            textShadow: '0_0_10px_#00ff41, 0_0_5px_#00ff41'
          },
          '20%, 24%, 55%': {
            textShadow: 'none'
          }
        },
        scan: {
          '0%': {
            transform: 'translateY(-100%)'
          },
          '100%': {
            transform: 'translateY(100%)'
          }
        },
        'data-scroll': {
          '0%': { transform: 'translate3d(0, 0, 0)' },
          '100%': { transform: 'translate3d(0, -50%, 0)' }
        },
        loading: {
          '0%': { opacity: '0.5' },
          '50%': { opacity: '1' },
          '100%': { opacity: '0.5' }
        },
        scanline: {
          '0%': { transform: 'translate3d(0, -100%, 0)' },
          '100%': { transform: 'translate3d(0, 100%, 0)' }
        },
        blink: {
          '0%, 50%, 100%': { opacity: '1' },
          '25%, 75%': { opacity: '0' }
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        }
      }
    },
  },
  plugins: [],
}
