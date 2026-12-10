// The lessons of the curriculum not written yet, each with what it will
// teach, by the coverage test's names (test/coverage.test.ts says them). The builder
// who writes a lesson moves its entry here into the lesson's `covers` and
// deletes it; test/coverage.test.ts fails while a written lesson stays here,
// or an unwritten one is missing. Playground is released when this is empty.
// A lesson whose subject the SDK does not record by name (the starter, the
// logs, the agent's skill) waits here with nothing.

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const PENDING: Readonly<Record<string, readonly string[]>> = {
  // Surfaces

  // Songstress's data
  queue: ['queue.get', 'queue.add', 'queue.remove', 'queue.move', 'queue.clear', ...hooks('onQueueChange'), 'action:queue'],
  'app-events': hooks('onNavigate', 'onAppearanceChange', 'onVisibilityChange', 'onConnectionChange', 'onFavorite'),
  users: ['users.get', 'users.list', ...hooks('onUserChange', 'onJamChange'), 'permission:users.read'],

  // Providers
  providers: [
    'PROVIDER_KINDS',
    'ProviderFailure',
    'contributes:providers',
    'permission:providers',
    ...['search', 'lookup', 'links', 'lyrics', 'metadata', 'artwork', 'artistInfo', 'scrobble', 'recommend', 'play', 'download'].map((kind) => `provider:${kind}`),
  ],
  'provider-search': ['registerCatalog', 'providers.search.register', 'providers.lookup.register', 'providers.links.register'],
  'provider-lyrics': ['providers.lyrics.register'],
  'provider-metadata': ['providers.metadata.register', 'providers.artwork.register', 'providers.artistInfo.register'],
  'provider-scrobble': ['providers.scrobble.register', 'providers.recommend.register'],
  'provider-play': ['providers.play.register', 'providers.download.register'],
}
