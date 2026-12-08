import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import glsl from 'vite-plugin-glsl'
import { defineConfig } from 'vitest/config'

/**
 * The tutor's voice, ears and brain come from the claude.ai viewer, which does not exist on localhost.
 * The dev server loads a stand-in for it, so the whole loop can be exercised without publishing.
 * The built page never contains it.
 */
function standInHost(): Plugin {
  return {
    name: 'out-loud-stand-in-host',
    apply: 'serve',
    transformIndexHtml: () => [{ tag: 'script', attrs: { src: '/dev/fake-claude.js' }, injectTo: 'head-prepend' }],
  }
}

// Relative base so the built short works from any subpath of the portfolio.
export default defineConfig({
  base: './',
  plugins: [react(), glsl(), standInHost()],
  build: {
    // One script and one stylesheet with fixed names, so the artifact build can inline them.
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/app[extname]',
        inlineDynamicImports: true,
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
