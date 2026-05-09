import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'agro-dark': '#1a3a2a',
        'agro-darker': '#0f2818',
        'agro-bg': '#F8FAF5',
        'agro-green': '#22C55E',
        'agro-border': '#e8ede8',
        'agro-text': '#1a2e1a',
        'agro-muted': '#6b7b6b',
        'agro-subtle': '#9ca39c',
      },
      fontFamily: {
        sans: ["'Noto Sans'", "'Noto Sans Bengali'", 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
