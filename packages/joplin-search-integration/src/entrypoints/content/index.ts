import { mount, unmount } from 'svelte'
import App from './App.svelte'
import type { SearchPlugin } from './plugins/plugin'
import './app.css'
import { baidu } from './plugins/baidu'
import { bing } from './plugins/bing'
import { brave } from './plugins/brave'
import { duckduckgo } from './plugins/duckduckgo'
import { google } from './plugins/google'
import { kagi } from './plugins/kagi'
import type { ShadowRootContentScriptUi } from 'wxt/utils/content-script-ui/shadow-root'

export default defineContentScript({
  matches: [
    'https://www.baidu.com/*',
    'https://www.bing.com/*',
    'https://cn.bing.com/*',
    'https://search.brave.com/*',
    'https://duckduckgo.com/*',
    'https://kagi.com/*',
    'https://www.google.com/*',
    'https://www.google.com.hk/*',
    'https://www.google.co.jp/*',
    'https://www.google.co.uk/*',
    'https://www.google.com.au/*',
    'https://www.google.de/*',
    'https://www.google.fr/*',
    'https://www.google.it/*',
    'https://www.google.es/*',
    'https://www.google.ru/*',
    'https://www.google.cn/*',
  ],
  cssInjectionMode: 'ui',
  async main(ctx) {
    const plugins: SearchPlugin[] = [google(), bing(), baidu(), duckduckgo(), brave(), kagi()]
    const observed = new Set<string>()
    let ui: ShadowRootContentScriptUi<Record<string, any>> | undefined
    let lastPluginName: string | undefined
    let lastQuery: string | undefined
    let renderSeq = 0

    async function render(force = false) {
      const p = plugins.find((it) => it.match(new URL(location.href)))
      if (!p) {
        ui?.remove()
        ui = undefined
        document.querySelector('#joplin-search-integration')?.remove()
        lastPluginName = undefined
        lastQuery = undefined
        return
      }
      const query = p.getQuery()
      if (
        !force &&
        p.name === lastPluginName &&
        query === lastQuery &&
        document.querySelector('joplin-search-plugin')
      ) {
        return
      }
      const seq = ++renderSeq
      if (ui) {
        ui.remove()
        ui = undefined
      }
      lastPluginName = p.name
      lastQuery = query
      if (!observed.has(p.name)) {
        observed.add(p.name)
        p.observe?.(() => render(true))
      }
      const nextUi = await createShadowRootUi(ctx, {
        name: 'joplin-search-plugin',
        position: 'inline',
        anchor() {
          const root = p.createRenderRoot()
          root.id = 'joplin-search-integration'
          return root
        },
        onMount: (container) => {
          return mount(App, {
            target: container,
            props: {
              plugin: p,
            },
          })
        },
        onRemove(app) {
          if (app) {
            unmount(app)
          }
        },
      })
      if (seq !== renderSeq) {
        return
      }
      ui = nextUi
      ui.mount()
    }

    ctx.addEventListener(window, 'wxt:locationchange', () => {
      render()
    })
    ctx.addEventListener(window, 'popstate', () => {
      render()
    })
    const nav = (window as Window & { navigation?: EventTarget }).navigation
    if (nav) {
      ctx.addEventListener(nav, 'navigatesuccess', () => {
        render()
      })
    }

    render()
  },
})
