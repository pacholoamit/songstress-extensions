// "Test the connection": each thing that can be wrong, in the order it would
// be met, said so the admin knows what to do about it. Only an admin may run
// it (`admin` in the manifest). What it says still holds neither Jellyfin's
// address nor the name its server gives itself (often its machine's own), so
// a picture of it can be shown to anyone.

import { HttpStatusError, ProviderFailure, type CommandOutcome } from 'songstress/server'
import { isThisMachine, readAccount } from './account'
import { ask, heldToHttps, lookAgain, reach } from './session'

interface PublicInfo {
  Version?: string
  ProductName?: string
  StartupWizardCompleted?: boolean
}

interface Count {
  TotalRecordCount?: number
  Items?: { CollectionType?: string }[]
}

/** What is wrong, as the title and the words of a notice. */
class Problem extends Error {
  constructor(
    readonly title: string,
    message: string,
  ) {
    super(message)
  }
}

/** Why there was no answer to go on, and what to look at: nothing there, or a Jellyfin (or its proxy) not ready yet. */
function silent(base: string, failure: ProviderFailure): Problem {
  const status = /answered \d{3}$/.exec(failure.message)?.[0]
  if (status) return new Problem('Jellyfin is not ready', `It ${status}. If it has just started, give it a minute. If it is behind a proxy, check that the proxy reaches it.`)
  const port = base.startsWith('https:') ? '' : ', with its port (8096 unless you changed it)'
  const hint = isThisMachine(base)
    ? 'It means the machine Songstress itself runs on, or its container. Write the address other devices on your network use.'
    : `Check that Jellyfin is running and that the address is right${port}.`
  return new Problem('Jellyfin did not answer', `Nothing answered at the address you set. ${hint}`)
}

/** What Jellyfin says of itself to anyone; a `Problem` when nothing answers, or something else does. */
async function whoAnswers(base: string): Promise<PublicInfo> {
  const answer = await reach(`${base}/System/Info/Public`).catch((error: unknown) => {
    throw error instanceof ProviderFailure && error.code === 'unavailable' ? silent(base, error) : error
  })
  const info = parsed(answer.body)
  if (answer.status !== 200 || !/jellyfin/i.test(info?.ProductName ?? '')) {
    throw new Problem('That is not Jellyfin', 'Something answered at the address you set, but it is not a Jellyfin server. Check the port, and the path if Jellyfin is behind a proxy.')
  }
  return info!
}

function parsed(body: string): PublicInfo | null {
  try {
    return JSON.parse(body) as PublicInfo | null
  } catch {
    return null
  }
}

/** The account's songs, counted; a `Problem` when it sees none. */
async function countSongs(): Promise<number> {
  const songs = (await ask<Count>('/Items', { recursive: true, includeItemTypes: 'Audio', limit: 0 })).TotalRecordCount ?? 0
  if (songs > 0) return songs
  const views = (await ask<Count>('/UserViews')).Items ?? []
  if (views.some((view) => view.CollectionType === 'music')) {
    throw new Problem('No songs yet', 'You are signed in, and the music library is empty. If you have just added it, let Jellyfin finish its scan.')
  }
  throw new Problem('No music library', 'You are signed in, but this user sees no music library. Add one in Jellyfin, or give this user access to it.')
}

async function test(): Promise<string> {
  const account = await readAccount()
  await heldToHttps(account.base)
  const info = await whoAnswers(account.base)
  if (info.StartupWizardCompleted === false) throw new Problem('Jellyfin is not set up yet', 'Open Jellyfin in a browser and finish its setup first.')
  await lookAgain()
  const songs = await countSongs()
  return `${['Jellyfin', info.Version].filter(Boolean).join(' ')} has ${songs.toLocaleString('en')} ${songs === 1 ? 'song' : 'songs'} to share.`
}

const TITLES = {
  'not-configured': 'Finish the setup',
  'sign-in-required': 'Jellyfin refused the sign-in',
  unavailable: 'Jellyfin has a problem',
  'rate-limited': 'Jellyfin asks to slow down',
} as const

/** Anything that went wrong, as a notice says it. */
function problemOf(error: unknown): Problem {
  if (error instanceof Problem) return error
  if (error instanceof ProviderFailure) return new Problem(TITLES[error.code], `${error.message}.`)
  if (error instanceof HttpStatusError) return new Problem(TITLES.unavailable, `Jellyfin answered ${error.status}.`)
  throw error
}

export async function testConnection(): Promise<CommandOutcome> {
  try {
    return { action: { type: 'notify', title: 'Connected', message: await test(), tone: 'success' } }
  } catch (error) {
    const { title, message } = problemOf(error)
    return { action: { type: 'notify', title, message, tone: 'danger' } }
  }
}
