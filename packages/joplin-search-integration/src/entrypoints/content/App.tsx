import { createSignal, For, onMount, Show } from 'solid-js'
import type { SearchNote, SearchPlugin } from './plugins/plugin'
import { sendMessage } from '../model/messaging'
import { detectBackground } from '$lib/detectTheme'

interface Props {
  plugin: SearchPlugin
}

export default function App(props: Props) {
  const [list, setList] = createSignal<SearchNote[]>([])

  onMount(() => {
    // Ecosia fails because of the transparent body background,
    // so detectBackground() fails. Check the html.dark class instead.
    if (detectBackground() || document.documentElement.classList.contains('dark')) {
      document.querySelector('joplin-search-plugin')?.shadowRoot?.querySelector('html')?.classList.add('dark')
    }

    void (async () => {
      const keyword = props.plugin.getQuery()
      if (!keyword) return
      const c = await browser.storage.local.get(['baseUrl', 'token'])
      if (!c.baseUrl || !c.token) {
        alert('Please set the Base URL and Token in the settings page')
        await sendMessage('openSettings', undefined)
        return
      }
      const res = await sendMessage('search', keyword)
      setList(res)
    })()
  })

  return (
    <Show when={list().length > 0}>
      <main>
        <nav class="flex flex-col gap-2 py-4" aria-label="Joplin search results">
          <For each={list()}>
            {(it) => (
              <button
                type="button"
                class="block w-full cursor-pointer truncate px-0 py-1 text-left text-sm font-medium text-primary underline-offset-4 hover:underline"
                onClick={async (e) => {
                  e.preventDefault()
                  await sendMessage('openNote', it.id)
                }}
              >
                {it.title}
              </button>
            )}
          </For>
        </nav>
      </main>
    </Show>
  )
}
