// The style an in-app view may not hold (the review of Phase C, M3): a
// field's typing drawn as a password's dots. The SDK's rule
// (viewStyleRefused), the app's (viewMarkup.ts) and the frame's own script
// (shim.view.js) are each held to these cases, so the three read one rule.
// Each is the text of a sheet or a style attribute as the parser hands it on.

/** Style refused: `text-security` as a name of its own, however it is written. */
export const REFUSED_STYLES: readonly (readonly [name: string, css: string])[] = [
  ['the property in a sheet', 'input { -webkit-text-security: disc }'],
  ['the property in an attribute', '-webkit-text-security:circle'],
  ['the property with no prefix', '#pin { text-security: square }'],
  ['another engine’s prefix', '#pin { -moz-text-security: disc }'],
  ['in capitals', '#pin { -WEBKIT-Text-Security: disc }'],
  ['after another declaration, as important', '#pin{color:red;-webkit-text-security:disc!important}'],
  ['a letter as a hex escape', '#pin { -webkit-text-\\73 ecurity: disc }'],
  ['its first hyphen as a hex escape', '#pin { \\2d webkit-text-security: disc }'],
  ['a six-digit escape', '#pin { -webkit-\\000074ext-security: disc }'],
  ['a letter escaped as itself', '#pin { -webkit-te\\xt-secu\\rity: disc }'],
  ['a comment before it and before its colon', '#pin { /* x */-webkit-text-security/**/: disc }'],
  ['inside a media and a supports rule', '@media (min-width: 1px) { @supports (color: red) { #pin { -webkit-text-security: disc } } }'],
  ['in a nested rule', 'form { color: red; & input { -webkit-text-security: disc } }'],
  ['after a nested rule', 'form { input { color: red } -webkit-text-security: disc }'],
  ['after a string that holds a comment’s opening', '#pin { content: "/*"; -webkit-text-security: disc; quotes: "*/" }'],
]

/** Style kept: the words near it, a custom property and a class by a name like it. */
export const KEPT_STYLES: readonly (readonly [name: string, css: string])[] = [
  ['a field in the theme’s colours', 'input { color: var(--songstress-text); background: var(--songstress-surface) }'],
  ['a custom property by a name like it', '#pin { --text-security-hint: 1; --app-text-security: 0 }'],
  ['a class by a name like it', '.text-security-off, .no-text-security { letter-spacing: 1px }'],
  ['the words with a space between', 'p::after { content: "text security" }'],
]
