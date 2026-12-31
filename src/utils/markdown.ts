import MarkdownIt from 'markdown-it'
import { katex } from '@mdit/plugin-katex'
import markdownItSub from 'markdown-it-sub'
import markdownItSup from 'markdown-it-sup'

const KATEX_MACROS: Record<string, string> = {
  '\\dif': '\\mathop{}\\!\\mathrm{d}',
  '\\dx': '\\dif{x}',
  '\\dy': '\\dif{y}',
  '\\dz': '\\dif{z}',
  '\\dt': '\\dif{t}',
  '\\du': '\\dif{u}',
  '\\dv': '\\dif{v}',
  '\\E': '\\mathrm{e}',
  '\\e': '\\mathrm{e}',
  '\\I': '\\mathrm{i}',
  '\\i': '\\mathrm{i}',
  '\\qed': '\\blacksquare',
  '\\qedsymbol': '\\blacksquare',
  '\\T': '\\mathrm{T}',
  '\\trans': '\\mathrm{T}',
  '\\paren': '\\left(#1\\right)',
  '\\abs': '\\left\\lvert#1\\right\\rvert',
  '\\lcm': '\\operatorname{lcm}',
  '\\U': '\\mathbb{U}',
  '\\C': '\\mathbb{C}',
  '\\Q': '\\mathbb{Q}',
}

const md = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: false,
})
  .use(katex, {
    output: 'html',
    throwOnError: false,
    // Supports $...$, $$...$$, \(...\), \[...\]
    delimiters: 'all',
    macros: KATEX_MACROS,
  })
  .use(markdownItSub)
  .use(markdownItSup)

const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  if (token) {
    token.attrSet('target', '_blank')
    const rel = token.attrGet('rel')
    const extra = 'noopener noreferrer'
    token.attrSet('rel', rel ? `${rel} ${extra}` : extra)
  }
  return defaultLinkOpen(tokens, idx, options, env, self)
}

const defaultImageRender =
  md.renderer.rules.image ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  if (!token) return defaultImageRender(tokens, idx, options, env, self)

  const srcIndex = token.attrIndex('src')
  if (srcIndex >= 0 && token.attrs) {
    const originalSrc = String(token.attrs[srcIndex]?.[1] ?? '')
    const isAbsolute =
      !originalSrc ||
      originalSrc.startsWith('/') ||
      originalSrc.startsWith('#') ||
      originalSrc.startsWith('data:') ||
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(originalSrc)

    if (!isAbsolute) {
      const envBase = (env as { imageBasePath?: string } | undefined)?.imageBasePath || ''
      const globalBase =
        typeof window !== 'undefined'
          ? ((window as Window & { __markdownImageBasePath?: string }).__markdownImageBasePath ??
            '')
          : ''
      const base = envBase || globalBase
      if (base && base.endsWith('/')) {
        const src = originalSrc.replace(/^\.\/+/, '')
        token.attrs[srcIndex]![1] = base + src
      }
    }
  }
  return defaultImageRender(tokens, idx, options, env, self)
}

export function renderMarkdown(source: string, imageBasePath = '') {
  const basePath =
    imageBasePath ||
    (typeof window !== 'undefined'
      ? ((window as Window & { __markdownImageBasePath?: string }).__markdownImageBasePath ?? '')
      : '')
  return md.render((source || '').trim(), { imageBasePath: basePath })
}
