// #region example
import {
  VIEW_CAPS, VIEW_STYLE, viewStyleRefused, viewWeight,
} from 'songstress/ui'

// A view whose one sheet is `css`, as a parser hands it to viewWeight. In
// a page: viewWeight(new DOMParser().parseFromString(file, 'text/html')).
const sheet = (css: string) => ({
  nodeName: '#document',
  childNodes: [{ nodeName: 'HTML', tagName: 'HTML', childNodes: [
    { nodeName: 'HEAD', tagName: 'HEAD', childNodes: [{
      nodeName: 'STYLE', tagName: 'STYLE',
      childNodes: [{ nodeName: '#text', nodeValue: css }],
    }] },
    { nodeName: 'BODY', tagName: 'BODY' },
  ] }],
})

// What an app says of a view with this style.
export function weigh(css: string): string {
  const { styleChars } = viewWeight(sheet(css))
  if (!viewStyleRefused(css)) {
    return `Drawn: ${styleChars} of ${VIEW_CAPS.styleChars} characters of style`
  }
  // viewStyleRefused reads it with its escapes undone (VIEW_STYLE.escape).
  return VIEW_STYLE.refused.test(css)
    ? 'Refused: it dresses a field as a password box'
    : 'Refused, escapes and all: it dresses a field as a password box'
}
// #endregion
