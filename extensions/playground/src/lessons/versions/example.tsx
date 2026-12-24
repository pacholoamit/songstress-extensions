// #region example
import { compareVersions, parseRange, parseVersion, satisfiesRange,
  type Version, type VersionRange } from 'songstress/manifest'
import { Callout, Stack, Table, Text } from 'songstress/ui'

const HOSTS = ['0.1.0', '0.1.4', '0.1.13', '0.1.17', '0.2.0', '1.0.0-beta.1']
const read = (text: string) => parseVersion(text) as Version
const say = ({ major, minor, patch, prerelease: pre }: Version) =>
  `${major}.${minor}.${patch}` + (pre.length > 0 ? `-${pre.join('.')}` : '')

/** Whether a host of API `host` runs an extension that asks for `range`. */
export const takes = (range: string, host: string) => {
  const asked = parseRange(range)
  return asked ? satisfiesRange(read(host), asked) : null
}
// "-0" is the first prerelease: ^0.1.4 stops before 0.2.0's prereleases.
const reach = ({ from, before, exact }: VersionRange) => exact
  ? `It takes ${say(from)} alone.`
  : `It takes hosts from ${say(from)}` + (before ? ` up to, not including,`
    + ` ${say({ ...before, prerelease: [] })}.` : ' on.')

export function Example({ range, here }: { range: string, here: string }) {
  const asked = parseRange(range)
  if (!asked) return <Callout tone="warning" title="Not a range"
    text="Try ^0.1.4, ~1.2.0, >=0.1.10, >=1.2.0 <2.0.0, or 0.1.16." />
  const hosts = [...new Set([...HOSTS, here])]
    .sort((a, b) => compareVersions(read(a), read(b)))
  return (
    <Stack gap="small">
      <Text tone="muted">{reach(asked)}</Text>
      <Table
        columns={[
          { id: 'host', title: 'Host' },
          { id: 'runs', title: 'Runs it' },
        ]}
        rows={hosts.map((host) => {
          const runs = takes(range, host)
          return { id: host, cells: [
            host === here ? `${host}, this server` : host,
            runs ? { type: 'badge', text: 'Yes', tone: 'success' } : 'No',
          ] }
        })}
      />
    </Stack>
  )
}
// #endregion
