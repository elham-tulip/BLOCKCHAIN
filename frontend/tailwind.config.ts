import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#F5F1E8',
          soft: '#FAF8F3',
          deep: '#EDE7D9',
        },
        beige: {
          DEFAULT: '#E8D8C3',
          muted: '#DFCCB3',
        },
        forest: {
          DEFAULT: '#174C3C',
          dark: '#10372B',
          light: '#22634F',
        },
        sage: {
          DEFAULT: '#DCE9DE',
          soft: '#ECF3ED',
          border: '#C2D5C5',
        },
        gold: {
          DEFAULT: '#C69B52',
          dark: '#A37C3A',
          soft: '#F3EAD7',
        },
        charcoal: {
          DEFAULT: '#252B29',
          muted: '#525C58',
          subtle: '#6E7874',
        },
      },
      fontFamily: {
        serif: ['"Lora"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      maxWidth: {
        site: '1200px',
      },
      borderRadius: {
        card: '0.5rem',
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(23, 76, 60, 0.06), 0 1px 2px rgba(23, 76, 60, 0.04)',
        elevated: '0 10px 30px -12px rgba(23, 76, 60, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
