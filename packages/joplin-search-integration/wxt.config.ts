import { defineConfig, type UserManifest } from 'wxt'
import path from 'node:path'

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-svelte'],
  manifest: (env) => {
    const manifest: UserManifest = {
      name: 'Joplin Search Integration',
      host_permissions: ['http://localhost:27583/*', 'http://localhost:41184/*'],
      permissions: ['storage'],
      omnibox: {
        keyword: '@joplin',
      },
    }
    if (env.browser === 'firefox') {
      manifest.browser_specific_settings = {
        gecko: {
          // Pinned: AMO identifies the add-on by this id.
          id: '{77acd154-9528-47d8-b340-dbd61729064d}',
          // @ts-expect-error wxt 0.19 types predate Firefox data_collection_permissions
          data_collection_permissions: {
            required: ['none'],
          },
        },
      }
    }
    return manifest
  },
  vite() {
    return {
      resolve: {
        alias: {
          $lib: path.resolve('./src/lib'),
        },
      },
    }
  },
  runner: {
    disabled: true,
  },
})
