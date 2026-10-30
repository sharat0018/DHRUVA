import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        aicte: {
          blue: '#0B3B60',
          orange: '#FF6F00',
          navy: '#051B2C',
          light: '#F4F7FA',
        },
        dhruva: {
          navy: '#09233B',
          dark: '#061828',
          amber: '#E37318',
          light: '#FFF8F1',
        },
      },
    },
  },
  plugins: [],
};

export default config;

