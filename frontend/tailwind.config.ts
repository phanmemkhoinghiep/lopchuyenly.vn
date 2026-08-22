import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Lora', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        brush: ['Permanent Marker', 'cursive'],
        stamp: ['Special Elite', 'monospace'],
        handwriting: ['Dancing Script', 'cursive'],
        cursive: ['Caveat', 'Homemade Apple', 'Reenie Beanie', 'cursive'],
        pacifico: ['Pacifico', 'cursive'],
      },
      colors: {
        navy: '#1A365D',
        red: '#A93226',
        'red-dark': '#7A2419',
        'red-deep': '#5C1A12',
        paper: '#F4E8D6',
        'paper-dark': '#EBDAB9',
        'paper-deep': '#D9C39A',
        ink: '#1a1a1a',
        'ink-muted': '#6B5B47',
        pencil: '#9C8B6F',
      },
      boxShadow: {
        paper: '2px 3px 0 rgba(51, 51, 51, 0.18), 4px 8px 14px rgba(107, 91, 71, 0.18)',
        'paper-hover': '3px 5px 0 rgba(51, 51, 51, 0.22), 6px 14px 22px rgba(107, 91, 71, 0.24)',
        'stamp-ink': 'inset 0 0 14px rgba(122, 36, 25, 0.5)',
      },
    },
  },
  plugins: [],
};

export default config;