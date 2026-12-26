import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { convert, type Content, type InputPlugin } from '@mark-magic/core'
import * as hexo from '@mark-magic/plugin-hexo'
import * as hugo from '@mark-magic/plugin-hugo'
import { logger } from '../logger'
import { parseDirective, publishTransform } from '../publishTransform'

function createContent(overrides: Partial<Content> = {}): Content {
  return {
    id: '13b485d1e1744e33b2e0744345370588',
    name: 'Local Note Title',
    content: '# Local Note Title\n\nBody text.\n',
    created: 1700000000000,
    updated: 1700000001000,
    path: ['Notes', 'Graphics', 'Local Note Title.md'],
    resources: [],
    extra: { tags: ['joplin-tag'] },
    ...overrides,
  }
}

describe('parseDirective', () => {
  it('returns undefined when no directive block exists', () => {
    expect(parseDirective('# Hello\n\nPlain body.')).toBeUndefined()
    expect(parseDirective('<!-- published on 2026-01-01 -->\n\nBody.')).toBeUndefined()
    expect(parseDirective('<!-- publish\ntitle: Unclosed')).toBeUndefined()
  })

  it('parses title, inline bracket lists, and comma-separated lists', () => {
    const content = [
      '# Local Title',
      '',
      '<!-- publish',
      'title: Design Patterns: Creational',
      'tags: [OpenGL, "Graphics, 3D"]',
      'categories: Tech, Graphics',
      '-->',
      '',
      'Body text.',
    ].join('\n')

    expect(parseDirective(content)).toEqual({
      title: 'Design Patterns: Creational',
      tags: ['OpenGL', 'Graphics, 3D'],
      categories: ['Tech', 'Graphics'],
    })
  })

  it('parses multi-line YAML lists and unquotes values', () => {
    const content = [
      '<!-- publish',
      'title: "Quoted: Title"',
      'tags:',
      '  - OpenGL',
      "  - 'Graphics'",
      'categories:',
      '  - arm',
      '  - embedded',
      '-->',
    ].join('\n')

    expect(parseDirective(content)).toEqual({
      title: 'Quoted: Title',
      tags: ['OpenGL', 'Graphics'],
      categories: ['arm', 'embedded'],
    })
  })

  it('supports explicit empty arrays without wiping bare keys', () => {
    const content = ['<!-- publish', 'tags: []', 'categories:', '-->'].join('\n')

    expect(parseDirective(content)).toEqual({
      tags: [],
    })
  })

  it('ignores directive blocks inside fenced code blocks', () => {
    const content = [
      '# How to use directives',
      '',
      '```markdown',
      '<!-- publish',
      'title: Example Inside Code Block',
      'tags: [fake]',
      '-->',
      '```',
      '',
      '~~~html',
      '<!-- publish',
      'title: Example Inside Tilde Fence',
      '-->',
      '~~~',
    ].join('\n')

    expect(parseDirective(content)).toBeUndefined()
  })

  it('logs a warning for unknown fields', () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => logger)
    try {
      const directive = parseDirective('<!-- publish\ntitle: Custom\ntag: typo\n-->')
      expect(directive).toEqual({ title: 'Custom' })
      expect(warnSpy).toHaveBeenCalledWith('[directive] ignored unknown field(s): tag')
    } finally {
      warnSpy.mockRestore()
    }
  })
})

describe('publishTransform', () => {
  it('passes through notes without a directive untouched', async () => {
    const input = createContent()
    const output = await publishTransform().transform(input)
    expect(output).toBe(input)
  })

  it('overrides title, tags, categories and strips only the first directive block', async () => {
    const input = createContent({
      content: [
        '# Local Note Title',
        '',
        '<!-- publish',
        'title: Published Title',
        'tags: [OpenGL, Graphics]',
        'categories: [Tech, Graphics]',
        '-->',
        '',
        'Paragraph 1.',
        '',
        '<!-- publish',
        'title: Ignored Second Directive',
        '-->',
      ].join('\n'),
    })

    const output = await publishTransform().transform(input)
    expect(output.name).toBe('Published Title')
    expect(output.extra.tags).toEqual(['OpenGL', 'Graphics'])
    expect(output.path).toEqual(['Tech', 'Graphics', 'Local Note Title.md'])
    expect(output.content).toBe(
      ['# Published Title', '', 'Paragraph 1.', '', '<!-- publish', 'title: Ignored Second Directive', '-->'].join(
        '\n',
      ),
    )
  })

  it('falls back to Joplin defaults for omitted or empty title fields and clears empty lists', async () => {
    const input = createContent({
      content: [
        '# Local Note Title',
        '',
        '<!-- publish',
        'title: ""',
        'tags: []',
        'categories: []',
        '-->',
        '',
        'Body.',
      ].join('\n'),
    })

    const output = await publishTransform().transform(input)
    expect(output.name).toBe('Local Note Title')
    expect(output.extra.tags).toEqual([])
    expect(output.path).toEqual(['Local Note Title.md'])
    expect(output.content).toBe('# Local Note Title\n\nBody.')
  })

  it('preserves an intentional custom H1 that differs from the Joplin note title', async () => {
    const input = createContent({
      name: 'Local Note Title',
      content: [
        '# Custom Body Heading',
        '',
        '<!-- publish',
        'title: Published Frontmatter Title',
        '-->',
        '',
        'Body.',
      ].join('\n'),
    })

    const output = await publishTransform().transform(input)
    expect(output.name).toBe('Published Frontmatter Title')
    expect(output.content).toBe('# Custom Body Heading\n\nBody.')
  })

  it('does not touch directive examples inside fenced code blocks when a real directive follows', async () => {
    const input = createContent({
      content: [
        '# Local Note Title',
        '',
        '```markdown',
        '<!-- publish',
        'title: Example',
        '-->',
        '```',
        '',
        '<!-- publish',
        'title: Real Title',
        '-->',
      ].join('\n'),
    })

    const output = await publishTransform().transform(input)
    expect(output.name).toBe('Real Title')
    expect(output.content).toContain('```markdown\n<!-- publish\ntitle: Example\n-->\n```')
    expect(output.content).not.toContain('title: Real Title')
  })
})

describe('mark-magic end-to-end integration', () => {
  const tempDirs: string[] = []

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
  })

  function mockInput(contents: Content[]): InputPlugin {
    return {
      name: 'mock-joplin',
      async *generate() {
        for (const item of contents) {
          yield item
        }
      },
    }
  }

  it('writes overridden title, tags, and categories into Hexo front-matter and strips the directive', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'joplin-publisher-hexo-'))
    tempDirs.push(dir)

    const note = createContent({
      id: 'hexo-note-1',
      name: 'Internal Draft Title',
      content: [
        '# Internal Draft Title',
        '',
        '<!-- publish',
        'title: Public Blog Title',
        'tags: [OpenGL, 图形学]',
        'categories:',
        '  - 技术',
        '  - 图形',
        '-->',
        '',
        'Hello Hexo.',
      ].join('\n'),
    })

    await convert({
      input: mockInput([note]),
      output: hexo.output({ path: dir }),
      transforms: [publishTransform()],
    })

    const generated = await readFile(path.join(dir, 'source/_posts/hexo-note-1.md'), 'utf-8')
    expect(generated).toContain('title: Public Blog Title')
    expect(generated).toContain('- OpenGL')
    expect(generated).toContain('- 图形学')
    expect(generated).toContain('- 技术')
    expect(generated).toContain('- 图形')
    expect(generated).not.toContain('<!-- publish')
    expect(generated).not.toContain('Internal Draft Title')
    expect(generated.trimEnd().endsWith('Hello Hexo.')).toBe(true)
  })

  it('writes overridden title and tags into Hugo output and updates prepended H1', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'joplin-publisher-hugo-'))
    tempDirs.push(dir)

    const note = createContent({
      id: 'hugo-note-1',
      name: 'Internal Draft Title',
      content: [
        '# Internal Draft Title',
        '',
        '<!-- publish',
        'title: Public Hugo Title',
        'tags: []',
        '-->',
        '',
        'Hello Hugo.',
      ].join('\n'),
    })

    await convert({
      input: mockInput([note]),
      output: hugo.output({ root: dir }),
      transforms: [publishTransform()],
    })

    const generated = await readFile(path.join(dir, 'content/posts/hugo-note-1.md'), 'utf-8')
    expect(generated).toContain('title: Public Hugo Title')
    expect(generated).toContain('tags: []')
    expect(generated).toContain('# Public Hugo Title')
    expect(generated).not.toContain('Internal Draft Title')
    expect(generated).not.toContain('<!-- publish')
    expect(generated).toContain('Hello Hugo.')
  })
})
