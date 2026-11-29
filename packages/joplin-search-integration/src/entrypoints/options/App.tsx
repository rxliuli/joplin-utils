import { createSignal, onCleanup, onMount, Show } from 'solid-js'
import Settings from './views/Settings'
import Note from './views/Note'

interface ParsedRoute {
  page: 'settings' | 'note'
  noteId?: string
  fragment?: string
}

function parseHash(hash: string): ParsedRoute {
  const cleaned = hash.replace(/^#/, '')
  const match = cleaned.match(/^\/note\/([^#]+)(?:#(.*))?$/)
  if (match) {
    return {
      page: 'note',
      noteId: match[1],
      fragment: match[2] ? decodeURIComponent(match[2]) : undefined,
    }
  }
  return { page: 'settings' }
}

export default function App() {
  const [route, setRoute] = createSignal<ParsedRoute>(parseHash(window.location.hash))

  onMount(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    onCleanup(() => window.removeEventListener('hashchange', onHashChange))
  })

  return (
    <Show when={route().page === 'note' && route().noteId} fallback={<Settings />}>
      {(noteId) => <Note id={noteId()} fragment={route().fragment} />}
    </Show>
  )
}
