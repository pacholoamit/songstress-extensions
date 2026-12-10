// songstress/view: the API of an in-app view's code (views[].inApp, SPEC.md
// section 10, "Views"). The code runs in a worker beside the view's own HTML
// and CSS, never in its document: it changes elements by their id (`update`),
// hears the person and the frame (`on`), draws on the document's canvases
// (`drawCanvas`), and calls the few members of the API a view has
// (`songstress`), under the extension's permissions.

export { viewApi as songstress } from './host'
export { drawCanvas, on, update, viewState } from './view/runtime'
export type { ViewCanvasOptions, ViewChange, ViewDraw, ViewState } from './view/runtime'
export type { ViewEvent, ViewImage, ViewTheme } from './ui/viewContract'
export type { ViewApi } from './api/api'
export { API_VERSION } from './version'
