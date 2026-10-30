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
      },
    },
  },
  plugins: [],
};

export default config;

