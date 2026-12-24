// The live part: a token kept sealed on the server, the Practice secret setting,
// and what the server says of them: their lengths. A token kept meets the
// first row; the setting set, the second; the token forgotten after it was
// kept, the third.

import { TryIt } from '../../kit/TryIt'
import type { PracticeProps } from '../../kit/types'
import { Example, type Lengths } from './example'

export function Practice({ meet, met }: PracticeProps) {
  const onAnswer = (lengths: Lengths) => {
    const answers = [
      lengths.token > 0 ? meet(0) : undefined,
      lengths.setting > 0 ? meet(1) : undefined,
      lengths.token === 0 && met.includes(0) ? meet(2) : undefined,
    ]
    return answers.find((answer) => answer !== undefined)
  }
  return (
    <TryIt>
      <Example onAnswer={onAnswer} />
    </TryIt>
  )
}
