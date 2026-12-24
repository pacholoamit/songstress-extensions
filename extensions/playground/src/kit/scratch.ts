// What the member made in the lessons, and forgetting it: each lesson keeps
// what it makes under "lesson/<id>" (and the Storage lesson under
// "sandbox/"), so one prefix finds it all. Both sides forget the same keys:
// the app's pages through the client's store (kit/reset.ts), the guide's
// through the server's, for the member who asked (kit/guide/kept.ts).

/** Where a lesson keeps what the member made in it. */
export const scratchKey = (id: string) => `lesson/${id}`

/** The member's part of the store, as either side reaches it. */
export interface MemberStore {
  keys(prefix: string): Promise<string[]>
  delete(key: string): Promise<void>
}

/** Forgets what one lesson made: its key and the keys under it. */
export async function forgetLesson(store: MemberStore, id: string): Promise<void> {
  await forget(store, [scratchKey(id), ...(await store.keys(`${scratchKey(id)}/`))])
}

/** Forgets what every lesson made. */
export async function forgetEvery(store: MemberStore): Promise<void> {
  await forget(store, [...(await store.keys('lesson/')), ...(await store.keys('sandbox/'))])
}

async function forget(store: MemberStore, keys: readonly string[]): Promise<void> {
  for (const key of keys) await store.delete(key)
}
