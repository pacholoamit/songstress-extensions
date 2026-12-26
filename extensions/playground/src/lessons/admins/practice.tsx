// The live part: the two commands run from code. The members' meets the first
// row once it ran. The admins' meets the second either way it is meant to go:
// it ran, for an admin, or Songstress refused it, for anyone else. A server out
// of reach is neither.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Hear } from './example'

export function Practice({ meet }: PracticeProps) {
  const hear: Hear = (command, came) => {
    if (command === 'admins-any') return came === 'ran' ? meet(0) : undefined
    return came === 'ran' || came === 'permission-denied' ? meet(1) : undefined
  }
  return (
    <TryIt>
      <Example hear={hear} />
    </TryIt>
  )
}
