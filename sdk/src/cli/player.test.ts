import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { playerUnheard } from './player.ts'

// songstress check's warning of a usePlayer whose hooks the manifest does not list.

const root = mkdtempSync(join(tmpdir(), 'songstress-player-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

function extension(name: string, client: string): string {
  const folder = join(root, name)
  mkdirSync(join(folder, 'src'), { recursive: true })
  writeFileSync(join(folder, 'src', 'client.tsx'), client)
  return folder
}

const CODE = "import { Text, usePlayer } from 'songstress/ui'\n\nexport function Now() {\n  const player = usePlayer()\n  return <Text>{player?.song?.title ?? ''}</Text>\n}\n"

describe('a usePlayer the manifest gives no hook', () => {
  it('is warned of at its first call when the manifest lists none of the player hooks', async () => {
    const folder = extension('unheard', CODE)
    const found = await playerUnheard(folder, { hooks: { client: ['onMessage'] } })
    expect(found.map(({ code, pointer }) => [code, pointer])).toEqual([['PLAYER_HOOKS_UNLISTED', 'src/client.tsx:4']])
  })

  it('is not, once one of them is listed, or when nothing calls usePlayer', async () => {
    expect(await playerUnheard(extension('heard', CODE), { hooks: { client: ['onTrackChange'] } })).toEqual([])
    expect(await playerUnheard(extension('none', "export const usePlayerLater = 1\nexport const player = songstressPlayer.usePlayer\n"), {})).toEqual([])
  })

  it('is not, for a call in a comment', async () => {
    const commented = "// const player = usePlayer()\n/* usePlayer() */\nexport const later = 1 // usePlayer()\n"
    expect(await playerUnheard(extension('commented', commented), {})).toEqual([])
  })
})
