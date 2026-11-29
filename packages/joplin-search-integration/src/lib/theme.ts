import { createSignal } from 'solid-js'

export type ThemePreference = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'color-scheme'

function readStoredPreference(): ThemePreference {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    if (val === 'light' || val === 'dark') {
      return val
    }
  } catch {
    // Ignore storage access errors
  }
  return 'system'
}

function applyMetaColorScheme(pref: ThemePreference) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'color-scheme'
    document.head.appendChild(meta)
  }
  meta.content = pref === 'system' ? 'light dark' : pref
}

const [theme, setThemeSignal] = createSignal<ThemePreference>(readStoredPreference())
const [systemDark, setSystemDark] = createSignal<boolean>(
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches,
)

let initialized = false

export function initTheme() {
  if (initialized || typeof window === 'undefined') {
    return
  }
  initialized = true
  applyMetaColorScheme(theme())

  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  setSystemDark(mq.matches)
  mq.addEventListener('change', (e) => {
    setSystemDark(e.matches)
  })

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      const next = readStoredPreference()
      setThemeSignal(next)
      applyMetaColorScheme(next)
    }
  })
}

export function setTheme(pref: ThemePreference) {
  setThemeSignal(pref)
  applyMetaColorScheme(pref)
  try {
    if (pref === 'system') {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, pref)
    }
  } catch {
    // Ignore storage access errors
  }
}

export { theme, systemDark }
