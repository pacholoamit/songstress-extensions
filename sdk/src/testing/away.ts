import { SongstressError } from '../api/common'

// What the mock app answers while it cannot reach the server (API 0.1.18), beside the stored state its device keeps
// (offline.ts). What the apps answer on the device (sandbox/device.ts's answerCall: the surfaces, the player, host
// info, a client command, a setting kept on this device, ui's own calls) answers as ever; every other call of client
// code goes to the server, and fails as the apps fail a call the server did not answer (sandbox/clientApi.ts's
// failureOf): `failed`, "the server did not answer".

/** The calls client code makes of the server, by their group or by name. */
const GROUPS: readonly string[] = ['library.', 'listening.', 'storage.files.']
const CALLS: ReadonlySet<string> = new Set(['net.fetch', 'host.permissions'])

/** What tells a call the device answers from one the server does. */
export interface Answered {
  /** Whether client code registered the command (the apps run it in the code's own session). */
  clientCommand(id: string): boolean
  /** Whether the manifest keeps the setting on each device (`scope: "device"`). */
  deviceSetting(key: string): boolean
}

/** Whether a call of client code goes to the server, as the apps send it. */
export function goesToServer(member: string, args: readonly unknown[], answered: Answered): boolean {
  if (CALLS.has(member) || GROUPS.some((group) => member.startsWith(group))) return true
  if (member === 'commands.execute') return !answered.clientCommand(String(args[0]))
  if (member === 'settings.get') return !answered.deviceSetting(String(args[0]))
  return false
}

/** A call the server did not answer, as the apps fail it. */
export const unanswered = (): SongstressError => new SongstressError('failed', 'the server did not answer')

/** Whether the manifest's `contributes.settings` keeps `key` on each device. */
export function keptOnDevice(contributes: object | undefined, key: string): boolean {
  const declared = (contributes as { settings?: unknown } | undefined)?.settings
  return Array.isArray(declared) && declared.some((setting) => (setting as { key?: unknown; scope?: unknown } | null)?.key === key && (setting as { scope?: unknown }).scope === 'device')
}
