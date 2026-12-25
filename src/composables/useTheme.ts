import { computed, ref, watchEffect } from 'vue'

import { applyMarkdownTheme } from '@/styles/markdown-theme'

function readInitialDark() {
  const saved = localStorage.getItem('theme')
  if (saved === 'dark') return true
  if (saved === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const isDark = ref(readInitialDark())

watchEffect(() => {
  document.documentElement.dataset.theme = isDark.value ? 'dark' : 'light'
  applyMarkdownTheme(isDark.value)
})

export function useTheme() {
  const theme = computed(() => (isDark.value ? 'dark' : 'light'))

  function setDark(value: boolean) {
    isDark.value = value
    localStorage.setItem('theme', value ? 'dark' : 'light')
  }

  function toggleTheme() {
    setDark(!isDark.value)
  }

  return { isDark, theme, setDark, toggleTheme }
}
