import { whereGranted } from '../../kit/guards'
// #region example
import { ProviderFailure, songstress, urlParam } from 'songstress/server'

const KEY = 'lesson/sign-in'

// Each member signs in for themselves (scope "user"), from Settings. It
// needs secrets: refused by the admin, the register throws at once, and
// whereGranted (Playground's) leaves it out, not the whole server entry.
whereGranted('secrets', () => songstress.signIn.register({
  // A service's page signs the member in, then sends them to redirectUrl
  // with state as it was. The practice service is Playground itself: it
  // sends them straight back, with a code.
  start({ redirectUrl, state }) {
    const join = redirectUrl.includes('?') ? '&' : '?'
    const back = `state=${encodeURIComponent(state)}&code=practice`
    return { url: `${redirectUrl}${join}${back}` }
  },
  // The address they came back on: its code is traded for a token, which
  // stays in secrets. The answer is the name beside "Signed in as".
  async finish({ url, userId = '' }) {
    if (urlParam(url, 'code') !== 'practice') {
      throw new ProviderFailure('sign-in-required')
    }
    const token = `practice-${Date.now()}`
    await songstress.secrets.set('practice-token', token, { userId })
    await songstress.storage.set(KEY, { signedIn: true }, { userId })
    return { account: 'Practice account' }
  },
  async signOut({ userId = '' }) {
    await songstress.secrets.delete('practice-token', { userId })
    await songstress.storage.set(KEY, { signedIn: false }, { userId })
  },
}))
// #endregion

// The button under the settings while the member is signed in.
songstress.commands.register('sign-in-check', async (_input, { userId }) => {
  const token = await songstress.secrets.get('practice-token', { userId })
  const message = token ? 'Signed in to the practice service' : 'Not signed in'
  return { action: { type: 'toast', message } }
})
