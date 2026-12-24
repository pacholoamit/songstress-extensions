// #region example
import { ProviderFailure, type ProviderFailureCode } from 'songstress/client'
import { Stack, Text } from 'songstress/ui'

// What each failure a provider throws tells Songstress. Anything else
// thrown counts as the source broken for now. One source that fails never
// fails the others.
export const TELLS: Record<ProviderFailureCode, string> = {
  'rate-limited': 'It asks to slow down: Songstress waits retryAfterS',
  'sign-in-required': 'It wants a sign-in its settings lack, or refuse',
  'not-configured': 'A setting the provider needs is empty',
  unavailable: 'The source is down, or refuses this for now',
}

export function Failure({ code }: { code: ProviderFailureCode }) {
  // Thrown from a provider's method. Read it by its code: in the
  // server's sandbox, never by its class.
  const failure = new ProviderFailure(code, {
    message: 'For the server’s log: never a token or a signed address',
    retryAfterS: code === 'rate-limited' ? 60 : undefined,
  })
  return (
    <Stack gap="xsmall">
      <Text style="code">{[`code: ${failure.code}`,
        `retryAfterS: ${failure.retryAfterS ?? 'not given'}`,
        `message: ${failure.message}`].join('\n')}</Text>
      <Text tone="muted">{TELLS[failure.code]}</Text>
    </Stack>
  )
}
// #endregion
