// The live part: Playground's own manifest under each profile, with its
// screenshots or without them, as `songstress check` would say it.

import { MANIFEST_PROFILES, type ManifestProfile } from 'songstress/manifest'
import { Segmented, Switch, useState } from 'songstress/ui'
import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, issuesOf } from './example'

const TITLES: Readonly<Record<ManifestProfile, string>> = { install: 'Install', listing: 'Listing' }

export function Practice({ meet }: PracticeProps) {
  const [profile, setProfile] = useState<ManifestProfile>('install')
  const [screenshots, setScreenshots] = useState(true)
  const [seen, setSeen] = useState<readonly ManifestProfile[]>(['install'])

  const check = (nextProfile: ManifestProfile, nextScreenshots: boolean) => {
    setProfile(nextProfile)
    setScreenshots(nextScreenshots)
    const now = seen.includes(nextProfile) ? seen : [...seen, nextProfile]
    setSeen(now)
    const both = now.length === MANIFEST_PROFILES.length ? meet(0) : undefined
    const refused = nextProfile === 'listing' && issuesOf(nextProfile, nextScreenshots).length > 0
    return (refused ? meet(1) : undefined) ?? both
  }
  const knobs = (
    <>
      <Segmented
        label="Profile"
        options={MANIFEST_PROFILES.map((value) => ({ value, title: TITLES[value] }))}
        value={profile}
        onChange={(value) => check(value as ManifestProfile, screenshots)}
      />
      <Switch label="Keep its screenshots" value={screenshots} onChange={(value) => check(profile, value)} />
    </>
  )
  return (
    <TryIt knobs={knobs}>
      <Example profile={profile} screenshots={screenshots} />
    </TryIt>
  )
}
