import colors from 'tailwindcss/colors.js'

const accentFamilies = ['amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'neutral', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet', 'yellow']
const accentRoles = {
  50: 'ink', 100: 'ink', 200: 'ink', 300: 'ink',
  400: 'accent', 500: 'accent', 600: 'accent',
  900: 'strong-tint', 950: 'tint',
}

const terminalSlate = {
  ...colors.slate,
  300: '#d4dae4',
  400: '#b8c1ce',
  500: '#949fae',
  600: '#758091',
  700: '#515866',
  800: '#353943',
  900: '#23262d',
  950: '#14161b',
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
      // PS1 FFVIII machined metallic menu windows have crisp zero-radius bevels.
      borderRadius: Object.fromEntries(['sm', 'DEFAULT', 'md', 'lg', 'xl', '2xl', '3xl'].map(size => [size, '0px'])),
      maxWidth: {
        prose: '75ch',
      },
    },
  },
  plugins: [],
}
