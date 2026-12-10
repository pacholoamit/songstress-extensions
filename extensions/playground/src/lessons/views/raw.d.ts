// A test reads a view's file as text with Vite's `?raw` import, which
// vitest serves; the SDK's openView asks for the file so.
declare module '*.html?raw' {
  const text: string
  export default text
}
