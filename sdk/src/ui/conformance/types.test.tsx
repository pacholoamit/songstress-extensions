import { describe, expect, it } from 'vitest'
import type { ListScreen, StatusContent } from '../../api/ui'
import { Button, Stack, Switch, Text, type UiElement } from '../../ui'

// Conformance cases 68 to 70 and 72 (design section 9): what the types of
// client code refuse, checked when this file compiles (the package's
// typecheck), as api.test.ts's typesRefuse is. Case 71 is
// types.server.test.tsx, under the server's JSX; case 73 is the package's
// build (scripts/build.ts, namesNoPreact).

function typesRefuse(): UiElement[] {
  return [
    // @ts-expect-error 68. there are no lower-case tags
    <div />,
    // @ts-expect-error 69. a gap is one of the steps, never a length
    <Stack gap="12px" />,
    // @ts-expect-error 70. a switch tells its handler a boolean
    <Switch label="On" value={false} onChange={(value: string) => void value} />,
  ]
}

/** 72. A component may answer a hand-written node, a status item's content or a screen. */
function Plain() {
  return { type: 'badge', text: 'by hand' } as const
}
function Status(): StatusContent {
  return { text: '12 min', icon: 'timer' }
}
function Screen(): ListScreen {
  return { type: 'list', sections: [] }
}

function typesTake(): UiElement[] {
  return [
    <Plain />,
    <Status />,
    <Screen />,
    <Stack gap="small"><Text style="title">ok</Text><Button title="Go" onPress={() => ({ type: 'refresh' })} /></Stack>,
  ]
}

describe('the types of client code', () => {
  it('refuse a lower-case tag, a token outside its list, and a handler of the wrong payload; take a component that answers a node', () => {
    expect(typesRefuse).toBeTypeOf('function')
    expect(typesTake).toBeTypeOf('function')
  })
})
