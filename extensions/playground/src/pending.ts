// The lessons of the curriculum not written yet, each with what it will
// teach, by the coverage test's names (test/coverage.test.ts says them). The builder
// who writes a lesson moves its entry here into the lesson's `covers` and
// deletes it; test/coverage.test.ts fails while a written lesson stays here,
// or an unwritten one is missing. Playground is released when this is empty.
// A lesson whose subject the SDK does not record by name (the starter, the
// logs, the agent's skill) waits here with nothing.

const hooks = (...names: string[]) => names.flatMap((name) => [`hooks.${name}`, `hook:${name}`])

export const PENDING: Readonly<Record<string, readonly string[]>> = {
  // Start here
  create: [],
  manifest: [
    'manifest:id',
    'manifest:name',
    'manifest:version',
    'manifest:description',
    'validateManifest',
    'parseManifest',
    'MANIFEST_FILE',
    'MANIFEST_SCHEMA',
    'MANIFEST_SCHEMA_ID',
    'MAX_MANIFEST_BYTES',
    'MAX_MANIFEST_DEPTH',
    'UNSAFE_CODE_POINTS',
    'RESERVED_PUBLISHERS',
    'MANIFEST_ERROR_CODES',
  ],
  entries: ['API_VERSION', 'UI_VERSION', 'host.info', 'CLIENT_HOOKS', 'SERVER_HOOKS', 'manifest:entry', 'manifest:hooks', 'manifest:platforms'],
  permissions: ['API_PERMISSIONS', 'PERMISSIONS', 'HOOK_PERMISSIONS', 'manifest:permissions'],
  sandbox: ['UI_CAPS', 'SURFACE_CAPS'],
  errors: ['SongstressError', 'ProviderFailure'],
  debugging: [],

  // Components
  jsx: ['jsx', 'jsxs', 'jsxDEV', 'Fragment', 'JSX'],
  stacks: ['Stack', 'HStack', 'Spacer', 'Divider', 'SPACES', 'ALIGNS', 'JUSTIFIES', 'WIDTHS'],
  boxes: ['Grid', 'Box', 'Section'],
  tabs: ['Tabs', 'Tab', 'Collapsible'],
  text: ['Text', 'ProseText', 'TONES'],
  glyphs: ['Glyph', 'Badge', 'ICON_NAMES', 'isKnownIcon', 'SIZES'],
  images: ['Image', 'Cover', 'contributes:assets'],
  sprites: ['Sprite', 'spriteRuns', 'contributes:assets'],
  feedback: ['Progress', 'Callout', 'Empty', 'Skeleton'],

  // Controls and forms
  'text-input': ['TextInput', 'SearchField'],
  dates: ['DatePicker'],
  handlers: ['withValue', 'action:invoke'],
  forms: ['screen:form'],

  // Collections
  lists: ['List', 'ListItem', 'screen:list'],
  tables: ['Table'],
  trees: ['Tree', 'TreeItem', 'screen:tree'],
  shelves: ['Shelf', 'MediaCard', 'screen:grid'],
  'library-items': ['SongItem', 'AlbumItem', 'ArtistItem', 'PlaylistItem', 'PlayButton', 'action:play', 'action:queue'],

  // State
  'use-state': ['useState', 'useReducer', 'useRef'],
  effects: ['useEffect', 'useMemo', 'useCallback', 'MOUNT_LIMIT', 'MOUNT_INTERVAL'],
  async: ['useAsync'],
  stores: ['createStore', 'useStore', 'shallow'],
  stored: ['createStoredStore', 'useHydrated', 'useStored'],
  storage: ['storage.get', 'storage.read', 'storage.set', 'storage.delete', 'storage.keys', 'storage.onChange', 'permission:storage'],
  'server-once': [],

  // Surfaces
  pages: ['ui.pages.register', 'ui.navigate', 'action:navigate', 'contributes:pages'],
  screens: ['screen:list', 'screen:grid', 'screen:tree', 'screen:detail', 'screen:form'],
  panels: ['ui.panels.register', 'PANEL_LOCATIONS', 'panel:home', 'panel:now-playing', 'panel:album', 'panel:artist', 'panel:playlist', 'contributes:panels'],
  status: ['ui.status.register', 'ui.status.set', 'contributes:status'],
  sidebar: ['ui.sidebar.setBadge', 'contributes:sidebar'],
  menus: [
    'MENU_LOCATIONS',
    'menu:song/context',
    'menu:album/context',
    'menu:artist/context',
    'menu:playlist/context',
    'menu:queue/item',
    'menu:player/actions',
    'menu:genre/context',
    'menu:search/result',
    'menu:sidebar',
    'contributes:menus',
    'when:favorite',
    'when:kind',
  ],
  context: ['ui.context.set', 'contributes:context', 'when:platform', 'when:clientCode', 'when:views', 'when:admin', 'when:playing', 'when:ctx.<key>'],
  notices: ['ui.notify', 'action:openUrl', 'action:copy', 'action:share', 'action:toast', 'action:notify'],
  asking: ['action:confirm', 'action:pick', 'action:input', 'action:upload'],
  overlays: ['ui.overlays.register', 'ui.overlays.show', 'ui.overlays.hide', 'readOverlay', 'menu:overlay/menu', 'contributes:overlays', 'when:overlay'],
  canvas: ['Canvas'],
  views: ['update', 'on', 'drawCanvas', 'ViewDraw', 'viewState', 'VIEW_CAPS', 'VIEW_MARKUP', 'VIEW_STYLE', 'VIEW_TOKENS', 'viewWeight', 'viewStyleRefused', 'ui.views.post', 'contributes:views'],
  live: ['ui.refresh', 'ui.post', ...hooks('onMessage'), 'action:refresh'],

  // The server
  commands: ['commands.register', 'commands.execute', 'contributes:commands', 'action:invoke'],
  'server-hooks': hooks('onPlay', 'onScrobble', 'onFavorite', 'onRating', 'onPlaylistChange', 'onLibraryChange', 'onScanComplete', 'onAcquired', 'onAcquireFailed', 'onUserChange', 'onJamChange'),
  lifecycle: hooks('onInstall', 'onUpdate', 'onEnable', 'onDisable', 'onUninstall'),
  jobs: ['jobs.register', 'jobs.start', 'contributes:jobs', 'permission:jobs'],
  routes: ['routes.register', 'contributes:routes', 'permission:routes'],
  network: [
    'net.fetch',
    'net.sha256',
    'net.hmacSha256',
    'fetchResponse',
    'fetchText',
    'fetchJson',
    'nullIfMissing',
    'findInAnswer',
    'HttpStatusError',
    'permission:network',
    'permission:network.local',
  ],
  helpers: ['parseUrl', 'urlParam', 'resolveUrl', 'queryString', 'htmlToText', 'unescapeHtml', 'base64Bytes', 'base64Text', 'utf8Text', 'gunzip', 'foldText', 'matchScore', 'bestMatch', 'KeptValue'],

  // Songstress's data
  library: [
    'library.getSong',
    'library.getAlbum',
    'library.getArtist',
    'library.getPlaylist',
    'library.getAlbumSongs',
    'library.getPlaylistSongs',
    'library.search',
    'library.listSongs',
    'library.listAlbums',
    'library.listArtists',
    'library.listGenres',
    'library.listPlaylists',
    'permission:library.read',
    'permission:listening.playlists',
  ],
  listening: ['listening.history', 'listening.top', 'listening.now', 'permission:listening.history'],
  lyrics: ['library.getLyrics', ...hooks('onLyricsLine')],
  'library-write': [
    'library.createPlaylist',
    'library.updatePlaylist',
    'library.addToPlaylist',
    'library.removeFromPlaylist',
    'library.movePlaylistSong',
    'library.deletePlaylist',
    'library.setFavorite',
    'library.setRating',
    'permission:library.write',
  ],
  acquire: ['library.acquire', 'permission:library.acquire'],
  files: ['storage.files.list', 'storage.files.read', 'storage.files.write', 'storage.files.delete', 'STORED_FILE_TYPES', 'storedFileType', 'imageFileName', 'uploadFolder', 'action:upload'],
  'player-read': [
    'player.getState',
    'usePlayer',
    ...hooks('onPlay', 'onPause', 'onTrackChange', 'onSeek', 'onVolumeChange', 'onProgress', 'onPlaybackState', 'onShuffleChange', 'onRepeatChange'),
    'permission:listening.read',
  ],
  'player-ask': [
    'player.play',
    'player.pause',
    'player.next',
    'player.previous',
    'player.seek',
    'player.setVolume',
    'player.setShuffle',
    'player.setRepeat',
    'player.playSongs',
    'permission:player.control',
  ],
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

  // Themes
  themes: ['THEME_APPEARANCES', 'THEME_FILE_SCHEMA', 'THEME_FILE_SCHEMA_ID', 'MAX_THEME_FILE_BYTES', 'parseThemeFile', 'normalizeLook', 'contributes:themes', 'hooks.onAppearanceChange'],
  colours: ['THEME_TOKENS', 'ThemeToken', 'TRANSLUCENT_TOKENS', 'MAX_COLOR_LENGTH', 'parseColor', 'normalizeColor'],

  // Settings and sign-in
  settings: [
    'settings.get',
    'settings.onChange',
    'useSetting',
    'contributes:settings',
    'setting:string',
    'setting:number',
    'setting:boolean',
    'setting:select',
    'scope:server',
    'scope:user',
    'scope:device',
    'menu:settings/actions',
    'when:setting.<key>',
  ],
  'sign-in': ['signIn.register', 'contributes:signIn', 'when:signedIn'],
  secrets: ['secrets.get', 'secrets.set', 'secrets.delete', 'permission:secrets', 'setting:secret'],

  // Testing and shipping
  'mock-host': [
    'createMockHost',
    ...['run', 'calls', 'requests', 'emit', 'registered', 'provider', 'remove'].map((member) => `testing:MockHost.${member}`),
  ],
  mount: [
    'mount',
    ...['mount', 'render', 'press', 'setStored', 'reconnect'].map((member) => `testing:MockHost.${member}`),
    ...['tree', 'renders', 'error', 'press', 'change', 'submit', 'draw', 'pointer', 'rerender', 'unmount'].map((member) => `testing:Mounted.${member}`),
  ],
  'test-server': [
    'openView',
    ...['runJob', 'request', 'upload', 'files', 'surface', 'posts', 'navigated', 'started', 'library', 'player'].map((member) => `testing:MockHost.${member}`),
    ...['element', 'patches', 'canvases', 'click', 'type', 'send', 'draw', 'close'].map((member) => `testing:OpenedView.${member}`),
  ],
  check: ['MANIFEST_PROFILES', 'readScreen', 'readPanel', 'readStatus', 'readAction', 'cli:check', 'cli:--profile'],
  versions: ['parseVersion', 'parseRange', 'satisfiesRange', 'compareVersions', 'API_VERSION', 'manifest:engines'],
  'dev-pack': ['cli:build', 'cli:pack', 'cli:dev', 'cli:--out', 'cli:--server', 'cli:--email', 'cli:SONGSTRESS_SERVER', 'cli:SONGSTRESS_EMAIL', 'cli:SONGSTRESS_PASSWORD', 'cli:SONGSTRESS_TOKEN'],
  publish: [
    'parseProse',
    'proseSpans',
    'proseToMarkdown',
    'CATEGORIES',
    'KEYWORD_CODES',
    'LISTING_FIELDS',
    'LISTING_LICENSES',
    'LISTING_MIN_SCREENSHOTS',
    'PLATFORMS',
    ...['license', 'repository', 'sponsor', 'homepage', 'demo', 'support', 'about', 'useCases', 'howItWorks', 'categories', 'keywords', 'icon', 'banner', 'screenshots', 'platforms'].map(
      (field) => `manifest:${field}`,
    ),
  ],
  agents: [],
}
