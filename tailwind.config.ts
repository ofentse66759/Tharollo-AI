import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: { colors: { navy: '#0F2747', royal: '#2563EB' }, fontFamily: { sans: ['var(--font-inter)', 'system-ui', 'sans-serif'] } } },
} satisfies Config;
