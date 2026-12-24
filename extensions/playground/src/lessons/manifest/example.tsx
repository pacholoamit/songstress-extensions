// #region example
import { API_VERSION } from 'songstress'
import { MANIFEST_FILE, MANIFEST_SCHEMA_ID, MAX_MANIFEST_BYTES }
  from 'songstress/manifest'
import { MAX_MANIFEST_DEPTH, parseManifest } from 'songstress/manifest'
import { Callout, List, ListItem, Stack, Text } from 'songstress/ui'

export type Fields = Record<'id' | 'name' | 'version' | 'engines', string>

// A small manifest, as songstress.json holds it.
export const manifestText = ({ engines, ...fields }: Fields) =>
  JSON.stringify({
    $schema: MANIFEST_SCHEMA_ID,
    manifestVersion: 1,
    ...fields,
    description: 'Plays something quiet for the night.',
    engines: { songstress: engines },
  }, null, 2)

// What a server on this API says of it: nothing, when it installs it.
export const issuesOf = (fields: Fields) =>
  parseManifest(manifestText(fields), { apiVersion: API_VERSION }).issues

export function Example({ fields }: { fields: Fields }) {
  const issues = issuesOf(fields)
  return (
    <Stack gap="small">
      <Text style="code">{manifestText(fields)}</Text>
      {issues.length === 0 ? (
        <Callout tone="success" title="A server installs it"
          text={`As a server on API ${API_VERSION} reads it.`} />
      ) : (
        <List>
          {issues.map((issue, at) => (
            <ListItem id={`issue-${at + 1}`} title={issue.code}
              subtitle={`${issue.pointer}: ${issue.message}`} />
          ))}
        </List>
      )}
      <Text style="caption" tone="muted">
        {`${MANIFEST_FILE} is read whole: ${MAX_MANIFEST_BYTES / 1024} KiB`
          + ` and ${MAX_MANIFEST_DEPTH} levels deep at most.`}
      </Text>
    </Stack>
  )
}
// #endregion
