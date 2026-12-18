// Checks an encoded film, decoding every frame in headless Chrome (no ffmpeg here):
//   black frames (mean brightness under 8), frozen frames (no pixel change from the frame before),
//   and the loop seam: the change from the last frame to the first, against the ordinary frame steps.
// It also writes a contact sheet with one frame per beat, read from the file itself.
// usage: node check/videocheck.mjs <video.mp4> <out dir> [fps=60]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openChrome } from './cdp.mjs'

const [videoPath, outDir, fpsText = '60'] = process.argv.slice(2)
if (!videoPath || !outDir) throw new Error('usage: node check/videocheck.mjs <video.mp4> <out dir> [fps]')
const fps = Number(fpsText)
mkdirSync(outDir, { recursive: true })

// Which encoder wrote the file: x264 leaves its settings string in the stream.
const bytes = readFileSync(videoPath)
const x264 = bytes.toString('latin1').match(/x264 - core \d+[^\0]{0,60}/)?.[0] ?? 'no x264 settings string found'

const page = await openChrome(['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
try {
  await page.send('Page.navigate', { url: pathToFileURL(join(resolve(outDir), 'blank.html')).href.replace('blank.html', '') })
  const result = await page.evaluate(`(async () => {
    const video = document.createElement('video')
    video.muted = true
    video.preload = 'auto'
    video.src = ${JSON.stringify(pathToFileURL(resolve(videoPath)).href)}
    await new Promise((ok, fail) => {
      video.addEventListener('loadeddata', ok, { once: true })
      video.addEventListener('error', () => fail(new Error('the film did not decode')), { once: true })
    })
    const fps = ${fps}
    const frames = Math.round(video.duration * fps)
    const W = 400, H = Math.round(W * video.videoHeight / video.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const grab = async (f) => {
      const shown = await new Promise((done) => {
        let settled = false
        const finish = (v) => { if (!settled) { settled = true; done(v) } }
        video.requestVideoFrameCallback((_, meta) => finish(Math.round(meta.mediaTime * fps)))
        video.addEventListener('seeked', () => setTimeout(() => finish(null), 400), { once: true })
        video.currentTime = (f + 0.5) / fps
      })
      ctx.drawImage(video, 0, 0, W, H)
      const data = ctx.getImageData(0, 0, W, H).data
      const lum = new Float32Array(W * H)
      let sum = 0
      for (let i = 0; i < lum.length; i++) { lum[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]; sum += lum[i] }
      return { lum, mean: sum / lum.length, shown }
    }
    const diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length }
    const means = [], steps = [], misses = []
    let first = null, prev = null
    for (let f = 0; f < frames; f++) {
      const g = await grab(f)
      if (g.shown !== null && g.shown !== f) misses.push(f)
      means.push(+g.mean.toFixed(2))
      if (prev) steps.push(+diff(prev, g.lum).toFixed(4))
      if (!first) first = g.lum
      prev = g.lum
    }
    const seam = +diff(prev, first).toFixed(4)
    // One still per beat (0.4 s), straight from the file, for the contact sheet.
    const perBeat = Math.round(fps * 0.4)
    const sheet = document.createElement('canvas')
    const cols = 5, tw = 320, th = Math.round(tw * video.videoHeight / video.videoWidth), pad = 6, label = 20
    const count = Math.ceil(frames / perBeat)
    sheet.width = cols * (tw + pad) + pad
    sheet.height = Math.ceil(count / cols) * (th + label + pad) + pad
    const sc = sheet.getContext('2d')
    sc.fillStyle = '#3a3a3a'; sc.fillRect(0, 0, sheet.width, sheet.height)
    for (let k = 0; k < count; k++) {
      await grab(k * perBeat)
      const x = pad + (k % cols) * (tw + pad), y = pad + Math.floor(k / cols) * (th + label + pad)
      sc.fillStyle = '#ffde59'; sc.font = 'bold 13px monospace'; sc.fillText('f' + k * perBeat, x + 2, y + 14)
      sc.drawImage(video, x, y + label, tw, th)
    }
    return { width: video.videoWidth, height: video.videoHeight, duration: video.duration, frames, means, steps, seam, misses, sheet: sheet.toDataURL('image/jpeg', 0.9) }
  })()`)
  writeFileSync(join(outDir, 'film-sheet.jpg'), Buffer.from(result.sheet.split(',')[1], 'base64'))
  const sorted = [...result.steps].sort((a, b) => a - b)
  const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
  const report = {
    file: videoPath,
    encoder: x264,
    size: `${result.width}x${result.height}`,
    duration: result.duration,
    frames: result.frames,
    seekMisses: result.misses.length,
    blackFrames: result.means.filter((m) => m < 8).length,
    frozenFrames: result.steps.filter((s) => s < 0.002).length,
    meanBrightness: { min: Math.min(...result.means), max: Math.max(...result.means) },
    frameStep: { min: sorted[0], median: pct(0.5), p95: pct(0.95), max: sorted[sorted.length - 1] },
    seamStep: result.seam,
  }
  writeFileSync(join(outDir, 'videocheck.json'), JSON.stringify({ ...report, steps: result.steps, means: result.means }, null, 1))
  console.log(JSON.stringify(report, null, 1))
} finally {
  await page.close()
}
