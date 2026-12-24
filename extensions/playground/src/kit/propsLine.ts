// "As set now: <Button emphasis="quiet" busy />": the element a lesson's knobs
// describe, made from the props themselves, so it is never typed by hand and
// never disagrees with what the example draws.

/** A prop's value as the knobs set it. Left out when undefined: the prop is not set. */
export type PropValue = string | number | boolean | undefined

/** The JSX of one element with these props, in the order given: a string in
 * quotes, a number in braces, true as the bare name, false in braces (a prop
 * whose default is true, `loop={false}`, is set by saying so). */
export function propsLine(component: string, props: Readonly<Record<string, PropValue>>): string {
  const parts = Object.entries(props).flatMap(([name, value]) => {
    if (value === undefined) return []
    if (value === true) return [name]
    if (typeof value === 'number' || value === false) return [`${name}={${value}}`]
    return [`${name}=${JSON.stringify(value)}`]
  })
  return parts.length > 0 ? `<${component} ${parts.join(' ')} />` : `<${component} />`
}
