import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/styles/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-interface)', 'Segoe UI', 'Roboto', 'Inter', 'Noto Sans', '-apple-system', 'sans-serif'],
        serif: ['var(--font-display)', 'Georgia', 'Times New Roman', 'serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#1F497D',
          hover: '#16365C',
        },
        accent: {
          DEFAULT: '#E87A2E',
          hover: '#C6621B',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          subtle: '#EEF3F9',
          border: '#D2DFEE',
        },
        govText: {
          DEFAULT: '#262626',
          muted: '#595959',
        },
        aicte: {
          blue: '#1F497D',
          orange: '#E87A2E',
          navy: '#102A45',
          light: '#EEF3F9',
        },
      },
      spacing: {
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '6': '24px',
        '8': '32px',
        '12': '48px',
      },
    },
  },
  plugins: [],
};

export default config;
