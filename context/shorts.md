# Shorts log

One row per short, oldest first. `pnpm run new-short` adds the row. Fill in technique and the live link when the short ships.

| Date | Short | Concept | Technique | Live |
|---|---|---|---|---|
| 2026-10-12 | [instant-film-upload](../shorts/2026-10-12-instant-film-upload/SHORT.md) | A file upload where each file prints as instant film and develops as its bytes arrive | WebGL2 develop shader, WAAPI motion, typed upload queue |  |
| 2026-10-12 | [liquid-glass-button](../shorts/2026-10-12-liquid-glass-button/SHORT.md) | A glass pill button that comes alive: it ripples, pinches into two drops, splashes and pulls itself back together | Raw WebGL2 sphere-traced SDF glass (refraction, dispersion, Fresnel exits), analytic choreography, refresh-aware quality governor | [liquid-glass-button-six.vercel.app](https://liquid-glass-button-six.vercel.app) |
| 2026-12-02 | [token-rain-b-sides](../shorts/2026-12-02-token-rain-b-sides/SHORT.md) | Eight more brands caught in the token rain: each logo an isometric slab with its own weather, one joke and one event per five-second loop | three.js with a fixed orthographic camera, logos extruded from SVG path data, drops and ripples as instanced quads refilled every frame, a 2D canvas that composes scene, interface pieces and type, every frame a pure function of loop time, a clock that can stop or rush and still loop, H.264 files encoded in the page with WebCodecs and checked by playing them back | [token-rain-b-sides.vercel.app](https://token-rain-b-sides.vercel.app) |
