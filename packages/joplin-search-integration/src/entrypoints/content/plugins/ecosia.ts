import type { SearchPlugin } from './plugin'
import { getSearchQuery } from '../utils/getQuery'

export function ecosia(): SearchPlugin {
  return {
    name: 'ecosia',
    match(url) {
      return url.origin === 'https://www.ecosia.org' && !!url.searchParams.get('q')
    },
    getQuery() {
      return getSearchQuery(['q'])
    },
    createRenderRoot() {
      const $rhs = document.querySelector('[data-test-id="sidebar"]')
      if ($rhs === null) {
        throw new Error("Don't find render root")
      }
      const $root = document.createElement('div')
      $rhs.appendChild($root)
      return $root
    },
  }
}
