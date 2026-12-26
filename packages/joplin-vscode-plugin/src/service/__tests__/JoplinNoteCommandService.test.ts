import { afterEach, expect, it, vi } from 'vitest'

vi.mock('vscode', () => ({
  TreeItem: class {
    constructor(
      public label?: string,
      public collapsibleState?: number,
    ) {}
  },
  TreeItemCollapsibleState: {
    None: 0,
    Collapsed: 1,
    Expanded: 2,
  },
}))

import { JoplinNoteCommandService } from '../JoplinNoteCommandService'
import { GlobalContext } from '../../constants/context'

const noteId = 'note-1'

afterEach(() => {
  vi.restoreAllMocks()
  GlobalContext.openNoteMap.delete(noteId)
})

it('onDidChangeActiveTextEditor focuses note without inspecting proposed TreeView properties', async () => {
  const notePath = '/tmp/test-note.md'
  const note = {
    id: noteId,
    parent_id: 'folder-1',
    title: 'Test Note',
    is_todo: 0 as const,
    todo_completed: 0,
  }
  GlobalContext.context = {
    globalStorageUri: { fsPath: '/tmp' },
  } as any
  GlobalContext.openNoteMap.set(note.id, notePath)
  GlobalContext.api = {
    note: {
      get: vi.fn().mockResolvedValue(note),
    },
  } as any

  const reveal = vi.fn().mockResolvedValue(undefined)
  const noteListTreeView = {
    visible: true,
    selection: [],
    reveal,
    // Simulates VS Code's TreeView getters that throw when serialized via console.log
    get activeItem() {
      throw new Error("Extension 'rxliuli.joplin-vscode-plugin' CANNOT use API proposal: treeViewActiveItem.")
    },
    get onDidChangeActiveItem() {
      throw new Error("Extension 'rxliuli.joplin-vscode-plugin' CANNOT use API proposal: treeViewActiveItem.")
    },
  }

  // Simulate VS Code's extHostConsoleForwarder stringifying console.log arguments
  const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    JSON.stringify(args)
  })

  const service = new JoplinNoteCommandService({
    noteViewProvider: {} as any,
    noteListTreeView: noteListTreeView as any,
  })

  await expect(service.onDidChangeActiveTextEditor(notePath)).resolves.toBeUndefined()
  expect(reveal).toHaveBeenCalledTimes(1)
  expect(reveal.mock.calls[0][0].id).toBe(note.id)
  expect(consoleLogSpy).not.toHaveBeenCalled()
})
