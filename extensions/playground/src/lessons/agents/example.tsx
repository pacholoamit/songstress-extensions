// #region example
import type { Action } from 'songstress/client'
import { Button, HStack, Stack, Text } from 'songstress/ui'

// Where the skill comes from: the starter writes it into a new project;
// the SDK carries it for one you have.
export const INSTALL = {
  new: 'npm create songstress-extension@latest',
  existing: 'cp -R node_modules/songstress/skill/skills/'
    + 'songstress-extensions .claude/skills/',
}
export type Project = keyof typeof INSTALL
// The docs as Markdown, an index of every page, for an agent to read.
const LLMS = 'https://songstress.app/llms.txt'
export type Copied = 'install' | 'prompt'

// Say what you want, in plain words.
export const promptOf = (idea: string) =>
  `Make a Songstress extension that ${idea.trim().replace(/\.$/, '')}.`

export function Example({ project, idea, onCopy }: {
  project: Project
  idea: string
  onCopy?: (copied: Copied) => void
}) {
  const copy = (copied: Copied, text: string) => (): Action => {
    onCopy?.(copied)
    return { type: 'copy', text }
  }
  return (
    <Stack gap="small">
      <Text style="code">{INSTALL[project]}</Text>
      <Text style="code">{promptOf(idea)}</Text>
      <HStack gap="small" wrap>
        <Button title="Copy the line" icon="copy"
          onPress={copy('install', INSTALL[project])} />
        <Button title="Copy the prompt" icon="copy"
          onPress={copy('prompt', promptOf(idea))} />
        <Button title="Open llms.txt" icon="external" emphasis="quiet"
          onPress={{ type: 'openUrl', url: LLMS }} />
      </HStack>
    </Stack>
  )
}
// #endregion
