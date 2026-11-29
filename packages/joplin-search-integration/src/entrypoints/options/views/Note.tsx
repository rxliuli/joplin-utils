import { createEffect, createSignal, Show } from 'solid-js'
import type { NoteProperties } from 'joplin-api'
import { AlertCircle, ArrowLeft, ExternalLink, RefreshCw, Settings as SettingsIcon } from 'lucide-solid'
import { getJoplinDataApi } from '$lib/api'
import { md2html } from '$lib/md2html'
import { trimTitleStart } from '$lib/trimTitleStart'
import { Button } from '$lib/components/ui/Button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '$lib/components/ui/Card'

interface NoteProps {
  id: string
  fragment?: string
}

export default function Note(props: NoteProps) {
  const [note, setNote] = createSignal<Pick<NoteProperties, 'id' | 'title' | 'body'> | null>(null)
  const [html, setHtml] = createSignal('')
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)
  let requestSeq = 0

  async function loadNote(noteId: string, fragment?: string) {
    const seq = ++requestSeq
    setLoading(true)
    setError(null)
    try {
      const api = await getJoplinDataApi()
      const fetched = await api.note.get(noteId, ['id', 'title', 'body'])
      if (seq !== requestSeq) return

      const cleanTitle = trimTitleStart(fetched.title)
      document.title = cleanTitle || 'Note · Joplin Search Integration'
      const config = (await browser.storage.local.get({
        baseUrl: 'http://localhost:41184',
        token: '',
      })) as { baseUrl: string; token: string }

      setNote(fetched)
      setHtml(md2html(fetched.body, { ...config, currentNoteId: noteId }))
      setLoading(false)

      if (fragment) {
        requestAnimationFrame(() => {
          document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth' })
        })
      }
    } catch (e) {
      if (seq !== requestSeq) return
      setNote(null)
      setHtml('')
      setError(
        e instanceof Error
          ? e.message
          : 'Could not load this note from Joplin Web Clipper. Make sure Joplin desktop is running.',
      )
      setLoading(false)
    }
  }

  createEffect(() => {
    const id = props.id
    const fragment = props.fragment
    void loadNote(id, fragment)
  })

  return (
    <div class="min-h-screen bg-background text-foreground">
      <header class="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-md">
        <div class="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-6">
          <div class="flex min-w-0 items-center gap-3">
            <a
              href="#/"
              class="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <ArrowLeft class="h-4 w-4" />
              Settings
            </a>
            <Show when={note()}>
              {(n) => (
                <>
                  <span aria-hidden="true" class="text-border">
                    /
                  </span>
                  <span class="truncate text-sm font-medium text-foreground">{trimTitleStart(n().title)}</span>
                </>
              )}
            </Show>
          </div>

          <Show when={note()}>
            {(n) => (
              <Button
                variant="outline"
                size="sm"
                class="shrink-0"
                onClick={() => {
                  window.open(`joplin://x-callback-url/openNote?id=${n().id}`, '_self')
                }}
              >
                <ExternalLink class="h-3.5 w-3.5" />
                Open in Joplin
              </Button>
            )}
          </Show>
        </div>
      </header>

      <main class="mx-auto max-w-3xl px-6 py-10">
        <Show when={loading()}>
          <div class="space-y-4" role="status" aria-label="Loading note">
            <div class="h-9 w-2/3 animate-pulse rounded-md bg-muted" />
            <div class="h-4 w-full animate-pulse rounded bg-muted" />
            <div class="h-4 w-5/6 animate-pulse rounded bg-muted" />
            <div class="h-4 w-4/6 animate-pulse rounded bg-muted" />
          </div>
        </Show>

        <Show when={!loading() && error()}>
          {(err) => (
            <Card class="mx-auto mt-8 max-w-lg">
              <CardHeader>
                <div class="flex items-center gap-2 text-destructive">
                  <AlertCircle class="h-5 w-5" />
                  <CardTitle>Failed to load note</CardTitle>
                </div>
                <CardDescription>{err()}</CardDescription>
              </CardHeader>
              <CardContent>
                <p class="text-sm text-muted-foreground">
                  Check that Joplin desktop is running and that your Web Clipper Base URL and Token are valid.
                </p>
              </CardContent>
              <CardFooter class="justify-end">
                <a
                  href="#/"
                  class="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <SettingsIcon class="h-4 w-4" />
                  Settings
                </a>
                <Button onClick={() => void loadNote(props.id, props.fragment)}>
                  <RefreshCw class="h-4 w-4" />
                  Retry
                </Button>
              </CardFooter>
            </Card>
          )}
        </Show>

        <Show when={!loading() && !error() && note()}>
          {(n) => (
            <article class="prose prose-zinc dark:prose-invert max-w-none prose-headings:scroll-mt-20 prose-a:text-primary prose-img:rounded-lg">
              <h1>{trimTitleStart(n().title)}</h1>
              <div innerHTML={html()} />
            </article>
          )}
        </Show>
      </main>
    </div>
  )
}
