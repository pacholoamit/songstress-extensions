# Releasing to npm

CI publishes both packages, `songstress` (this folder) and `create-songstress-extension`
(`packages/create-songstress-extension`), from `.github/workflows/npm-publish.yml`, with an npm token that only
the publish itself ever holds.

## A release

1. Move `version` in the package's `package.json` (for this one, also `src/version.ts` and the rest
   CONTRIBUTING.md names when the API moves) and say what changed in its `CHANGELOG.md`.
2. Merge to `main`. A push to `main` that changes either `package.json` runs the workflow's two jobs:
   - **pack** installs, runs the packages' own checks (typecheck and tests), packs both as npm gets them
     (`node scripts/npm-publish.mjs --pack <dir>`), starts every template of the starter from the two tarballs
     alone in an empty folder and checks, tests and packs it (`packages/create-songstress-extension/scripts/proof.ts`),
     has npm check each publish without sending anything, and keeps the tarballs as the run's artifact. It
     holds no secret.
   - **publish** takes those tarballs and nothing else (no install, no build) and runs
     `node scripts/npm-publish.mjs --from <dir>`: each package only when npm does not have its version yet, the
     SDK first, and the starter only once npm answers for that SDK.

The Agent Skill (`skill/`) goes out in both: the starter's build copies it beside the command, so a change to the
skill alone is released by moving the starter's version, with the SDK's own staying where the API is (the skill's
README says where each copy comes from).

A rerun publishes nothing that is out already. Run it by hand from Actions (npm publish ▸ Run workflow): it
is a dry run unless `dry_run` is unticked, and always one when run on any branch but `main`; a dry run stops
after pack. On a machine, `node scripts/npm-publish.mjs --pack <dir>` then `--from <dir> --dry-run` does
the same with no token.

## The token

- **Where:** the secret `NPM_TOKEN` of the GitHub environment `npm`, whose deployment branches are `main`
  alone. Only the publish job names that environment, so no other job, branch or pull request can read it.
- **How it is used:** the script reads it once, takes it out of the environment of every program it starts,
  and writes it to an npm config file made for one `npm publish <tarball> --ignore-scripts` call and removed
  after it. No package's code runs in that job, and no other program it starts sees the token.
- **What it may do:** an npm granular access token with read and write access to the two packages,
  `songstress` and `create-songstress-extension`, and nothing else: no other package, no organisation, no
  account settings. It must be allowed to publish without a second factor, since CI has none; npm calls the
  option bypassing two-factor authentication.
- **When it is rotated:** the secret was set on 2026-11-27. npm gives a token that can publish a short life, so
  make the next one before this one runs out: npmjs.com ▸ Access Tokens ▸ Generate New Token ▸ Granular Access
  Token, scoped as above, then set the secret again, `gh secret set NPM_TOKEN --env npm`, reading the token from a
  file only you can read or from the terminal, never from a command line or a log. Revoke the old token once a
  publish has gone through with the new one.

The trusted publisher once set on each package on npmjs.com (GitHub Actions, `npm-publish.yml`) is no longer
used: the workflow no longer asks for an OIDC token. It can stay or be removed.

## What npm requires of it

- `repository` in each `package.json` naming this repository, as it does.
- Provenance needs the publish job's OIDC token (`id-token: write`) and a public repository. The job asks for
  no OIDC token and the repository is private, so the packages go out without it.

## Why pnpm packs and npm publishes

`pnpm pack` applies `publishConfig` (exports and bin pointed at `dist/`) and runs `prepack`, the build. `npm
publish <tarball> --ignore-scripts` then sends that tarball as it is: `npm publish` of the folder would skip
`publishConfig`, and `prepack` refuses anything but pnpm. Packing and publishing are separate jobs, so the job
that holds the token installs and builds nothing.
