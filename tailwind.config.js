/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#07080b',
        panel: '#0f1117',
        raised: '#151924',
        edge: '#1f2430',
        ink: '#d8dce6',
        dim: '#7a8196',
        neon: { DEFAULT: '#fcee0a', soft: 'rgba(252,238,10,0.12)' },
        cyan: { DEFAULT: '#00f0ff', soft: 'rgba(0,240,255,0.12)' },
        hot: { DEFAULT: '#ff2a6d', soft: 'rgba(255,42,109,0.12)' },
        accent: '#fcee0a',
        accent2: '#00f0ff',
        tier: { low: '#7a8196', medium: '#00f0ff', high: '#fcee0a', ultra: '#ff2a6d' },
      },
      fontFamily: {
        mono: ['"Cascadia Mono"', '"Cascadia Code"', 'Consolas', 'ui-monospace', 'monospace'],
        sans: ['"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { hud: '0.18em' },
    },
  },
  plugins: [],
};
