import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { javaRunner } from './server/java-runner-plugin.ts'

/** How many recorded Java programs the page's own compiler is checked against. The page states the number. */
function recordedPrograms(): number {
  let count = 0
  for (const kind of ['run', 'throw', 'compile-fail']) {
    const dir = fileURLToPath(new URL(`./tests/java-corpus/${kind}/`, import.meta.url))
    if (existsSync(dir)) count += readdirSync(dir).filter((f) => f.endsWith('.java')).length
  }
  return count
}

// Relative base so the built short works from any subpath of the portfolio.
export default defineConfig({
  base: './',
  plugins: [react(), javaRunner()],
  define: { __JAVA_CHECKS__: JSON.stringify({ programs: recordedPrograms() }) },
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
    testTimeout: 60_000,
    maxConcurrency: 6,
  },
})
