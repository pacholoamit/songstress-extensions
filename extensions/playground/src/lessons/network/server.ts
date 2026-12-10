// #region example
import { fetchJson, nullIfMissing, songstress } from 'songstress/server'

// The one file this lesson fetches. A request reaches only the hosts the
// manifest's network permission names (here songstress.app), and leaves
// from the server: 30 seconds and 2.5 MiB at most.
const FILE = 'https://songstress.app/manifest.webmanifest'

songstress.commands.register('network-fetch', async () => {
  // fetchJson asks for JSON and throws an HttpStatusError for a status
  // that is not 2xx; nullIfMissing answers null for a 404 or a 410.
  const app = await nullIfMissing(() => fetchJson<{ name?: string }>(FILE))
  return { value: app?.name ?? null }
})

// A webhook's signature: the server works the digest out, as hex.
songstress.commands.register<{ message: string }>(
  'network-sign',
  async (input) => ({
    value: await songstress.net.hmacSha256('practice key', input.message),
  }),
)
// #endregion
