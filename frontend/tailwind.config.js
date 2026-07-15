/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#071437',
        muted: '#78829d',
        line: '#dbdfe9',
        brand: {
          blue: '#1b84ff',
          navy: '#252f4a',
          gold: '#f6b100',
          green: '#17c653',
          orange: '#ff6f1e',
        },
        panel: '#f5f7fb',
      },
      boxShadow: {
        soft: '0 18px 45px rgba(15, 42, 81, 0.08)',
        card: '0 3px 4px rgba(0, 0, 0, 0.03)',
        float: '0 12px 28px rgba(7, 20, 55, 0.09)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
