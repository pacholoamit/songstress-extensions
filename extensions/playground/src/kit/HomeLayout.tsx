// Home's order, top to bottom, for both homes: the app's (HomePage, client
// code) and the guide's (guide/GuideHome, drawn by the server). The admin's
// line for every member (when set), the hero, the search and what it shows,
// and at the foot starting again and Playground's page of the docs. No
// marketing, no version line, no labels over headings.

import { Button, HStack, Stack, Text, type Handler, type UiElement } from 'songstress/ui'
import { PLAYGROUND_DOCS, WORDS } from './words'

export interface HomeLayoutProps {
  /** The server's line for every member, when the admin set one. */
  readonly welcome: string | undefined
  readonly hero: UiElement
  /** The search field, and what is shown under it: the contents, or what it found. */
  readonly find: UiElement
  readonly shown: UiElement
  /** Starting again, once the person said yes to the question. */
  readonly onReset: Handler
}

export function HomeLayout({ welcome, hero, find, shown, onReset }: HomeLayoutProps) {
  return (
    <Stack gap="large">
      {welcome ? <Text tone="muted">{welcome}</Text> : null}
      {hero}
      <Stack gap="medium">
        {find}
        {shown}
      </Stack>
      <HStack gap="small" wrap>
        <Button key="reset" title={WORDS.reset} emphasis="quiet" onPress={onReset} />
        <Button key="in-docs" title={WORDS.inTheDocs} emphasis="quiet" onPress={{ type: 'openUrl', url: PLAYGROUND_DOCS }} />
      </HStack>
    </Stack>
  )
}

/** The question before starting again. */
export const RESET_QUESTION = { title: WORDS.resetTitle, message: WORDS.resetMessage, confirm: WORDS.resetConfirm, destructive: true } as const
