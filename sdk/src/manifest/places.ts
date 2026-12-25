// Where a manifest places a command (SPEC.md, section 5, `menus` and
// `sidebar`), for whoever reads one by the place a person finds it in.

interface Placed {
  readonly command?: unknown
}

/** Whether the settings page is the one place a person finds the command: it is a button of
 * `menus["settings/actions"]`, in no other menu, and no entry of the sidebar's runs it. */
export function onSettingsPageAlone(contributes: object | undefined, command: string): boolean {
  const { menus = {}, sidebar = [] } = (contributes ?? {}) as { menus?: Readonly<Record<string, readonly Placed[]>>; sidebar?: readonly Placed[] }
  const holds = (items: readonly Placed[]) => items.some((item) => item.command === command)
  const places = Object.keys(menus).filter((place) => holds(menus[place] ?? []))
  return places.length === 1 && places[0] === 'settings/actions' && !holds(sidebar)
}
