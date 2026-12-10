import { songstress } from 'songstress/server'

const KEY = 'lesson/lifecycle'

// Kept in the extension's own part: no member is named.
const keep = async (field: string, event: object) => {
  await songstress.storage.patch(KEY, { [field]: { ...event } })
}

// Each told once, when the code runs. No permission is needed.
songstress.hooks.onInstall((event) => keep('installed', event))
songstress.hooks.onUpdate((event) => keep('updated', event))
songstress.hooks.onEnable((event) => keep('enabled', event))

// Told before the code stops, with ten seconds at most. Playground has no
// outside service to tell, so it writes a line to its log.
songstress.hooks.onDisable((event) => {
  console.log(`Playground ${event.version} is being switched off`)
})
// After it, the store, the settings and the secrets go.
songstress.hooks.onUninstall((event) => {
  console.log(`Playground ${event.version} is being removed`)
})

// What the hooks kept, for the lesson page.
songstress.commands.register('lifecycle-read', async () => ({
  value: (await songstress.storage.get(KEY)) ?? {},
}))
