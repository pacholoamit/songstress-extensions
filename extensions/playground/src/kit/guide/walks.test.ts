import type { Action, ClientInfo, Destination, FormValues } from 'songstress'
import { songstress } from 'songstress/server'
import type { MockHost, MockHostOptions, Mounted } from 'songstress/testing'
import { afterEach, expect, it, vi } from 'vitest'
import { GUIDES } from '../../lessons/guides'
import { courseLesson } from '../course'
import { GUIDE_APPS, guideContext, serverHost } from '../testing'
import { nodesOf, showsDone } from '../tree'
import type { GuidePart, GuideStep, Step } from '../types'
import { walk, type WalkOptions } from '../walk'

// Each live part of the guide (src/lessons/guides.ts, generated, so a part
// added is walked here) walked as a person takes it, on a mock server: its
// steps on the guide's lesson page, each invoke run as the app runs an
// action, and its visits to the pages a press there opens, walked there
// before the lesson is shown again. It ends with the lesson Done, or, where
// the guide cannot meet every row the lesson needs, with every row it can;
// in an app of API 0.1.17 or later, and in an older one, which draws the
// guide again only when a command tells it.

const MEMBER = 'member'

/** What a live part's walk needs of the mock server beyond Playground's manifest, by lesson: the server's members,
 * for the Members lesson to read. */
const HOSTS: Readonly<Record<string, Omit<MockHostOptions, 'manifest' | 'side'>>> = {
  users: { library: { users: [{ id: 'u1', name: 'Ana' }, { id: 'u2', name: 'Reyna' }] } },
}

/** What the person does in Songstress itself, played on the mock server. */
const appOf = (host: MockHost): WalkOptions['app'] => ({
  'heart song': () => host.emit('onFavorite', { type: 'song', song: { id: 's1', title: 'So What', artist: 'Miles Davis' } }, { userId: MEMBER, favorite: true, at: '2026-12-01T20:00:00Z' }),
})

/** A terminal calling a route: its first segment names it, the second is the hello route's name. */
const routeOf =
  (host: MockHost): WalkOptions['route'] =>
  (method, path) => {
    const [route = '', name] = path.replace(/^\//, '').split('/')
    return host.request(route, { method, params: name === undefined ? {} : { name: decodeURIComponent(name) } })
  }

let host: MockHost | undefined

afterEach(() => host?.remove())

/** Where a press of the lesson's page goes: its navigate, or the one guide-do answered. */
async function opened(on: MockHost, page: Mounted, name: string): Promise<Extract<Action, { type: 'navigate' }>> {
  let action = await page.press(name)
  if (action?.type === 'invoke') action = (await on.run(action.command, action.input, { source: 'action' }))?.action
  if (action?.type !== 'navigate' || !('page' in action.to || 'catalog' in action.to)) throw new Error(`"${name}" opened no page: ${JSON.stringify(action)}`)
  return action
}

/** A form screen as the page draws it. */
interface FormScreen {
  readonly type: 'form'
  readonly sections: readonly { readonly fields: readonly { readonly name: string; readonly label: string; readonly value?: unknown }[] }[]
  readonly submit: { readonly title: string; readonly command: string; readonly input?: unknown }
}

/** A form's submit, as the app sends it: the command, with each field's value by its name, what the steps typed
 * and changed laid over the form's own. The mock submits no form screen (a mock gap: a press of its button finds
 * nothing), so the test sends it as the app does. */
async function submitted(on: MockHost, form: FormScreen, steps: readonly Step[], client: ClientInfo): Promise<void> {
  const fields = form.sections.flatMap((section) => section.fields)
  const values: Record<string, unknown> = Object.fromEntries(fields.flatMap((field) => (field.value === undefined ? [] : [[field.name, field.value]])))
  for (const step of steps) {
    const [label, value] = 'type' in step ? [step.type, step.text] : 'change' in step ? [step.change, step.to] : []
    const field = fields.find((candidate) => candidate.label === label)
    if (field) values[field.name] = value
  }
  await on.run(form.submit.command, form.submit.input, { source: 'form', values: values as FormValues, client })
}

/** Songstress's own page of what a source finds, as it opens for the member: it asks the source's lookup for the id. */
async function found(on: MockHost, to: Extract<Destination, { catalog: string }>): Promise<void> {
  const answer = await on.provider('lookup', to.source)[to.catalog]?.(to.id, { userId: MEMBER })
  if (!answer) throw new Error(`the source "${to.source}" finds no ${to.catalog} "${to.id}"`)
}

/** The page a press opens, walked there; then the lesson is shown again on the way back: a page left is opened anew,
 * and a sheet's lesson page is drawn again only as the commands run in it told it (ui.refresh). */
async function visit(on: MockHost, page: Mounted, step: Extract<GuideStep, { visit: string }>, client: ClientInfo): Promise<void> {
  const { to, present } = await opened(on, page, step.visit)
  if ('catalog' in to) {
    await found(on, to)
    return page.rerender()
  }
  if (!('page' in to)) return
  const there = await on.mount('page', to.page, { params: to.params ?? {}, client })
  if (step.more) {
    const cursor = nodesOf(there.tree).map((node) => node.nextCursor).find((next) => typeof next === 'string')
    await there.rerender({ cursor: cursor as string })
  }
  const form = (there.tree as { tree?: FormScreen }).tree
  const send = form?.type === 'form' ? step.steps.findIndex((taken) => 'press' in taken && taken.press === form.submit.title) : -1
  await walk(there, send < 0 ? step.steps : step.steps.slice(0, send), { host: on })
  if (form && send >= 0) await submitted(on, form, step.steps.slice(0, send), client)
  await there.unmount()
  if (present !== 'sheet') await page.rerender()
}

/** The walk in runs: the steps on the lesson's page between two visits are one walk, so a question a step asked is
 * the one the next answers. */
function legs(steps: readonly GuideStep[]): (Step[] | Extract<GuideStep, { visit: string }>)[] {
  const out: (Step[] | Extract<GuideStep, { visit: string }>)[] = []
  for (const step of steps) {
    const last = out.at(-1)
    if ('visit' in step) out.push(step)
    else if (Array.isArray(last)) last.push(step)
    else out.push([step])
  }
  return out
}

/** The rows the lesson needs that the guide can meet; all of them, when the part finishes it. */
function needed(id: string, part: GuidePart): { rows: number[]; finishes: boolean } {
  const lesson = courseLesson(id)
  const rows = lesson?.do.flatMap((row, at) => (row.optional ? [] : [at])) ?? []
  return { rows: rows.filter((row) => part.rows.includes(row)), finishes: rows.every((row) => part.rows.includes(row)) }
}

for (const [id, part] of Object.entries(GUIDES)) {
  it.each(GUIDE_APPS)(`${id}: walks in the guide as on its own page, in %s`, async (_app, client) => {
    vi.resetModules()
    const on = await serverHost(HOSTS[id])
    host = on
    const page = await on.mount('page', 'guide-lesson', guideContext(id, client))
    const options: WalkOptions = { host: on, app: appOf(on), route: routeOf(on) }
    for (const [at, leg] of legs(part.walk).entries()) {
      try {
        if (Array.isArray(leg)) await walk(page, leg, options)
        else await visit(on, page, leg, client)
      } catch (error) {
        throw new Error(`Guide leg ${at + 1}: ${(error as Error).message}`, { cause: error })
      }
    }
    const { rows, finishes } = needed(id, part)
    const kept = await songstress.storage.get<{ met?: Record<string, number[]> }>('progress', { userId: MEMBER })
    expect(kept?.met?.[id]).toEqual(expect.arrayContaining(rows))
    expect(showsDone(page.tree)).toBe(finishes)
    await page.unmount()
  })
}
