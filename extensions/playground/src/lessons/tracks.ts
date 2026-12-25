// The twelve tracks and their lessons in order: the course's contents. A
// lesson named here with no folder yet is not written: Home leaves it out, and
// the coverage test holds what it will teach under its id in src/pending.ts.

import type { Track } from '../kit/types'

export const TRACKS: readonly Track[] = [
  {
    id: 'start',
    title: 'Start here',
    icon: 'play',
    lessons: ['welcome', 'create', 'manifest', 'entries', 'permissions', 'sandbox', 'errors', 'debugging'],
  },
  {
    id: 'components',
    title: 'Components',
    icon: 'list',
    lessons: ['jsx', 'stacks', 'boxes', 'tabs', 'text', 'glyphs', 'images', 'sprites', 'feedback'],
  },
  {
    id: 'controls',
    title: 'Controls and forms',
    icon: 'settings',
    lessons: ['buttons', 'toggles', 'slider', 'choices', 'text-input', 'dates', 'handlers', 'forms'],
  },
  {
    id: 'collections',
    title: 'Collections',
    icon: 'folder',
    lessons: ['lists', 'tables', 'trees', 'shelves', 'library-items'],
  },
  {
    id: 'state',
    title: 'State',
    icon: 'refresh',
    lessons: ['use-state', 'effects', 'async', 'stores', 'stored', 'storage', 'offline', 'server-once'],
  },
  {
    id: 'surfaces',
    title: 'Surfaces',
    icon: 'image',
    lessons: ['pages', 'screens', 'panels', 'status', 'sidebar', 'menus', 'context', 'notices', 'asking', 'overlays', 'canvas', 'views', 'live'],
  },
  {
    id: 'server',
    title: 'The server',
    icon: 'server',
    lessons: ['commands', 'admins', 'server-hooks', 'lifecycle', 'crashes', 'jobs', 'routes', 'network', 'helpers'],
  },
  {
    id: 'data',
    title: "Songstress's data",
    icon: 'music',
    lessons: ['library', 'listening', 'lyrics', 'library-write', 'acquire', 'files', 'player-read', 'player-ask', 'queue', 'app-events', 'users'],
  },
  {
    id: 'providers',
    title: 'Providers',
    icon: 'globe',
    lessons: ['providers', 'provider-search', 'provider-shelf', 'provider-lyrics', 'provider-metadata', 'provider-scrobble', 'provider-play'],
  },
  {
    id: 'themes',
    title: 'Themes',
    icon: 'sparkles',
    lessons: ['themes', 'colours'],
  },
  {
    id: 'settings',
    title: 'Settings and sign-in',
    icon: 'key',
    lessons: ['settings', 'required', 'sign-in', 'secrets'],
  },
  {
    id: 'shipping',
    title: 'Testing and shipping',
    icon: 'check',
    lessons: ['mock-host', 'mount', 'test-server', 'check', 'versions', 'dev-pack', 'publish', 'agents'],
  },
]
