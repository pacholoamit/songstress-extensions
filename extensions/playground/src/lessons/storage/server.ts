import { songstress } from 'songstress/server'

const COUNT = 'sandbox/count'

// An exact count. Two devices adding one at once would each write the same
// new value, and one addition would be lost. Here each reads the count with
// its revision and writes on condition of it; refused, it reads again.
songstress.commands.register('storage-add', async (_input, { userId }) => {
  for (;;) {
    const was = await songstress.storage.read<number>(COUNT, { userId })
    const kept = await songstress.storage.set(COUNT, (was.value ?? 0) + 1, {
      userId, ifRevision: was.revision,
    })
    if (kept?.written !== false) return
  }
})

// Server code names the member's part with { userId }; with none, it is the
// extension's own, which no app reads.
songstress.commands.register('storage-forget', async (_input, { userId }) => {
  for (const key of await songstress.storage.keys('sandbox/', { userId })) {
    await songstress.storage.delete(key, { userId })
  }
})
