// #region example
import { Badge, HStack, Skeleton, Stack, Text, useStored } from 'songstress/ui'

// What the sign-in's handler keeps as you sign in and out (the Server tab).
export interface Kept {
  signedIn: boolean
}

export function Example() {
  const [kept, , loading] = useStored<Kept | null>('lesson/sign-in', null)
  if (loading) return <Skeleton shape="row" />
  const signedIn = kept?.signedIn === true
  return (
    <Stack gap="small">
      <HStack gap="small" align="center" wrap>
        <Text style="heading">Playground practice service</Text>
        <Badge text={signedIn ? 'Signed in' : 'Signed out'}
          tone={signedIn ? 'success' : 'muted'} />
      </HStack>
      <Text tone="muted">
        Sign in and out in Settings ▸ Extensions ▸ Playground. The service
        sends you back to your server's public address, which an admin sets.
      </Text>
    </Stack>
  )
}
// #endregion
