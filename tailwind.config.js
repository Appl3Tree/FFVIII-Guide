import colors from 'tailwindcss/colors.js'

const accentFamilies = ['amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'neutral', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet', 'yellow']
const accentRoles = {
  50: 'ink', 100: 'ink', 200: 'ink', 300: 'ink',
  400: 'accent', 500: 'accent', 600: 'accent',
  900: 'strong-tint', 950: 'tint',
}

const terminalSlate = {
  ...colors.slate,
  400: '#b0bed0',
  500: '#8799b1',
  600: '#71839c',
  700: '#475569',
  800: '#313947',
  900: '#1d222d',
  950: '#12151c',
}

// Keep opacity modifiers available on the themed palettes.
function themedScale(family, roles = {}, palette = colors[family]) {
  return Object.fromEntries(Object.entries(palette).map(([shade, hex]) => {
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
        slate: themedScale('slate', {}, terminalSlate),
        ...Object.fromEntries(accentFamilies.map(family => [family, themedScale(family, accentRoles)])),
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      // Garden hardware has the same shallow tooling radius at every window size.
      borderRadius: Object.fromEntries(['sm', 'DEFAULT', 'md', 'lg', 'xl', '2xl', '3xl'].map(size => [size, '2px'])),
      maxWidth: {
        prose: '75ch',
      },
    },
  },
  plugins: [],
}
