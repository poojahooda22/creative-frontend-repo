/// <reference types="vite/client" />

/** True only under `vite dev`, where the local Java runner exists. */
declare const __JAVA_RUNNER__: boolean
/** How many recorded programs the page's Java compiler is checked against, counted when the app is built. */
declare const __JAVA_CHECKS__: { programs: number }
