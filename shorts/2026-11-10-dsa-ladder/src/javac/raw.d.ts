// The runtime is shipped as text, so it is imported with Vite's `?raw` suffix.
// The app's own config gets this declaration from vite/client; the build checks get it from here.
declare module '*?raw' {
  const text: string
  export default text
}
