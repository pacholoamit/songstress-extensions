// The one module that imports Preact (11.2.0, MIT, bundled into the SDK at
// build). Its types are preact.d.ts beside it, written by the SDK: see there
// why this file is JavaScript.

export { Component, createElement, Fragment as PreactFragment, isValidElement, options, render } from 'preact'
// Preact's hooks as one object: songstress/ui's hooks of the same names wrap them (ui/hooks.ts).
export * as hooks from 'preact/hooks'
