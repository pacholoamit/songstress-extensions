// The client entry. It runs in each app that runs extension code (the web
// app, the desktop app, phone builds that are not from a store), beside the page,
// as the member signed in there. It draws Home and the lesson page; each
// lesson's live part is its own code, imported through src/lessons/index.ts.
// What a lesson registers at the top level of client code (a listener that
// hears on every page) is its client.ts, gathered by src/lessons/client.ts,
// which `pnpm manifest:playground` writes: only this entry imports it, so the
// tests that read the lessons with no host never run it.

import { songstress } from 'songstress/client'
import { HomePage } from './kit/HomePage'
import { LessonPage } from './kit/LessonPage'
import './lessons/client'

songstress.ui.pages.register('home', () => <HomePage />)
songstress.ui.pages.register('lesson', (context) => <LessonPage id={context.params.lesson} client={context.client} userId={context.userId} />)
