# The Songstress plugin

One skill, `songstress-extensions`, that teaches a coding agent to build, test, package and publish extensions and
themes for [Songstress](https://songstress.app), the self-hosted music server, with the `songstress` SDK: the
workflow from `npm create songstress-extension` to a release, the rules `songstress check` holds an extension to,
and what to build for each idea. For the format itself it sends the agent to the SDK's own SPEC.md and to
<https://songstress.app/llms.txt>, so it never goes stale against the SDK it is used with.

Its version is the SDK's. How to install it: <https://songstress.app/docs/develop/ai-agents/>.

- In a new extension, `npm create songstress-extension@latest` puts it in `.claude/skills/` already.
- In an extension that has `songstress` installed: `cp -R node_modules/songstress/skill/skills/songstress-extensions .claude/skills/`.
- As a Claude Code plugin: this folder is a marketplace of one (`.claude-plugin/marketplace.json`).

A change to the skill reaches each of these at a different release. `npm create songstress-extension` gives the copy
the starter's build made, so a new version of `create-songstress-extension` carries it (move its version and say so
in its changelog). The `songstress` package carries the skill as it was when that version was published, and the
plugin is updated when its version moves, which is the SDK's: both wait for the SDK's next version. A project made
earlier keeps its own copy in `.claude/skills/` until it is copied again.
