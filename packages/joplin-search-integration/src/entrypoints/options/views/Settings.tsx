import { createSignal, For, onMount, Show } from 'solid-js'
import { joplinDataApi } from 'joplin-api'
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  LoaderCircle,
  Monitor,
  Moon,
  Search,
  Sun,
} from 'lucide-solid'
import { Badge } from '$lib/components/ui/Badge'
import { Button } from '$lib/components/ui/Button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '$lib/components/ui/Card'
import { Input } from '$lib/components/ui/Input'
import { setTheme, systemDark, theme, type ThemePreference } from '$lib/theme'
import { cn } from '$lib/utils'

type ConnectionStatus = 'idle' | 'checking' | 'connected' | 'unconfigured' | 'error'

const DEFAULT_BASE_URL = 'http://localhost:41184'

const SUPPORTED_ENGINES = ['Google', 'Bing', 'Baidu', 'DuckDuckGo', 'Brave', 'Kagi']

export default function Settings() {
  const [baseUrl, setBaseUrl] = createSignal(DEFAULT_BASE_URL)
  const [token, setToken] = createSignal('')
  const [showToken, setShowToken] = createSignal(false)
  const [saving, setSaving] = createSignal(false)
  const [status, setStatus] = createSignal<ConnectionStatus>('idle')
  const [feedback, setFeedback] = createSignal<{ type: 'success' | 'error'; message: string } | null>(null)
  const [fieldErrors, setFieldErrors] = createSignal<{ baseUrl?: string; token?: string }>({})

  let baseUrlEdited = false
  let tokenEdited = false
  let baseUrlInput: HTMLInputElement | undefined
  let tokenInput: HTMLInputElement | undefined

  const version = browser.runtime.getManifest().version

  function validateBaseUrl(value: string): string | undefined {
    const trimmed = value.trim().replace(/\/+$/, '')
    if (!trimmed) {
      return 'Base URL is required.'
    }
    try {
      new URL(trimmed)
      return undefined
    } catch {
      return 'Enter a valid URL (for example, http://localhost:41184).'
    }
  }

  function validateToken(value: string): string | undefined {
    if (!value.trim()) {
      return 'Authorization token is required.'
    }
    return undefined
  }

  async function verifyConnection(url: string, apiToken: string): Promise<boolean> {
    const api = joplinDataApi({ baseUrl: url, token: apiToken, type: 'rest' })
    try {
      await api.note.list({ limit: 1 })
      return true
    } catch {
      return false
    }
  }

  onMount(async () => {
    document.title = 'Settings · Joplin Search Integration'
    const stored = (await browser.storage.local.get({
      baseUrl: DEFAULT_BASE_URL,
      token: '',
    })) as { baseUrl: string; token: string }
    setBaseUrl(stored.baseUrl || DEFAULT_BASE_URL)
    setToken(stored.token || '')

    if (!stored.baseUrl || !stored.token) {
      setStatus('unconfigured')
      return
    }
    setStatus('checking')
    const ok = await verifyConnection(stored.baseUrl, stored.token)
    setStatus(ok ? 'connected' : 'error')
  })

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    if (saving()) return

    const trimmedUrl = baseUrl().trim().replace(/\/+$/, '')
    const trimmedToken = token().trim()

    const errors: { baseUrl?: string; token?: string } = {
      baseUrl: validateBaseUrl(trimmedUrl),
      token: validateToken(trimmedToken),
    }

    setFieldErrors(errors)
    if (errors.baseUrl) {
      baseUrlInput?.focus()
      return
    }
    if (errors.token) {
      tokenInput?.focus()
      return
    }

    setSaving(true)
    setStatus('checking')
    setFeedback(null)

    try {
      setBaseUrl(trimmedUrl)
      setToken(trimmedToken)
      await browser.storage.local.set({ baseUrl: trimmedUrl, token: trimmedToken })

      const ok = await verifyConnection(trimmedUrl, trimmedToken)
      if (ok) {
        setStatus('connected')
        setFeedback({
          type: 'success',
          message: 'Settings saved and connected to Joplin Web Clipper.',
        })
      } else {
        setStatus('error')
        setFeedback({
          type: 'error',
          message:
            'Settings saved, but could not reach Joplin Web Clipper. Make sure Joplin is running and the Base URL and Token are correct.',
        })
      }
    } finally {
      setSaving(false)
    }
  }

  const themeOptions: { value: ThemePreference; label: () => string; icon: typeof Sun }[] = [
    {
      value: 'system',
      label: () => `System (${systemDark() ? 'Dark' : 'Light'})`,
      icon: Monitor,
    },
    { value: 'light', label: () => 'Light', icon: Sun },
    { value: 'dark', label: () => 'Dark', icon: Moon },
  ]

  return (
    <div class="min-h-screen bg-background text-foreground">
      <main class="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-10">
        <header class="flex items-center gap-4">
          <img
            src={browser.runtime.getURL('/icon/48.png')}
            alt=""
            width={44}
            height={44}
            class="h-11 w-11 rounded-xl border border-border bg-card p-1 shadow-xs"
          />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-xl font-semibold tracking-tight">Joplin Search Integration</h1>
              <Badge variant="outline">v{version}</Badge>
            </div>
            <p class="mt-0.5 text-sm text-muted-foreground">
              Display your local Joplin notes alongside web search results.
            </p>
          </div>
        </header>

        <Card>
          <CardHeader class="flex-row items-start justify-between gap-4">
            <div class="space-y-1.5">
              <CardTitle>Joplin Web Clipper</CardTitle>
              <CardDescription>Connect to your local Joplin desktop application.</CardDescription>
            </div>
            <div role="status" aria-live="polite" class="shrink-0">
              <Show when={status() === 'checking'}>
                <Badge variant="secondary">
                  <LoaderCircle class="h-3 w-3 animate-spin" />
                  Checking…
                </Badge>
              </Show>
              <Show when={status() === 'connected'}>
                <Badge variant="success">
                  <CheckCircle2 class="h-3 w-3" />
                  Connected
                </Badge>
              </Show>
              <Show when={status() === 'error'}>
                <Badge variant="destructive">
                  <AlertCircle class="h-3 w-3" />
                  Connection failed
                </Badge>
              </Show>
              <Show when={status() === 'unconfigured'}>
                <Badge variant="outline">Not configured</Badge>
              </Show>
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit} novalidate>
            <CardContent class="space-y-5">
              <div class="flex flex-col gap-1.5">
                <label for="baseUrl" class="text-sm font-medium">
                  Base URL{' '}
                  <span aria-hidden="true" class="text-destructive">
                    *
                  </span>
                </label>
                <Input
                  ref={baseUrlInput}
                  id="baseUrl"
                  name="baseUrl"
                  type="url"
                  required
                  autocomplete="url"
                  autocorrect="off"
                  autocapitalize="none"
                  spellcheck={false}
                  enterkeyhint="next"
                  placeholder={DEFAULT_BASE_URL}
                  value={baseUrl()}
                  aria-invalid={fieldErrors().baseUrl ? 'true' : undefined}
                  aria-describedby={fieldErrors().baseUrl ? 'baseUrl-error baseUrl-help' : 'baseUrl-help'}
                  onInput={(e) => {
                    baseUrlEdited = true
                    const next = e.currentTarget.value
                    setBaseUrl(next)
                    if (fieldErrors().baseUrl && !validateBaseUrl(next)) {
                      setFieldErrors((prev) => ({ ...prev, baseUrl: undefined }))
                    }
                  }}
                  onBlur={() => {
                    if (!baseUrlEdited) return
                    setFieldErrors((prev) => ({ ...prev, baseUrl: validateBaseUrl(baseUrl()) }))
                  }}
                />
                <Show when={fieldErrors().baseUrl}>
                  {(err) => (
                    <p id="baseUrl-error" class="text-xs text-destructive">
                      {err()}
                    </p>
                  )}
                </Show>
                <p id="baseUrl-help" class="text-xs text-muted-foreground">
                  Usually <code class="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">http://localhost:41184</code>{' '}
                  (or port <code class="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">27583</code> for Joplin
                  Dev).
                </p>
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="token" class="text-sm font-medium">
                  Authorization Token{' '}
                  <span aria-hidden="true" class="text-destructive">
                    *
                  </span>
                </label>
                <div class="relative">
                  <Input
                    ref={tokenInput}
                    id="token"
                    name="token"
                    type={showToken() ? 'text' : 'password'}
                    required
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="none"
                    spellcheck={false}
                    enterkeyhint="done"
                    placeholder="Paste your Joplin Web Clipper token"
                    value={token()}
                    class="pr-10 font-mono"
                    aria-invalid={fieldErrors().token ? 'true' : undefined}
                    aria-describedby={fieldErrors().token ? 'token-error token-help' : 'token-help'}
                    onInput={(e) => {
                      tokenEdited = true
                      const next = e.currentTarget.value
                      setToken(next)
                      if (fieldErrors().token && !validateToken(next)) {
                        setFieldErrors((prev) => ({ ...prev, token: undefined }))
                      }
                    }}
                    onBlur={() => {
                      if (!tokenEdited) return
                      setFieldErrors((prev) => ({ ...prev, token: validateToken(token()) }))
                    }}
                  />
                  <button
                    type="button"
                    aria-pressed={showToken()}
                    aria-label={showToken() ? 'Hide authorization token' : 'Show authorization token'}
                    class="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-r-md"
                    onClick={() => setShowToken((v) => !v)}
                  >
                    <Show when={showToken()} fallback={<Eye class="h-4 w-4" />}>
                      <EyeOff class="h-4 w-4" />
                    </Show>
                  </button>
                </div>
                <Show when={fieldErrors().token}>
                  {(err) => (
                    <p id="token-error" class="text-xs text-destructive">
                      {err()}
                    </p>
                  )}
                </Show>
                <p id="token-help" class="text-xs text-muted-foreground">
                  Find it in Joplin desktop under{' '}
                  <span class="font-medium text-foreground">Tools → Options → Web Clipper</span> (make sure the Web
                  Clipper service is enabled).
                </p>
              </div>

              <Show when={feedback()}>
                {(msg) => (
                  <div
                    role="status"
                    aria-live="polite"
                    class={cn(
                      'flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm',
                      msg().type === 'success'
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400',
                    )}
                  >
                    <Show when={msg().type === 'success'} fallback={<AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />}>
                      <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0" />
                    </Show>
                    <span>{msg().message}</span>
                  </div>
                )}
              </Show>
            </CardContent>

            <CardFooter>
              <p class="text-xs text-muted-foreground">Stored locally in your browser.</p>
              <Button type="submit" disabled={saving()}>
                <Show when={saving()}>
                  <LoaderCircle class="h-4 w-4 animate-spin" />
                </Show>
                {saving() ? 'Testing…' : 'Save & Test Connection'}
              </Button>
            </CardFooter>
          </form>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how the extension settings and note preview pages look.</CardDescription>
          </CardHeader>
          <CardContent>
            <fieldset>
              <legend class="sr-only">Color scheme</legend>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <For each={themeOptions}>
                  {(opt) => {
                    const Icon = opt.icon
                    const isSelected = () => theme() === opt.value
                    return (
                      <label
                        class={cn(
                          'flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                          isSelected()
                            ? 'border-primary bg-primary/5 text-foreground'
                            : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                        )}
                      >
                        <input
                          type="radio"
                          name="theme"
                          value={opt.value}
                          checked={isSelected()}
                          onChange={() => setTheme(opt.value)}
                          class="sr-only"
                        />
                        <Icon class="h-4 w-4 shrink-0" />
                        <span>{opt.label()}</span>
                      </label>
                    )
                  }}
                </For>
              </div>
            </fieldset>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Search Engines & Shortcuts</CardTitle>
            <CardDescription>Notes automatically appear beside search results on these sites.</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex flex-wrap gap-2">
              <For each={SUPPORTED_ENGINES}>
                {(engine) => (
                  <Badge variant="secondary" class="px-3 py-1 text-xs">
                    {engine}
                  </Badge>
                )}
              </For>
            </div>
            <div class="flex items-center gap-3 rounded-md border border-border bg-muted/50 px-3.5 py-2.5 text-sm text-muted-foreground">
              <Search class="h-4 w-4 shrink-0 text-foreground" />
              <p>
                Tip: Type{' '}
                <kbd class="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-xs font-medium text-foreground">
                  @joplin
                </kbd>{' '}
                then press{' '}
                <kbd class="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-xs font-medium text-foreground">
                  Tab
                </kbd>{' '}
                in your browser address bar to search notes directly.
              </p>
            </div>
          </CardContent>
        </Card>

        <footer class="flex items-center justify-between text-xs text-muted-foreground">
          <span>Joplin Search Integration</span>
          <div class="flex items-center gap-4">
            <a
              href="https://joplin-utils.rxliuli.com/en-US/joplin-search-integration/"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              Documentation
              <ExternalLink class="h-3 w-3" />
            </a>
            <a
              href="https://github.com/rxliuli/joplin-utils/issues"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              Report an Issue
              <ExternalLink class="h-3 w-3" />
            </a>
          </div>
        </footer>
      </main>
    </div>
  )
}
