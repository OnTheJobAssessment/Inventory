/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      borderRadius: { lg: '14px', xl: '24px', '2xl': '28px' },
      colors: {
        ink: '#1C2321',
        slate: {
          850: '#172025',
        },
        brand: {
          50: '#f1f8f4',
          100: '#dcebe3',
          200: '#bfe6cc',
          300: '#7fdc97',
          400: '#4cbd74',
          500: '#2f9e5b',
          600: '#25784a',
          700: '#1f6340',
          800: '#285640',
          900: '#173f30',
        },
        amber: {
          400: '#4cbd74',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
