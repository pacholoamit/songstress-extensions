// #region example
import { type ManifestProfile, validateManifest } from 'songstress/manifest'
import { Stack, Text } from 'songstress/ui'
import manifest from '../../../songstress.json'

// Playground's own manifest, with its screenshots or without them.
const shown = (screenshots: boolean) => screenshots ? manifest
  : Object.fromEntries(Object.entries(manifest)
    .filter(([field]) => field !== 'screenshots'))

/** What `songstress check` says of it, under a profile. */
export const issuesOf = (profile: ManifestProfile, screenshots: boolean) =>
  validateManifest(shown(screenshots), { profile }).issues

export function Example({ profile, screenshots }: {
  profile: ManifestProfile
  screenshots: boolean
}) {
  const issues = issuesOf(profile, screenshots)
  const asked = profile === 'install' ? '' : ` --profile ${profile}`
  const said = issues.length === 0
    ? [`ok    playground: ${manifest.id} ${manifest.version}`]
    : ['fails playground', ...issues.map(({ code, pointer, message }) =>
      `        ${code} ${pointer}: ${message}`)]
  return (
    <Stack gap="small">
      <Text style="code">
        {[`$ npx songstress check${asked}`, ...said].join('\n')}
      </Text>
      <Text tone="muted">{issues.length === 0
        ? 'It exits 0: everything passed.'
        : 'It exits 1: a check failed, and CI stops here.'}</Text>
    </Stack>
  )
}
// #endregion
