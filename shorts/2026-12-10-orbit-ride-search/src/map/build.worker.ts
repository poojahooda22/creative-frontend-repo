import { buildMap, transferables } from './build'

// Builds the map off the page's main thread and hands the arrays over without copying them.
// A failure here reaches the page as the worker's error event.
const build = buildMap()
self.postMessage(build, { transfer: transferables(build) })
