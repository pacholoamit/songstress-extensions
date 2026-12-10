// #region example
import type { Action } from 'songstress/client'
import { Button, Stack, Text } from 'songstress/ui'

export type Step = 'build' | 'pack' | 'dev' | 'release'
export type Layout = 'single' | 'multi'
export type Release = { id: string, version: string, layout: Layout }

// What each step runs in a terminal, for one release of an extension.
export function commandsOf(step: Step, { id, version, layout }: Release) {
  const tag = layout === 'single' ? `v${version}` : `${id}@${version}`
  return {
    build: ['npx songstress build'],
    pack: [`npx songstress pack --out dist/${id}-${version}.songstress`],
    dev: [
      // The password from SONGSTRESS_PASSWORD, never an option.
      'read -rs SONGSTRESS_PASSWORD && export SONGSTRESS_PASSWORD',
      'npx songstress dev --server http://music.local:8090 \\',
      '  --email you@example.com',
    ],
    // The tag starts the release workflow.
    release: ['npx songstress check', `git tag ${tag}`,
      `git push origin ${tag}`],
  }[step]
}

export function Example({ step, release, onCopy }: {
  step: Step
  release: Release
  onCopy?: (step: Step) => void
}) {
  const commands = commandsOf(step, release).join('\n')
  const copy = (): Action => {
    onCopy?.(step)
    return { type: 'copy', text: commands }
  }
  return (
    <Stack gap="small">
      <Text style="code">{commands}</Text>
      <Button title="Copy the commands" icon="copy" onPress={copy} />
    </Stack>
  )
}
// #endregion
