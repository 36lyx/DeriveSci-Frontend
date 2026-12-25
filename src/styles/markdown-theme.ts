/**
 * Switch github-markdown-css light/dark stylesheets with the app theme.
 *
 * Feasible because both files target the same `.markdown-body` selectors;
 * loading only one at a time avoids rule conflicts. Vite `?url` gives a
 * stable hashed asset URL in production.
 */
import lightHref from 'github-markdown-css/github-markdown-light.css?url'
import darkHref from 'github-markdown-css/github-markdown-dark.css?url'

const LINK_ID = 'derivesci-github-markdown-theme'

function ensureLink(): HTMLLinkElement {
  let el = document.getElementById(LINK_ID) as HTMLLinkElement | null
  if (!el) {
    el = document.createElement('link')
    el.id = LINK_ID
    el.rel = 'stylesheet'
    document.head.appendChild(el)
  }
  return el
}

export function applyMarkdownTheme(isDark: boolean) {
  if (typeof document === 'undefined') return
  const el = ensureLink()
  const next = isDark ? darkHref : lightHref
  if (el.getAttribute('href') !== next) {
    el.setAttribute('href', next)
  }
}
