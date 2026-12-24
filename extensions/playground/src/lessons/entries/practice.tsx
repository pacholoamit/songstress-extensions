// The live part: this app's own answer to host.info(), and the apps this
// lesson has been opened in, kept for the member under "lesson/entries" so
// a second app sees the first. Under it, the hooks each entry may list.

import type { Platform } from 'songstress/client'
import { CLIENT_HOOKS, SERVER_HOOKS } from 'songstress/manifest'
import { createStoredStore, ProseText, Segmented, Stack, useEffect, useState, useStore } from 'songstress/ui'
import { scratchKey } from '../../kit/reset'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example } from './example'

const NAMES: Readonly<Record<Platform, string>> = { web: 'the web app', desktop: 'the desktop app', ios: 'an iPhone or iPad', android: 'an Android phone' }

/** The apps this lesson was opened in. */
const opened = createStoredStore(scratchKey('entries'), { seen: [] as Platform[] }, (set, get) => ({
  saw(platform: Platform) {
    if (!get().seen.includes(platform)) set({ seen: [...get().seen, platform] })
  },
}))

const HOOKS = { server: SERVER_HOOKS, client: CLIENT_HOOKS } as const

export function Practice({ meet, note, client }: PracticeProps) {
  const seen = useStore(opened, (state) => state.seen)
  const [side, setSide] = useState<keyof typeof HOOKS>('server')
  useEffect(() => opened.getState().saw(client.platform), [client.platform])
  useEffect(() => {
    note(1, `Opened in ${seen.map((platform) => NAMES[platform]).join(' and ')}`)
    if (seen.length > 1) meet(1)
  }, [seen.length])

  const knobs = (
    <Segmented
      label="Hooks an entry may list"
      options={[
        { value: 'server', title: `Server, ${SERVER_HOOKS.length}` },
        { value: 'client', title: `Client, ${CLIENT_HOOKS.length}` },
      ]}
      value={side}
      onChange={(value) => setSide(value as keyof typeof HOOKS)}
    />
  )
  return (
    <Stack gap="medium">
      <TryIt knobs={knobs}>
        <Example onInfo={() => meet(0)} />
      </TryIt>
      <ProseText blocks={[HOOKS[side].map((hook) => `\`${hook}\``).join(', ')]} />
    </Stack>
  )
}
