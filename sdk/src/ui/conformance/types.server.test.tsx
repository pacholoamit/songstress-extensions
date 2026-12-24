/** @jsxImportSource songstress/ui/server */
import { describe, expect, it } from 'vitest'
import { Button, Canvas, confirmed, Stack, Switch, type UiElement } from '../../ui'

// Conformance case 71 (design section 9): under the server's JSX a
// function handler does not compile, an action does, and an author's own
// component keeps its function props, and a canvas's draw does not compile
// either; `confirmed` around an action is an action, and around a function
// does not compile. Checked when this file compiles.

function typesRefuse(): UiElement[] {
  return [
    // @ts-expect-error a function handler runs only in client code
    <Button title="Add" onPress={() => undefined} />,
    // @ts-expect-error nor does a control's
    <Switch label="On" value={false} onChange={(value: boolean) => void value} />,
    // @ts-expect-error nor a canvas's draw: a canvas is client code's
    <Canvas height={40} description="Pixels" draw={() => undefined} />,
    // @ts-expect-error nor a question around a function
    <Button title="Forget" onPress={confirmed({ title: 'Sure?' }, () => undefined)} />,
  ]
}

/** An author's own component, which keeps its function props on the server. */
function Rows(props: { each: (at: number) => string; done: () => void }) {
  void props.done
  return <Stack gap="small">{props.each(0)}</Stack>
}

function typesTake(): UiElement[] {
  return [
    <Button title="Say" onPress={{ type: 'invoke', command: 'say' }} />,
    <Switch label="On" value={false} onChange={{ type: 'invoke', command: 'toggle' }} />,
    <Button title="Forget" onPress={confirmed({ title: 'Forget every play?', destructive: true }, { type: 'invoke', command: 'forget' })} />,
    <Switch label="Scrobble" value onChange={confirmed({ title: 'Stop scrobbling?' }, { type: 'invoke', command: 'scrobble' })} />,
    <Rows each={(at) => `row ${at}`} done={() => undefined} />,
  ]
}

describe('the types of server code', () => {
  it('refuse a function handler, take an action, and leave an author’s component its function props', () => {
    expect(typesRefuse).toBeTypeOf('function')
    expect(typesTake).toBeTypeOf('function')
  })
})
