import { getSearchQuery } from '../utils/getQuery'
import type { SearchPlugin } from './plugin'

function createRhs(): HTMLElement {
  const $container = document.querySelector('#_0_app_content') || document.querySelector('#main')
  if (!$container) {
    throw new Error("Don't find render root")
  }
  const $rhs = document.createElement('div')
  $rhs.className = 'right-content-box'
  $container.appendChild($rhs)
  return $rhs
}

export function kagi(): SearchPlugin {
  return {
    name: 'kagi',
    match(url) {
      return url.origin === 'https://kagi.com' && url.pathname === '/search' && !!url.searchParams.get('q')
    },
    getQuery() {
      return getSearchQuery(['q'])
    },
    createRenderRoot() {
      const $rhs = (document.querySelector('.right-content-box') || createRhs()) as HTMLElement
      $rhs.style.setProperty('display', 'block', 'important')
      const $root = $rhs.querySelector<HTMLElement>('#joplin-search-integration') ?? document.createElement('div')
      if ($root.parentElement !== $rhs) {
        $rhs.prepend($root)
      }
      return $root
    },
  }
}
