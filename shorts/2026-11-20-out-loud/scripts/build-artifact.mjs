// Turns the Vite build into one HTML file shaped for publishing as an artifact:
// the page's own title, fonts, stylesheet and script inlined, with no doctype, head or body tags
// (the publisher wraps the file in those). Run `pnpm build` first, then `pnpm artifact`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
for (const file of ['assets/app.js', 'assets/app.css']) {
  if (!existsSync(join(dist, file))) {
    console.error(`build-artifact: dist/${file} is missing. Run the build first.`)
    process.exit(1)
  }
}

const css = readFileSync(join(dist, 'assets', 'app.css'), 'utf8')
// An inline script ends at the first "</script", and "<!--" changes how the rest is parsed.
// Both can only appear inside strings here, where the escaped forms mean the same thing.
const js = readFileSync(join(dist, 'assets', 'app.js'), 'utf8')
  .replace(/<\/script/gi, '<\\/script')
  .replace(/<!--/g, '<\\!--')

if (/fake-claude|__fake/.test(js)) {
  console.error('build-artifact: the stand-in host leaked into the build.')
  process.exit(1)
}

const html = `<title>Out Loud</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Lexend:wght@300;400;500;600&display=swap">
<style>
${css}
</style>
<div id="root"></div>
<script type="module">
${js}
</script>
`

const outDir = join(root, 'artifact')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'out-loud.html'), html)
console.log(`artifact/out-loud.html written, ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`)
