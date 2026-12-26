import type { Content, TransformPlugin } from '@mark-magic/core'
import { logger } from './logger'

/** Parsed fields from a `<!-- publish ... -->` directive block in a Joplin note. */
export interface NoteDirective {
  title?: string
  tags?: string[]
  categories?: string[]
}

interface DirectiveBlock {
  start: number
  end: number
  body: string
}

const FENCE_OPEN_RE = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/
const DIRECTIVE_OPEN_RE = /^[ \t]*<!--\s*publish[ \t]*$/
const FIELD_RE = /^([\w-]+)[ \t]*:[ \t]*(.*)$/
const LIST_ITEM_RE = /^-[ \t]+(.*)$/
const QUOTE_RE = /^(['"])([\s\S]*)\1$/

const KNOWN_KEYS = new Set(['title', 'tags', 'categories'])

function unquote(value: string): string {
  return value.replace(QUOTE_RE, '$2')
}

function splitListItems(raw: string): string[] {
  const items: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (quote) {
      if (ch === quote) {
        quote = null
      }
      current += ch
    } else if ((ch === '"' || ch === "'") && current.trim().length === 0) {
      quote = ch
      current += ch
    } else if (ch === ',') {
      items.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  if (current.length > 0) {
    items.push(current)
  }
  return items.map((item) => unquote(item.trim())).filter((item) => item.length > 0)
}

/** Supports both `[a, b]` (including `[]`) and `a, b` inline list syntax. */
function parseInlineList(raw: string): string[] {
  const trimmed = raw.trim()
  const inner = trimmed.startsWith('[') && trimmed.endsWith(']') ? trimmed.slice(1, -1) : trimmed
  return splitListItems(inner)
}

/**
 * Finds the first `<!-- publish ... -->` directive block outside fenced code blocks.
 *
 * HTML comments are used instead of `---` YAML front-matter because `@mark-magic/plugin-joplin`
 * prepends `# <title>\n\n` before transforms run when the note body does not start with a heading,
 * and Joplin itself renders YAML front-matter as visible Markdown rather than hiding it.
 */
function findDirectiveBlock(content: string): DirectiveBlock | undefined {
  let offset = 0
  let fenceChar: '`' | '~' | null = null
  let fenceLen = 0

  while (offset < content.length) {
    const lineEnd = content.indexOf('\n', offset)
    const nextOffset = lineEnd === -1 ? content.length : lineEnd + 1
    const line = content.slice(offset, lineEnd === -1 ? content.length : lineEnd).replace(/\r$/, '')

    if (fenceChar) {
      const closeRe = new RegExp(`^[ \\t]{0,3}${fenceChar}{${fenceLen},}[ \\t]*$`)
      if (closeRe.test(line)) {
        fenceChar = null
        fenceLen = 0
      }
      offset = nextOffset
      continue
    }

    const fenceMatch = line.match(FENCE_OPEN_RE)
    if (fenceMatch) {
      const marker = fenceMatch[1]
      const info = fenceMatch[2]
      // CommonMark: backtick fence info strings cannot contain backticks
      if (marker[0] !== '`' || !info.includes('`')) {
        fenceChar = marker[0] as '`' | '~'
        fenceLen = marker.length
        offset = nextOffset
        continue
      }
    }

    if (DIRECTIVE_OPEN_RE.test(line)) {
      const bodyStart = nextOffset
      const closeIdx = content.indexOf('-->', bodyStart)
      if (closeIdx === -1) {
        return undefined
      }
      const afterClose = closeIdx + 3
      const closeLineEnd = content.indexOf('\n', afterClose)
      const trailing = content.slice(afterClose, closeLineEnd === -1 ? content.length : closeLineEnd).replace(/\r$/, '')
      const end = trailing.trim().length === 0 ? (closeLineEnd === -1 ? content.length : closeLineEnd + 1) : afterClose
      return {
        start: offset,
        end,
        body: content.slice(bodyStart, closeIdx),
      }
    }

    offset = nextOffset
  }

  return undefined
}

function removeDirectiveBlock(content: string, block: DirectiveBlock): string {
  const before = content.slice(0, block.start)
  const after = content.slice(block.end)
  if (before.trim().length === 0) {
    return after.replace(/^(?:[ \t]*\r?\n)+/, '')
  }
  if (after.trim().length === 0) {
    const hasTrailingNewline = /\r?\n$/.test(content)
    return before.replace(/(?:\r?\n[ \t]*)+$/, '') + (hasTrailingNewline ? '\n' : '')
  }
  return `${before.replace(/(?:\r?\n[ \t]*)+$/, '')}\n\n${after.replace(/^(?:[ \t]*\r?\n)+/, '')}`
}

function parseDirectiveBody(body: string): NoteDirective {
  const directive: NoteDirective = {}
  const unknownKeys: string[] = []
  let activeListKey: 'tags' | 'categories' | null = null
  let activeListItems: string[] = []

  const flushActiveList = () => {
    if (activeListKey && activeListItems.length > 0) {
      directive[activeListKey] = activeListItems
    }
    activeListKey = null
    activeListItems = []
  }

  for (const rawLine of body.split(/\r?\n/)) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }
    if (activeListKey) {
      const itemMatch = trimmed.match(LIST_ITEM_RE)
      if (itemMatch) {
        const item = unquote(itemMatch[1].trim())
        if (item.length > 0) {
          activeListItems.push(item)
        }
        continue
      }
      flushActiveList()
    }
    const field = trimmed.match(FIELD_RE)
    if (!field) {
      continue
    }
    const key = field[1]
    const rawValue = field[2].trim()
    if (key === 'title') {
      directive.title = unquote(rawValue)
    } else if (key === 'tags' || key === 'categories') {
      if (rawValue.length === 0) {
        activeListKey = key
        activeListItems = []
      } else {
        directive[key] = parseInlineList(rawValue)
      }
    } else if (!KNOWN_KEYS.has(key)) {
      unknownKeys.push(key)
    }
  }

  flushActiveList()

  if (unknownKeys.length > 0) {
    logger.warn(`[directive] ignored unknown field(s): ${unknownKeys.join(', ')}`)
  }
  return directive
}

/**
 * Parses the first `<!-- publish ... -->` directive block outside fenced code blocks.
 * Returns `undefined` when no directive block is present.
 */
export function parseDirective(content: string): NoteDirective | undefined {
  const block = findDirectiveBlock(content)
  if (!block) {
    return undefined
  }
  return parseDirectiveBody(block.body)
}

function syncLeadingHeading(markdown: string, oldTitle: string, newTitle: string): string {
  const match = markdown.match(/^#[ \t]+([^\r\n]+)(\r?\n|$)/)
  if (!match || match[1].trim() !== oldTitle.trim()) {
    return markdown
  }
  return `# ${newTitle}${match[2]}${markdown.slice(match[0].length)}`
}

/**
 * Allows overriding the published title, tags, and categories per note via an HTML comment block:
 *
 *     <!-- publish
 *     title: Custom Blog Title
 *     tags: [OpenGL, Graphics]
 *     categories:
 *       - Tech
 *       - Graphics
 *     -->
 *
 * All fields are optional. Omitted fields fall back to Joplin's defaults (note title, note tags
 * excluding the publish trigger tag, and notebook hierarchy). Use `tags: []` or `categories: []`
 * to explicitly clear them. The first directive block is stripped before output.
 *
 * Note on `categories`: `@mark-magic/plugin-hexo` derives categories from `content.path.slice(0, -1)`,
 * so the trailing filename element is preserved as a placeholder when overriding `path`.
 */
export function publishTransform(): TransformPlugin {
  return {
    name: 'publisher-note-directive',
    async transform(content: Content): Promise<Content> {
      const block = findDirectiveBlock(content.content)
      if (!block) {
        return content
      }
      const directive = parseDirectiveBody(block.body)
      const tail = content.path.length > 0 ? content.path[content.path.length - 1] : `${content.name}.md`
      const nextName = directive.title || content.name
      let nextContent = removeDirectiveBlock(content.content, block)
      if (directive.title && directive.title !== content.name) {
        nextContent = syncLeadingHeading(nextContent, content.name, directive.title)
      }
      const next: Content = {
        ...content,
        content: nextContent,
        name: nextName,
        path: Array.isArray(directive.categories) ? [...directive.categories, tail] : content.path,
        extra: { ...content.extra, tags: directive.tags ?? content.extra?.tags },
      }
      logger.info(
        `[directive] ${content.id} title="${next.name}" tags=${JSON.stringify(
          next.extra.tags,
        )} categories=${JSON.stringify(next.path.slice(0, -1))}`,
      )
      return next
    },
  }
}
