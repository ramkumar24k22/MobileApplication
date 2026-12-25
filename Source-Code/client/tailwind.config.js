/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gh: {
          canvas: '#0d1117',
          inset: '#010409',
          surface: '#161b22',
          hover: '#1c2128',
          subtle: '#21262d',
          border: '#30363d',
          borderMuted: '#21262d',
          text: '#e6edf3',
          secondary: '#8b949e',
          muted: '#6e7681',
          accent: '#58a6ff',
          green: '#238636',
          greenBright: '#3fb950',
          greenHover: '#2ea043',
          purple: '#a371f7',
          amber: '#d29922',
          red: '#f85149',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
