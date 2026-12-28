(() => {
  let theme = 'dark'
  try {
    theme = window.localStorage.getItem('ffviii-theme') ?? 'dark'
  } catch {
    // Dark remains available when the browser blocks storage.
  }
  const root = document.documentElement
  root.classList.toggle('dark', theme !== 'light')
  root.classList.toggle('light', theme === 'light')
})()
