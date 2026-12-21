import type { SearchPlugin } from './plugin'
import { getSearchQuery } from '../utils/getQuery'

export function ecosia(): SearchPlugin {
  return {
    name: 'ecosia',
    match(url) {
      return url.origin === 'https://www.ecosia.org' && url.pathname === '/search' && !!url.searchParams.get('q')
    },
    getQuery() {
      return getSearchQuery(['q'])
    },
    createRenderRoot() {
      const $rhs = document.querySelector('[data-test-id="sidebar"]')
      if ($rhs === null) {
        throw new Error("Don't find render root")
      }
      const $root = $rhs.querySelector<HTMLElement>('#joplin-search-integration') ?? document.createElement('div')
      if ($root.parentElement !== $rhs) {
        $rhs.prepend($root)
      }
      return $root
    },
  }
}
