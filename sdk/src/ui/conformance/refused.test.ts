import { describe, it } from 'vitest'
import { holdRefusedCase, REFUSED_CASES } from '../../test/refused'
import { viaSdk } from '../../test/viaSdk'

// Conformance case 109 (SPEC.md, section 8): a register whose permission is
// not granted, made through the SDK's own objects on the mock host, held to
// the table the server and the apps are held to
// (testdata/data/refused-registers.json).

describe('a register refused for a permission', () => {
  it.each(REFUSED_CASES)('109. $side: $name', async (c) => {
    await holdRefusedCase(c, () => viaSdk(c.side))
  })
})
