import type { LessonMeta } from '../../kit/types'

// The skill and llms.txt are not in the SDK's record of itself: this lesson
// covers nothing the coverage test names. It teaches the
// `songstress-extensions` Agent Skill (where it comes from in a new project
// and in one you have), what it teaches an agent, llms.txt, and asking for an
// extension in plain words.
export const lesson: LessonMeta = {
  id: 'agents',
  track: 'shipping',
  title: 'Coding agents',
  covers: [],
  runs: { web: true, desktop: true, phone: true, store: false },
  explain: [
    '`songstress-extensions` is an Agent Skill that teaches a coding agent to build extensions: the workflow from the starter to a release, the rules `songstress check` holds, and what to build for each idea. Its version is the SDK’s.',
    'For the format itself it sends the agent to the installed SDK’s `SPEC.md` and to these docs as Markdown, indexed at songstress.app/llms.txt. Read what it made, and what it asks for, before you install it.',
  ],
  do: [{ text: 'Copy the line for your project.' }, { text: 'Write your idea, and copy the prompt.' }],
  code: [{ tab: 'Component', file: 'example.tsx' }],
  docs: [{ title: 'Build with an AI agent', path: '/docs/develop/ai-agents' }],
  test: [
    { choose: 'Your project', option: 'One you have' },
    { press: 'Copy the line' },
    { type: 'Your idea', text: 'shows the moon’s phase beside the song playing' },
    { press: 'Copy the prompt' },
    { expect: 'done' },
  ],
}
