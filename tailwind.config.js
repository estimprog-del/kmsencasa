/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cockpit: {
          950: '#070a0f',
          900: '#0b0f16',
          850: '#0f141d',
          800: '#131a25',
          700: '#1b2432',
          600: '#243041',
          500: '#34445a',
        },
        accent: {
          DEFAULT: '#22d3ee',
          soft: '#67e8f9',
          dim: '#0e7490',
        },
        power: {
          z1: '#64748b',
          z2: '#38bdf8',
          z3: '#22c55e',
          z4: '#eab308',
          z5: '#f97316',
          z6: '#ef4444',
          z7: '#a855f7',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"SFMono-Regular"', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        cockpit: '0 0 0 1px rgba(148, 163, 184, 0.08), 0 18px 60px -24px rgba(0, 0, 0, 0.9)',
        glow: '0 0 24px -6px rgba(34, 211, 238, 0.55)',
      },
      animation: {
        'pulse-fast': 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
