// The client entry. It runs in each app that runs extension code (the web
// app, the macOS app, phone builds that are not from a store), beside the page,
// as the member signed in there. It draws Home and the lesson page; each
// lesson's live part is its own code, imported through src/lessons/index.ts.

import { songstress } from 'songstress/client'
import { HomePage } from './kit/HomePage'
import { LessonPage } from './kit/LessonPage'

songstress.ui.pages.register('home', () => <HomePage />)
songstress.ui.pages.register('lesson', (context) => <LessonPage id={context.params.lesson} client={context.client} userId={context.userId} />)
