// songstress/sandbox/canvas: the drawing types a canvas of client code
// draws with (songstress/ui's Canvas), for a project that adds
// "songstress/sandbox/canvas" to its tsconfig.json's `types`. It is one line,
// TypeScript's library of a worker, and the truth about it is this: it brings
// the drawing types (OffscreenCanvasRenderingContext2D, WebGL2RenderingContext,
// and what they take), and with them the names of a worker's other globals
// (fetch, WebSocket, indexedDB...), which the extension's sandbox does not
// give, and which fail when called. Reach the network with songstress.net.

/// <reference lib="webworker" />
