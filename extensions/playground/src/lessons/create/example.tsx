// #region example
import type { Action } from 'songstress/client'
import { Button, List, ListItem, Stack, Text } from 'songstress/ui'
import { filesOf, HINTS, type Layout, type Template } from './starter'

// The command that starts your project, as you chose it.
export function commandOf(template: Template, layout: Layout, id: string) {
  const folder = id.split('.')[1] ?? 'my-extension'
  return `npm create songstress-extension@latest ${folder} -- --yes`
    + ` --template ${template} --layout ${layout} --id ${id}`
}

export function Example({ template, layout, id, onCopy }: {
  template: Template
  layout: Layout
  id: string
  onCopy?: () => void
}) {
  const command = commandOf(template, layout, id)
  // One extension is released by v<version>; one of several by its id.
  const tag = layout === 'single' ? 'v0.1.0' : `${id}@0.1.0`
  const copy = (): Action => {
    onCopy?.()
    return { type: 'copy', text: command }
  }
  return (
    <Stack gap="small">
      <Text tone="muted">{HINTS[template]}</Text>
      <Text style="code">{command}</Text>
      <List>
        {filesOf(template, layout, id).map((file) => (
          <ListItem id={file.path} title={file.path} subtitle={file.says} />
        ))}
      </List>
      <Text tone="muted">{`Its first release is the tag ${tag}.`}</Text>
      <Button title="Copy the command" icon="copy" onPress={copy} />
    </Stack>
  )
}
// #endregion
