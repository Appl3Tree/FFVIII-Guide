import colors from 'tailwindcss/colors.js'

const accentFamilies = ['amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'neutral', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet', 'yellow']
const accentRoles = {
  50: 'ink', 100: 'ink', 200: 'ink', 300: 'ink',
  400: 'accent', 500: 'accent', 600: 'accent',
  900: 'strong-tint', 950: 'tint',
}

// Keep Tailwind's colors in dark mode and preserve opacity modifiers in both themes.
function themedScale(family, roles = {}) {
  return Object.fromEntries(Object.entries(colors[family]).map(([shade, hex]) => {
    const rgb = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16)).join(' ')
    return [shade, `rgb(var(--light-${family}-${roles[shade] ?? shade}, ${rgb}) / <alpha-value>)`]
  }))
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: themedScale('slate'),
        ...Object.fromEntries(accentFamilies.map(family => [family, themedScale(family, accentRoles)])),
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      maxWidth: {
        prose: '75ch',
      },
    },
  },
  plugins: [],
}
