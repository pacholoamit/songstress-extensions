/*! zustand 5.0.16 (vanilla store, shallow) | MIT License | Copyright (c) 2019 Paul Henschel */
// The one module that imports zustand (5.0.16, MIT, bundled into the SDK at
// build, as Preact is): its vanilla store and its shallow equality, and
// nothing of its React entry (the runtime is Preact). A stored store keeps
// its state itself (ui/stores.ts): zustand's persist writes a whole state
// with no condition, which loses one of two writers of different fields.
// Its types are zustand.d.ts beside it, written by the SDK: an author's
// declarations never name a package they do not install.

export { createStore as createVanillaStore } from 'zustand/vanilla'
export { shallow as shallowEqual } from 'zustand/vanilla/shallow'
