// What a lesson says when its live part cannot run: a permission the member or
// the admin has not allowed (Needs), or an app that does not draw what it
// teaches (Elsewhere). The words, the code and Read more stay either way.

import type { PermissionName } from 'songstress/client'
import { Callout, Text, useAsync } from 'songstress/ui'
import { lacking, OPEN_MANAGE, OPEN_SETTINGS, readGrants } from './grants'
import type { LessonMeta } from './types'
import { elsewhereWords, NEEDS, WORDS } from './words'

/** The callout of a missing permission, read again each time the lesson shows; nothing while all is allowed. */
export function Needs({ needs }: { needs: readonly PermissionName[] | undefined }) {
  // A lesson that needs nothing asks nothing.
  const grants = useAsync(async () => (needs?.length ? readGrants() : undefined), [needs?.join()])
  const missing = lacking(needs, grants.data)
  return missing ? <Missing name="needs" missing={missing} /> : null
}

/** What is missing, and who allows it. */
export interface MissingGrant {
  readonly who: 'member' | 'admin'
  readonly reason: string
}

/** The callout of a permission missing, keyed by `name`: who allows it, where, and why Playground asks. */
export function Missing({ name, missing }: { name: string; missing: MissingGrant }) {
  if (missing.who === 'member') {
    return <Callout key={name} tone="warning" title={NEEDS.memberTitle} text={NEEDS.memberText(missing.reason)} {...buttonOf(NEEDS.openSettings, OPEN_SETTINGS)} />
  }
  return <Callout key={name} tone="warning" title={NEEDS.adminTitle} text={NEEDS.adminText(missing.reason)} {...buttonOf(NEEDS.openManage, OPEN_MANAGE)} />
}

const buttonOf = (title: string, action: typeof OPEN_SETTINGS) => (action ? { buttonTitle: title, onPress: action } : {})

/** In a lesson's live part, where a call was refused for a permission (`permission-denied`): the callout above, from
 * host.permissions(), says which and who allows it, so the live part says only that it waits for it. */
export function NotYet() {
  return <Text key="not-yet" tone="muted">{WORDS.notYet}</Text>
}

/** Where the lesson runs, said in the place of its live part. */
export function Elsewhere({ lesson }: { lesson: Pick<LessonMeta, 'elsewhere' | 'runs'> }) {
  const words = lesson.elsewhere ?? elsewhereWords(lesson.runs)
  return <Callout key="elsewhere" tone="info" title={words.title} text={words.text} />
}
