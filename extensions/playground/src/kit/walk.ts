// A lesson's steps (lesson.ts `test`), walked on the mock host as a person
// takes them in the app: the unit test of every lesson is `walk(page,
// lesson.test)`. The Playwright spec and the phones' flows walk the same steps
// in the apps, so the three never drift.

import type { Action, CommandContext, CommandOutcome, Notice } from 'songstress/client'
import type { MockHost, MockRouteAnswer, MockUpload, Mounted } from 'songstress/testing'
import { liveWordsOf, named, showsDone } from './tree'
import type { AppStep, Step } from './types'

export interface WalkOptions {
  /** The mock host: an `invoke` a press answers is run on it (as the app runs
   * a server page's), and `answer`, `pick`, `upload`, `open menu` and `api`
   * steps need it. */
  readonly host?: MockHost
  /** What the person does in Songstress itself, as the test plays it on the
   * mock host (an `emit` of the hook it fires). */
  readonly app?: Partial<Record<AppStep, () => Promise<void>>>
  /** The files an `upload` step picks, by the name the step gives. */
  readonly files?: Readonly<Record<string, MockUpload>>
  /** Opens what a sidebar entry opens, by its title: the page now shown. */
  readonly sidebar?: (title: string) => Promise<Mounted>
  /** How long a `wait` or an `expect` keeps looking, at most, in milliseconds; a `wait` gives its own. */
  readonly patience?: number
  /** Calls a route as a program outside the app does (a terminal): the test's stand-in for the server's route,
   * given the step's method and path. Left out, an `api` step calls the route on the mock host. */
  readonly route?: (method: 'GET' | 'POST', path: string) => Promise<MockRouteAnswer>
}

/** Walks the steps in order; answers the page shown at the end. Throws, naming the step, at the first that fails. */
export async function walk(start: Mounted, steps: readonly Step[], options: WalkOptions = {}): Promise<Mounted> {
  const state: Walking = { page: start, last: undefined, by: 'page', notice: undefined, options }
  for (const [index, step] of steps.entries()) {
    try {
      await take(state, step)
    } catch (error) {
      throw new Error(`Step ${index + 1}, ${JSON.stringify(step)}: ${(error as Error).message}`, { cause: error })
    }
  }
  return state.page
}

interface Walking {
  page: Mounted
  /** What the last press, change, submit or answer asked of the app: its next action. */
  last: Action | undefined
  /** Who handed `last` back: the page, a command's answer (a question after a question), or a notice's button. */
  by: 'page' | 'answer' | 'notice'
  /** The notice shown and not yet closed: a press of one of its buttons carries out the button's action. */
  notice: Notice | undefined
  readonly options: WalkOptions
}

async function take(state: Walking, step: Step): Promise<void> {
  const { page } = state
  if ('press' in step) return press(state, step.press)
  if ('change' in step) return settle(state, await page.change(step.change, step.to))
  if ('type' in step) return settle(state, await page.change(step.type, step.text))
  if ('submit' in step) return settle(state, await page.submit(step.submit))
  if ('choose' in step) return settle(state, await choose(page, step.choose, step.option))
  if ('confirm' in step) return confirm(state)
  if ('answer' in step) return asked(state, 'input', step.answer)
  if ('pick' in step) return asked(state, 'pick', step.pick)
  if ('upload' in step) return upload(state, step.upload)
  if ('open' in step) return open(state, step)
  if ('app' in step) return needed(state.options.app?.[step.app], `the test's app answers have no "${step.app}"`)()
  if ('wait' in step) return until(state, () => liveWordsOf(state.page.tree).some((word) => word.includes(step.wait)), step.seconds * 1000, `"${step.wait}" never showed`)
  if ('expect' in step) {
    if (step.expect === 'done') return until(state, () => showsDone(state.page.tree), undefined, 'the page shows no Done')
    return until(state, () => liveWordsOf(state.page.tree).some((word) => word.includes(step.text)), undefined, `the page never showed "${step.text}"`)
  }
  return api(state, step)
}

/** A press: of a button of the notice shown, which closes it, else of the page's control by that name. Either is a
 * person's press of something of the extension's, as the app counts one (`host.press()`): what replaces or reorders
 * what plays may follow it. */
async function press(state: Walking, name: string): Promise<void> {
  state.options.host?.press()
  const button = state.notice?.buttons?.find((candidate) => candidate.title === name)
  if (!button) return settle(state, await state.page.press(name))
  state.notice = undefined
  return settle(state, button.action, 'notice')
}

/** What the app does next with what a step answered: a notice is shown, an `invoke` is run, as on a server page. */
async function settle(state: Walking, action: Action | undefined, by: Walking['by'] = 'page'): Promise<void> {
  state.last = action
  state.by = by
  if (action?.type === 'notify') state.notice = action
  const { host } = state.options
  if (action?.type === 'invoke' && host) await ran(state, () => host.run(action.command, action.input, { source: 'action' }))
}

/** Runs the command the last action named, and draws the page as the app does. A server page that handed the
 * action back itself, the mock draws again once the command ends (a `refresh` it drew as it was pressed). The app
 * draws it again too after a command a question of a command's named, once the questions end, which the mock does
 * not: the walk does (the mock drew it after the first command of the questions already). A notice's button draws
 * no page: its command tells the page with ui.refresh. */
async function ran(state: Walking, run: () => Promise<CommandOutcome | undefined>): Promise<CommandOutcome | undefined> {
  const { by } = state
  const outcome = await run()
  if (by === 'answer' && !ASKS_ON.has(outcome?.action?.type ?? 'toast')) await state.page.rerender()
  return outcome
}

/** What a command's answer may lead on to: another question, a command, or another page; the page is drawn once
 * what it leads to ends, or not at all when another page opens. */
const ASKS_ON: ReadonlySet<Action['type']> = new Set(['confirm', 'input', 'pick', 'upload', 'invoke', 'navigate'])

/** Chooses an option by its title: of a select or a segmented control by its label, else a menu's option. */
async function choose(page: Mounted, control: string, option: string): Promise<Action | undefined> {
  const node = named(page.tree, control)
  const options = node?.options as { value: string; title: string }[] | undefined
  if (!options) return page.press(option)
  const chosen = options.find((candidate) => candidate.title === option || candidate.value === option)
  if (!chosen) throw new Error(`"${control}" has no option "${option}": ${options.map((candidate) => candidate.title).join(', ')}`)
  return page.change(control, chosen.value)
}

/** Says yes to the question a press asked of a server page (a client page's is answered yes as it is pressed). */
async function confirm(state: Walking): Promise<void> {
  if (state.last?.type === 'confirm') await settle(state, state.last.action, state.by)
}

/** Answers an `input` with text, or a `pick` with the item of that title. What the command answers is the app's
 * next action: a question it asks next is the one the following step answers. */
async function asked(state: Walking, kind: 'input' | 'pick', answer: string): Promise<void> {
  const action = state.last
  const host = needed(state.options.host, 'an answer needs the mock host')
  if (action?.type !== kind) throw new Error(`the last step asked no ${kind}`)
  const given = action.type === 'pick' ? needed(action.items.find((item) => item.title === answer), `the pick has no "${answer}"`).id : answer
  const outcome = await ran(state, () => host.run(action.command, action.input, { source: kind, answer: given }))
  await settle(state, outcome?.action, 'answer')
}

/** Picks a file for an `upload` the last step asked for. */
async function upload(state: Walking, name: string): Promise<void> {
  const action = state.last
  const host = needed(state.options.host, 'an upload needs the mock host')
  if (action?.type !== 'upload') throw new Error('the last step asked for no file')
  const file = needed(state.options.files?.[name], `the test gives no file "${name}"`)
  await ran(state, () => host.upload(action.command, [file], { folder: action.folder, input: action.input }))
}

async function open(state: Walking, step: Extract<Step, { open: string }>): Promise<void> {
  if (step.open === 'sidebar') {
    state.page = await needed(state.options.sidebar, 'opening a sidebar entry needs the test\'s sidebar answer')(step.title)
    return
  }
  const location = step.kind as NonNullable<CommandContext['location']>
  await needed(state.options.host, 'a menu needs the mock host').run(step.command, undefined, { source: 'menu', location })
}

/** Calls a route as the member, and finds what the step says in what it answers. */
async function api(state: Walking, step: Extract<Step, { api: string }>): Promise<void> {
  const route = step.path.replace(/^\//, '').split('/')[0] ?? ''
  const { options } = state
  const answer = options.route ? await options.route(step.api, step.path) : await needed(options.host, 'a route needs the mock host').request(route, { method: step.api })
  if (answer.status !== 200 || !JSON.stringify(answer.body).includes(step.has)) {
    throw new Error(`${step.api} ${step.path} answered ${answer.status} without "${step.has}"`)
  }
}

/** Looks again until `seen` holds, as an app shows a change that comes later. */
async function until(state: Walking, seen: () => boolean, patience = state.options.patience ?? 2000, failed: string): Promise<void> {
  const by = Date.now() + patience
  while (!seen()) {
    if (Date.now() > by) throw new Error(`${failed}. It shows: ${liveWordsOf(state.page.tree).join(' | ')}`)
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

function needed<Value>(value: Value | undefined, missing: string): Value {
  if (value === undefined) throw new Error(missing)
  return value
}
