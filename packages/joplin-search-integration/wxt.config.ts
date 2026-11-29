import { defineConfig, type UserManifest } from 'wxt'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  publicDir: 'src/public',
  modules: ['@wxt-dev/module-solid', '@extport/wxt'],
  extport: {
    extension: 'ext_p49mdtqlst5hob4JO0xc',
    analytics: true,
  },
  manifest: (env) => {
    const manifest: UserManifest = {
      name: 'Joplin Search Integration',
      host_permissions: ['http://localhost:27583/*', 'http://localhost:41184/*'],
      permissions: ['storage'],
      action: {},
      omnibox: {
        keyword: '@joplin',
      },
    }
    if (env.browser === 'firefox') {
      manifest.browser_specific_settings = {
        gecko: {
          // Pinned: AMO identifies the add-on by this id.
          id: '{77acd154-9528-47d8-b340-dbd61729064d}',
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
      plugins: [tailwindcss()] as any,
      resolve: {
        alias: {
          $lib: path.resolve('./src/lib'),
        },
      },
    }
  },
  webExt: {
    disabled: true,
  },
})
