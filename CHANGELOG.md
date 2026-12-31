# Changelog

All notable changes to the Element-Anchored Sticky Notes Chrome Extension are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Every commit must update this file (the pre-commit hook enforces it). Changes that do not
bump the version, such as documentation, CI or Cloud Functions work, go under
"Unreleased" and move under the next version heading when the version is bumped.
The entries for 1.20.3 to 1.20.18 follow the same rule: a change merged without a version
bump is listed under the next version bump after it.

## [Unreleased]

## [1.20.39] - 2026-12-31

### Security

- Fixed Dependabot alerts #117 to #121 and #123: `glob` 15.0.20, `js-yaml` 4.3.3 and `ws` 8.23.4. All are dev
  dependencies. The version is now 1.20.39 in `package.json`, `package-lock.json` and `SECURITY.md`.

### Changed

- `lint:html` and the pre-commit hook run `scripts/lint-html.mjs`, which calls the HTMLHint library. The
  `htmlhint` command needs `globStream`, which the fixed `glob` versions do not have.

## [1.20.38] - 2026-12-31

### Security

- Updated every `minimatch` 11.x copy to 11.0.31 to fix Dependabot alert #116. It is a dev dependency.
  The version is now 1.20.38 in `package.json`, `package-lock.json` and `SECURITY.md`.

## [1.20.37] - 2026-12-24

### Security

- Fixed the `parse5` advisory (GHSA-wp8c-jm64-5g84) with an `overrides` entry for `^8.1.1`, and updated
  `postcss-selector-parser` to 7.2.1 (GHSA-67xj-gfww-g738). Both are dev dependencies.
  The version is now 1.20.37 in `package.json`, `package-lock.json` and `SECURITY.md`.

## [1.20.36] - 2026-12-19

### Security

- Bumped `vite` from 7.3.7 to 7.3.8 (Dependabot) and raised the dev dependency range to `^7.3.8`.
  The version is now 1.20.36 in `package.json`, `package-lock.json` and `SECURITY.md`.

## [1.20.35] - 2026-12-13

### Security

- Cleared the open Dependabot alert for `glob` (GHSA-c6wh-w8c3-cv3g, flagged on the `glob` 7.2.3 that Jest 29 pulled
  in): upgraded Jest, `jest-environment-jsdom` and `@jest/globals` to 30, and added `overrides` for `glob`
  (`^14.0.7`) and for `minimatch` under `test-exclude` (`^11.0.10`). The jsdom 26 that comes with Jest 30 cannot delete
  `window` or `document`, so the tests for the missing-DOM guards in `site/js` moved to `site-no-dom.test.js`, which
  runs in the node environment, and the mocks in eight test files now use correct `../../src` paths. `npm audit`
  reports 0 vulnerabilities.
- Cleared the open Dependabot alerts in the `mcp-server` and `functions` lockfiles with `npm audit fix` (in-range
  updates only, no manifest changes): `cross-spawn` 7.0.6 to 7.1.2, `websocket-driver` to 0.8.3 and
  `fast-xml-parser` to 5.12.1. `npm audit` reports 0 vulnerabilities in both packages.

## [1.20.34] - 2026-12-04

### Security

- Cleared the open Dependabot alerts in dev dependencies: `npm audit fix` updates `terser`, `ws` and
  `websocket-driver`, and `overrides` pin patched `minimatch` and `glob` for `archiver` and `htmlhint`
  (`archiver` 8 is not used because it drops the default export and still pulls a vulnerable `readdir-glob`).
  `npm audit` reports 0 vulnerabilities.

## [1.20.33] - 2026-11-04

### Fixed

- The Chrome Web Store build could not sign in: it showed "Local User" (`local@example.com`) instead of opening the
  Google prompt. The release workflows build in CI, where `.env` does not exist, so the build had no Firebase config
  and `signInWithGoogle` fell back to the local mock user. The Chrome and Edge release workflows now pass the six
  `VITE_FIREBASE_*` repository variables to the build, and a release build (`REQUIRE_FIREBASE_CONFIG=true`) fails
  when one is missing or still a placeholder, so a build without the config can no longer ship. The affected
  versions are the ones published by the workflow since it was added (#14).
- `SECURITY.md` lists 1.20.33 as the supported version.

## [1.20.32] - 2026-11-02

### Changed

- The background worker's wiring (the subscription store, the handlers, the tab cleanup, the keep-alive alarm and
  the restore on start) moved from `index.js` into `createBackgroundRuntime` in `src/background/runtime.js`, which
  takes the chrome and Firebase dependencies. `index.js` is now a thin caller, and the wiring is tested by calling
  the runtime with fakes instead of by reading the source text of `index.js`. It starts right after the message
  listener is registered (before, the tab cleanup, the alarm and the restore came after the context menu setup).
- Added `docs/SUBSCRIPTIONS.md` (desired versus actual subscription state, requests, restore, retry and logout) and
  updated the architecture sections of `CLAUDE.md`. Closes #60.

## [1.20.31] - 2026-11-02

### Fixed

- A real-time subscription that failed to start in the background worker is now retried on the keep-alive alarm,
  with a growing delay per entry (after 1, 2 and 4 alarm ticks, then every 8 ticks; at the 30 second alarm floor that
  is roughly 30 s, 1 min, 2 min and then every 4 min), instead of only at the next worker start. Every retry checks
  the live tab and frame first, so a retry never subscribes to a page the tab has left. Part of #60.
- A subscribe that hangs no longer holds back the later requests for its key: each attempt (the user lookup and the
  subscribe call) gives up after 10 seconds, which counts as a transient failure that is retried. A listener that
  comes back after its timeout is released instead of registered.
- Logging out now releases every per-tab note and comment listener, empties the desired subscriptions and clears the
  stored descriptors after the sign out succeeds, so nothing outlives the user (before, they survived until
  Firestore rejected them) and a failed sign out keeps them. The logout also waits for the stored descriptors to be
  cleared and for a startup read of them to finish, so none come back afterwards.

### Changed

- Start failures are classified internally as ok, no-user, not-configured, unavailable or transient. Only transient
  ones are retried. Nobody signed in pauses the entries until a login starts them again (`handleLogin` resumes
  them); Firebase not configured and an unavailable subscription service are logged once and tried again only at a
  worker start or on a new request. No message or locale changed.

## [1.20.30] - 2026-11-02

### Changed

- The background worker now keeps the real-time subscriptions it wants (the desired state) separate from the
  Firestore listeners it holds (the actual state). Every subscribe, unsubscribe, tab close and "tab unreachable"
  event replaces or deletes the desired entry and queues a reconcile for its key, which makes the listener match
  the entry. This replaces the generations, restore claims, failed list and conditional descriptor removal, so
  racing requests (a restore against a page, a replace or unsubscribe during a subscribe in flight) are ordered by
  one per-key queue. Part of #60.
- A page-side subscribe that fails (nobody signed in yet, Firestore still starting) now keeps its desired entry
  instead of being forgotten. After this release alone, such an entry is retried only when the worker starts again:
  there is no retry timer, no subscribe timeout and no error classification yet. Until those arrive, a subscribe
  that never settles also holds back later requests for the same key until the worker stops.
- A worker that starts with nobody signed in now keeps the stored subscriptions instead of clearing them.
  Nothing resumes them after a later login in this release; the content scripts subscribe again on login.
- The subscription store keeps `{ notes, comments }` only and writes the whole state on every change. If storage
  cannot be read, changes stay in memory and nothing is written until a later read works, so stored state is never
  overwritten. `getRealtimeSyncStatus` now derives `degraded` from desired entries that have no listener.

## [1.20.29] - 2026-11-02

### Changed

- The background worker's subscription lifecycle (subscribe, unsubscribe, replace, cancel and tab close) moved out
  of `handlers.js` into `src/background/subscriptions.js` (`createSubscriptionManager`). The handlers build it and
  re-export the same functions, so message routing and the restore are unchanged. This is the first step of the
  subscription reconciler work in #60 and has no behavior change.

## [1.20.28] - 2026-11-02

### Changed

- The minimum supported browser version is now Chrome and Edge 102 (`minimum_chrome_version` in the manifests, and
  the README), because the background worker keeps its subscription descriptors in `chrome.storage.session`, which
  older versions do not have. Without it a stopped worker could not restore its subscriptions, now that the per-frame
  retry in the content script is gone.

### Fixed

- Real-time notes and comments now recover when Chrome stops the background service worker, which drops its
  Firestore listeners. The worker keeps a description of its subscriptions in `chrome.storage.session` and, when it
  starts again (the keep-alive alarm wakes it), restores them: note subscriptions for frames that still exist and
  comment subscriptions for tabs that still exist, retrying failures with a growing delay. This replaces the
  per-frame port and retry timers in the content script, so every frame is restored at once and nothing depends on
  timers in the page.
- A restore never overrides the page. It claims every stored key before anything is awaited, so a content script
  that subscribes or unsubscribes in the meantime wins, including over a retry. A key a content script claimed first
  stays recorded as failed until that request subscribes or unsubscribes for it, because a failed request is not
  retried. The restore loads the stored subscriptions, claims them and records those keys in one storage step, and only
  adds its own failures at the end, so a request that settles a key before or while the restore is working is not
  undone (a key whose request already succeeded is not recorded at all). A restore that a newer request cancelled is
  recorded the same way until that request registers a listener or unsubscribes, unless the key was unsubscribed or
  its tab closed in the meantime. Descriptors are dropped when nobody
  is signed in, when the tab was closed, when a frame no longer exists, or when the tab or frame navigated to
  another page while the worker was stopped (the worker compares the stored URL with what the tab shows, keeps
  it stored when it restores a comment, drops a descriptor only if it is still the one it loaded, and the new
  page subscribes for itself); a failed user lookup, or a tab or frame
  list that cannot be read, keeps them for the next start instead.
- If some subscriptions still cannot be restored after the retries, the worker keeps them and records which ones
  failed. The new `getRealtimeSyncStatus` message reports `{ success, degraded, restorable }`: `degraded` is true
  while any of those subscriptions is still unrestored (it clears as soon as a content script or a later restore
  subscribes or unsubscribes for them), and `restorable` is false when `chrome.storage.session` is not available.
  Nothing in the popup shows this yet.
- Within one worker run, a subscribe that reaches the worker after its tab was closed now registers no listener and
  is reported as `cancelled`.

## [1.20.27] - 2026-11-02

### Fixed

- A throwing unsubscribe no longer leaves a stale entry behind. `unsubscribeNotes`, `unsubscribeCommentsHandler` and
  the replace-existing step of the subscribe handlers now release the listener through the same helper as the tab
  cleanup, log a failing or missing unsubscribe function, and always drop the entry. A failing release of the old
  listener no longer aborts the new subscription. Unsubscribing now succeeds even if the release failed; the
  response then carries `released: false` so the caller can tell.

### Changed

- The `chrome.tabs.onRemoved` wiring moved from `src/background/index.js` into `src/background/tabCleanup.js`, so it
  is covered by the unit tests.

## [1.20.26] - 2026-11-02

### Fixed

- Closing a tab now releases the real-time note listeners of all its frames. The cleanup looked the subscription up
  by tab ID while the subscriptions are stored per tab and frame, so it never matched and the listeners stayed open
  until a later snapshot happened to fail to reach the closed tab, which might never happen. A subscribe that is still starting when its tab closes is
  now cancelled, and the worker no longer keeps a subscription generation entry for every tab that ever subscribed.

## [1.20.25] - 2026-11-02

### Fixed

- A comment subscription that finishes starting in the background worker after it was cancelled, or replaced by a
  newer one for the same note, now releases its Firestore listener instead of overwriting the newer one or
  outliving the unsubscribe. A subscribe (notes or comments) that is cancelled or replaced while the worker is still
  looking up the signed-in user now stops before it touches any subscription. The worker reports such a subscribe
  as `cancelled`, and the content script no longer marks the subscription as live. A late callback from a released
  listener no longer removes the entry of the newer subscription, and a failing release is logged instead of
  failing the subscribe.

## [1.20.24] - 2026-11-02

### Added

- A "Logging" setting on the options page (Troubleshooting section) sets what the extension writes to the browser
  console: off (default), errors only, warnings and errors, info, or debug. It applies to the background worker, the
  content script, the popup and the Firestore SDK, and takes effect without a reload.

### Fixed

- The Firestore SDK no longer logs offline `Listen stream transport errored` messages with `console.error`, which
  Chrome listed under the extension's errors on `chrome://extensions`. The SDK log level now follows the Logging
  setting and is silent by default. The extension's own `warn` and `error` logs follow the same setting.
- Real-time note and comment updates now recover when Chrome stops the background service worker, which drops its
  Firestore listeners. The content script keeps a port open to the worker, and when it disconnects it resubscribes
  (with backoff, up to 5 attempts) instead of staying silent until the page is reloaded. It stops when the
  subscription was cancelled or the extension was reloaded.
- A note subscription that finishes starting in the background worker after it was cancelled, or replaced by a newer
  one for the same tab and frame, now releases its Firestore listener instead of overwriting the newer one or
  outliving the unsubscribe.

### Security

- The web dashboard (`site/dashboard.html`) signs in with Google through Firebase Auth instead of asking for a
  long-lived `sk_live_` API key, so it no longer keeps a credential in `localStorage` (code-scanning alert
  `js/clear-text-storage-of-sensitive-data`). It holds only the Firebase session, whose ID token lasts about an hour
  and is refreshed by the SDK. The Firebase SDK keeps its own session (a refresh token) in the browser's IndexedDB,
  which is how a reload stays signed in. A leftover `sticky_notes_api_key` entry is deleted on the first load.
- The `/notes` and `/notes/:noteId/comments` routes of the Cloud Functions API now accept a Firebase ID token as well
  as an API key (`apiKeyOrFirebaseAuth`). Existing API key clients are unchanged. A token needs a verified email,
  is rate limited per user, and is checked for revocation at most once a minute per user. Token verification
  failures caused by the backend (credentials, permissions, network) return 500 instead of 401, so they do not sign dashboard users out.
- The notes and comments routes now have a per-client rate limit (1000 requests per minute per instance) that runs
  before authentication.
- The dashboard Content Security Policy now allows only the Firebase Auth SDK and Google sign-in sources
  (`gstatic.com`, `apis.google.com`, `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, and the
  `accounts.google.com` and project `firebaseapp.com` frames).

- The dashboard page requests its script and stylesheet with a `?v=firebase-auth` query, so returning visitors do not
  run a cached copy of the old API key dashboard (those files are served as immutable for a year).
- A delayed 401 or 403 from a previous account no longer signs out the account that signed in afterwards.

### Changed

- The extension's own `error` and `warn` logs, and `VITE_DEBUG_MODE=true` debug logs, are now off until the
  Logging setting is changed, so development builds need Logging set to Debug on the options page to show
  `[StickyNotes]` output.
- Added unit tests for `functions/middleware/auth.js` and included it in the coverage thresholds

## [1.20.23] - 2026-11-01

### Security

- Fixed Dependabot alerts for `re2js`, `katex`, `compression` and `@grpc/grpc-js` in the dev tooling and
  Firebase dependency tree with npm `overrides` in the root `package.json` (patched releases, no change to the
  extension bundle)
- Fixed the `minimatch` and `glob` alerts in `functions/` by resolving a single `google-gax` 6.x release through an
  npm `override`, which drops the vulnerable `rimraf`, `glob` and `minimatch` chain

## [1.20.22] - 2026-11-01

### Changed

- Updated npm dependencies in the extension and the MCP server (Dependabot group update,
  including `markdownlint-cli2` and `@modelcontextprotocol/sdk`)

### Security

- API key management routes (`/keys`) are rate limited to 100 requests per 15 minutes per client
  on each function instance (code-scanning alerts `js/missing-rate-limiting`)
- The REST API no longer sends `Access-Control-Allow-Credentials`; callers authenticate with the
  `Authorization` header, not cookies (code-scanning alert `js/cors-permissive-configuration`)

## [1.20.21] - 2026-10-31

### Security

- Plain-text previews remove tags with a character scan instead of a regex (Cloud Functions email
  preview, MCP server note listings), and the popup and `stripHtml` parse HTML in an inert document
  (code-scanning alerts `js/incomplete-multi-character-sanitization`)
- The share-note email check in `functions/routes/notes.js` no longer uses a backtracking regex
  (code-scanning alert `js/polynomial-redos`)
- Test helpers no longer use regexes flagged as incomplete sanitization or bad tag filters

### Changed

- `SECURITY.md` lists 1.20.21 as the supported version

## [1.20.20] - 2026-10-31

### Changed

- `SECURITY.md` lists 1.20.20 as the supported version

### Fixed

- A stray `node_modules` symlink committed by mistake in this change was removed

### Security

- Pasted HTML in the rich editor is sanitized with DOMPurify and parsed in an inert document
  (`DOMParser`) instead of a live element,
  and links with `javascript:`, `data:` or `vbscript:` hrefs lose their href
  (code-scanning alerts `js/xss` in `RichEditor.js`)
- CI and Lighthouse workflows now declare read-only `contents` permissions at the workflow level
  (code-scanning alerts `actions/missing-workflow-permissions`)

## [1.20.19] - 2026-10-30

### Changed

- Unit test coverage thresholds raised to 100% for statements, branches, functions and lines
- Removed unreachable fallbacks and guards in `site/js/dashboard.js`, `site/js/scripts.js`,
  `src/shared/reportGenerator.js`, the `warn` and `error` level checks in `src/shared/logger.js`
  and the private `deps = {}` defaults in `src/firebase`
- `logger.js`, `config-env.js` and `auth.js` read `import.meta.env` through small pure
  helpers (`isDebugEnabled`, `buildFirebaseConfig`, `resolveOAuthClientId`) so the
  environment branches can be tested
- The pre-commit hook now requires a CHANGELOG.md update on every commit, not only on
  major or minor version bumps

### Added

- Unit tests that bring every measured file to 100% coverage
- Tests for the changelog check in `scripts/check-changelog.test.mjs`, and tests that run
  it as a command in `scripts/validator-cli.test.mjs`

### Documentation

- Backfilled this changelog for versions 1.20.3 to 1.20.18 from the git history
- The README lists the changelog check and how to amend a commit that already updated
  the changelog

## [1.20.18] - 2026-10-29

### Added

- New versions are published to Edge Add-ons automatically after merges to main, and
  the workflow skips visibly instead of publishing twice

### Changed

- The Edge production build uses its own OAuth client (`sticky-notes-edge-extension`)
  instead of sharing the development Web application client

## [1.20.17] - 2026-10-29

### Added

- The Edge development build has a stable extension ID, so local sign-in keeps working
  between rebuilds; the Edge OAuth setup for forks is documented

## [1.20.16] - 2026-10-29

### Changed

- Cloud Functions use `firebase-admin` 14, which clears the remaining moderate audit
  findings
- The Chrome Web Store cancel step retries when the API rate limit is hit
- The remaining GitHub Actions are pinned to commit SHAs

### Removed

- The unused root `firebase-admin` dev dependency; unit tests use the Jest stub and the
  Cloud Functions carry their own copy

## [1.20.15] - 2026-10-29

### Added

- The Chrome development build has a stable extension ID, so local sign-in keeps working
  between rebuilds

### Fixed

- The Jest worktree ignore is tighter, and the Firestore test stub's fallback is now
  distinguishable from real behavior

## [1.20.14] - 2026-10-29

### Changed

- Upgraded `firebase` to 12.19.0
- A Chrome Web Store release is submitted only when the extension code changes, and a
  version bump is required only for such changes
- The security policy version workflow actions are pinned to commit SHAs

### Security

- Cleared two dev-only npm audit findings

### Fixed

- Failed share emails are retried without sending duplicates; retries are bounded and
  malformed note fields are treated as permanent failures

### Removed

- The unused manual test tracking spreadsheet

## [1.20.13] - 2026-10-29

### Fixed

- The entry-point check in the release scripts compares real paths, so a script started
  through a symlink or wrapper no longer exits without validating anything

### Changed

- Every script under `scripts/` is linted and the merge gates are tested

## [1.20.12] - 2026-10-29

### Security

- Fixed npm audit findings in the Cloud Functions dependencies, including four critical
  ones
- Upgraded `nodemailer` from 7 to 10.3.0 to fix its SMTP command injection advisories

## [1.20.11] - 2026-10-29

### Changed

- The `sendMail` trigger and the share-detection handler moved out of
  `functions/index.js` into testable modules, with tests of the real code

## [1.20.10] - 2026-10-29

### Documentation

- The README explains how to build and load the development build for local sign-in,
  and why the production build cannot sign in locally

## [1.20.9] - 2026-10-29

### Documentation

- Removed the finished one-time binding migration from the functions deployment guide

## [1.20.8] - 2026-10-29

### Security

- The Cloud Functions deploy identity is scoped to a main-only GitHub environment, so a
  workflow on another branch cannot impersonate it

## [1.20.7] - 2026-10-29

### Added

- CI validates the functions lockfile and Node runtime against `functions/package.json`
  and runs `npm ci` in `functions/`

## [1.20.6] - 2026-10-29

### Changed

- Cloud Functions run on Node.js 22 with `firebase-functions` 7.4, ahead of the Node.js
  20 decommission on 2026-10-30

## [1.20.5] - 2026-10-29

### Added

- Firebase Functions deploy automatically after merges to main that change `functions/`
  or `firebase.json`, authenticated with Workload Identity Federation

## [1.20.4] - 2026-10-29

### Changed

- Share notification emails are sent by a self-managed `sendMail` Cloud Function
  (Gmail SMTP through `nodemailer`) instead of the Trigger Email extension, because
  Firebase Extensions is decommissioned on 2027-03-31

## [1.20.3+10] - 2026-10-28

### Changed

- CI uses `actions/checkout` v7.0.1 and `actions/setup-node` v7.1.0, off Node 20

## [1.20.3+9] - 2026-10-28

### Added

- Publishing to the Chrome Web Store after merges to main, with a version pre-check
- A pull request check that requires a version bump
- A security policy in `SECURITY.md` and a CI check that its supported version matches
  `package.json`
- README status badges

### Security

- Remediated npm audit findings

## [1.20.3+8] - 2026-10-08

### Changed

- The version is valid SemVer (`1.20.3+8` is Chrome version `1.20.3.8`)

### Added

- GitHub Sponsors funding metadata

## [1.20.3.8] - 2026-02-21

### Fixed

- OAuth errors are logged with their message instead of `[object Object]`

## [1.20.3.7] - 2026-02-03

### Fixed

- `document.baseURI` references are fixed in the service worker build

### Added

- A Chrome extension best practices skill for AI assistants

## [1.20.3.6] - 2026-02-03

### Fixed

- The service worker is built as an IIFE instead of ES modules

## [1.20.3.5] - 2026-02-03

### Changed

- Smaller bundle: the Firebase SDK is lazy-loaded, and the build reports a bundle
  analysis

## [1.20.3.4] - 2026-02-03

### Fixed

- All lint warnings across the codebase

### Changed

- The popup and options page initialize with parallel async operations

### Added

- CLAUDE.md with guidelines for AI assistants

## [1.20.3.3] - 2026-02-03

### Changed

- The service worker no longer loads the Firebase SDK (about 800KB) at startup; Firebase
  loads on demand and background handlers avoid eager user fetches

### Fixed

- Firebase lazy loading and dynamic imports work in the service worker, and the Firebase
  lazy boundary is restored so the SDK is not parsed eagerly

## [1.20.3] - 2026-02-02

### Changed

- The Open Dashboard button is part of the "Your Dashboard" feature card on the options
  page, and the whole card is clickable
- The add note hint is a tooltip on the Add Note button, which saves popup space

### Fixed

- The build removes the manifest `key` field, which the Chrome Web Store rejects

## [1.20.2] - 2026-02-01

### Fixed

- Restore iframe support for sticky notes
  - Added `allFrames: true` to programmatic content script injection
  - Notes can now be created and displayed in iframes again

## [1.20.1] - 2026-02-01

### Fixed

- Website console errors no longer appear in Chrome extension errors page
  - Errors still appear in the site's DevTools console as expected
  - Extension still captures errors for bug report feature

### Added

- Tests for permission and content script injection functions
- Documentation for new permission model in README and manual testing plan

## [1.20.0] - 2026-02-01

### Changed

- **Permission Model**: Switched from mandatory to optional host permissions
  - Popup now opens instantly regardless of number of open tabs (fixes 3-5 second delay)
  - Users can grant "Access to All Websites" permission in Settings to enable automatic note display
  - Without the permission, notes are requested per-site when creating notes
  - Content scripts are now injected programmatically based on granted permissions

### Added

- **Permissions Section**: New section in Settings page to manage website access
  - Grant/revoke "Access to All Websites" permission with one click
  - Clear status indicator showing current permission state
- **Welcome Section**: Integrated welcome content into the Settings page
  - Shows key features (Pin to Elements, Share with Team, Dashboard) on first install
  - Direct link to open the Dashboard

### Removed

- External welcome.html page (content now integrated into Settings page)
- Declarative content_scripts from manifest (replaced with programmatic injection)

## [1.19.3] - 2026-01-31

### Added

- **Comment Character Counter**: Client-side validation matching backend's 2,000 character limit
  - Real-time character counter showing current/max (e.g., "150 / 2,000")
  - Visual warning at 90%-100% of limit (amber counter)
  - Visual error state over limit (red counter)
  - Submit blocked when over limit with toast notification
  - Full i18n support for all locales

### Changed

- **Auto-Share Toast Notifications**: Inline email sharing now shows toast notifications for success/failure, matching the manual share modal UX

### Fixed

- Auto-email-sharing now works correctly when typing at the character limit (emails are detected and shared even when content is truncated)

## [1.19.1] - 2026-01-31

### Added

- **Note Content Length Validation**: Prevents excessively long notes for better UX and performance
  - Maximum limit of 50,000 characters per note
  - Real-time character counter (always visible when editing)
  - Visual warning at 90% of limit (amber counter)
  - Visual error state at limit (red counter)
  - Hard block prevents typing or pasting beyond the limit
  - Full i18n support for all character limit messages

## [1.19.0] - 2026-01-31

### Added

- **RichEditor Enhancements**: New text formatting options in the note editor
  - Strikethrough formatting (toolbar button + `Ctrl+Shift+S`)
  - Code/monospace formatting (toolbar button + `Ctrl+\``)
  - Blockquote formatting (toolbar button + `Ctrl+Shift+Q`)
  - Interactive checkboxes for task lists (toolbar button)
  - All new formats preserved during paste operations
- **Report Export**: Generate formatted reports of your notes
  - Output formats: HTML (styled, self-contained), PDF (via browser print), Markdown
  - Scope options: Current page notes, all notes, or notes within a date range
  - Content options: Include/exclude metadata, comments, and screenshots
  - Available from popup menu ("More actions") and web dashboard
  - Report includes statistics (note count, theme breakdown, top domains)

### Fixed

- Dashboard report "Currently filtered notes" scope now correctly exports only filtered notes instead of all notes

## [1.17.0] - 2026-01-31

### Added

- **Auto Position**: Smart positioning that automatically chooses the best location based on available viewport space around the anchor element
  - Analyzes space in all directions (top, bottom, left, right) to find optimal placement
  - Recalculates position on window resize
  - Available in both Settings page and per-note position picker
  - Visually distinct option with blue gradient styling in Settings

## [1.16.0] - 2026-01-31

### Added

- Extended note position options from 4 to 8 positions:
  - Corner positions: top-left, top-right, bottom-left, bottom-right
  - Edge positions: top-center, bottom-center, center-left, center-right
  - Updated Settings page with 3x3 position picker grid
  - Position picker in note header now shows all 8 options

## [1.15.0] - 2026-01-31

### Added

- WCAG 2.1 AA accessibility compliance for extension UI:
  - Skip link for keyboard navigation in popup (bypasses header to main content)
  - Comprehensive ARIA roles and labels (tablist, radiogroup, dialog, status, toolbar)
  - Keyboard arrow navigation for tab panels and radio groups
  - Visible focus indicators on all interactive elements
  - Color contrast improvements (4.6:1 ratio for secondary text)
  - `prefers-reduced-motion` support across all CSS (popup, options, content scripts)
  - `aria-hidden="true"` on decorative SVGs and icons
  - `role="status"` for live status messages
  - Semantic HTML structure with header, main, footer landmarks
- Automated accessibility testing with jest-axe (unit) and @axe-core/playwright (E2E)
- Delete Old Notes feature - bulk delete notes older than a specified age threshold
  - Access via popup menu > Actions dropdown > "Delete old notes"
  - Preset age options: 7 days, 30 days, 90 days, 1 year
  - Custom days input for flexible filtering
  - Preview list showing affected notes before deletion
  - Confirmation dialog to prevent accidental deletion
- Keyboard shortcuts for visibility controls:
  - `Ctrl+Shift+H` (or `MacCtrl+Shift+H` on Mac) - Toggle all notes visibility on the current page
  - `Ctrl+H` / `Cmd+H` - Toggle focused note visibility (when a note has focus)
- New manifest command `toggle-all-notes` registered as browser-level keyboard shortcut
- i18n support for the new command description (`commandToggleAllNotes`) in all supported languages

### Improved

- Settings page title changed from "Settings" to "Sticky Settings" for better branding consistency
- Theme picker in Settings now shows color-matched border and background when a theme is selected (yellow shows yellow highlight, blue shows blue highlight, etc.)

### Fixed

- `Ctrl+H`/`Cmd+H` keyboard shortcut now works when the note editor has focus. Previously, the RichEditor component blocked all keyboard events from bubbling up, which prevented the visibility toggle shortcut from reaching the StickyNote handler when users were typing in the editor.

## [1.12.0] - 2026-01-31

### Added

- Settings/Preferences page - configure default settings for new notes
  - Access via popup menu > Settings (gear icon in actions dropdown)
  - Default theme selection (yellow, blue, green, pink)
  - Default position preference (top-left, top-right, bottom-left, bottom-right)
  - Note width setting (240px, 280px, 320px, 360px)
  - Font size setting (small 12px, medium 14px, large 16px)
  - Notes visible by default toggle
  - Reset to defaults option
  - Settings sync across devices via chrome.storage.sync
- New shared module `src/shared/preferences.js` for centralized preferences management
- CSS custom properties for configurable note dimensions (`--sn-note-width`, `--sn-font-size`)

### Fixed

- "Notes visible by default" preference now actually controls initial visibility when visiting pages with existing notes. Previously, the setting was stored but never applied during page load.
- Note width dropdown options in Settings page now properly use i18n for translations. Previously, labels like "Compact", "Default", "Wide", "Extra Wide" were hardcoded in English.

### Improved

- Comment error feedback - users now see toast notifications when comment operations fail
  - Toast shown when submitting empty comment
  - Toast shown when submitting comment without being logged in
  - Toast shown when comment submission fails (network error)
  - Toast shown when comment edit fails
  - Toast shown when comment deletion fails
- Login prompt in comment section - "Sign in to comment" message shown instead of hiding the input field when user is not logged in
- Added `signInToComment` i18n message to all supported languages (en, de, fr, he)

## [1.11.0] - 2026-01-30

### Added

- Per-note visibility controls - hide or show individual notes independently of the global visibility toggle
- Hide/show button in each note's header (eye icon)
- Visibility toggle in popup note list for each note
- Hidden notes persist their visibility state across page refreshes
- Hidden notes remain hidden even when "Show All Notes" is triggered
- Visual indicator in popup for hidden notes (dimmed appearance with strikethrough)
- Dashboard discoverability improvements:
  - More prominent dashboard link in popup header (blue button style)
  - "Open Notes Dashboard" option in right-click context menu
  - Keyboard shortcut Alt+Shift+D to open dashboard
  - Welcome page shown on first install with feature highlights and dashboard link

### Changed

- Updated Notes data model to include `isHidden` property
- VisibilityManager now respects per-note `isHidden` state when showing notes
- Global "Show All Notes" no longer overrides individually hidden notes

## [1.9.0] - 2026-01-30

### Added

- Email notifications when sharing notes - recipients receive an email with note preview, page link, and extension install link
- Firestore trigger (`onNoteShared`) that detects when notes are shared and queues notification emails
- Email module (`functions/lib/email.js`) with HTML and plain text email templates
- Firebase Trigger Email extension integration for email delivery

### Changed

- Added `mail` collection rules to Firestore security rules
- Added ESLint configuration for Firebase Functions directory
- Updated Firebase setup documentation with email extension installation guide

### Fixed

- Comments API now correctly allows users with shared access to read and create comments (previously only note owners could comment via API)

## [1.8.0] - 2026-01-30

### Added

- Page-level notes - create notes attached to the page itself (not a specific element) via "Page Note" button in popup or "Create Page Note" context menu option
- Page-level notes use absolute page positioning and scroll with page content
- Page-level notes are always visible (not tied to anchor element visibility)
- Page-level notes start minimized by default when loaded

### Changed

- Updated documentation (README, API docs, Manual Testing Plan, Roadmap) for page-level notes feature

### Fixed

- "Hide all notes" now correctly hides page-level notes and orphaned notes (notes without anchors were previously not affected by the visibility toggle)

## [1.7.0] - 2026-01-30

### Added

- Toggle visibility for all notes from popup menu - quickly show or hide all sticky notes on the current page via the actions dropdown

### Fixed

- Hidden notes no longer reappear when scrolling - the VisibilityManager now respects the global visibility state set by the toggle feature

## [1.6.5] - 2026-01-30

### Added

- Anchor element highlighting on note hover - hovering over a sticky note now highlights its anchored DOM element with a blue outline

## [1.6.4] - 2026-01-30

### Added

- Dashboard link in popup header for quick access to notes management

### Changed

- Centralized version management to package.json (single source of truth)
- Improved test coverage with thresholds raised to 85%/75%
- Added markdown linter with em dash and emoji rules

## [1.6.0] - 2026-01-18

### Added

- Shared notes feature with tabbed interface in popup ("This Page" and "Shared" tabs)
- Unread shared notes badge on extension icon showing count of new shared notes
- Auto-share via email detection in note content (type email + space to share)
- Visual feedback for share status (green underline for success, red for failed)
- Auto-unshare when email is removed from note content
- FAQ accordion on landing page
- Broadcast functionality for disabling selection mode across all frames

### Changed

- Enhanced RichEditor email handling and validation
- Refactored note item layout in popup CSS

## [1.5.0] - 2026-01-18

### Added

- Microsoft Edge browser support
- Edge-specific build process and manifest
- Edge OAuth authentication flow

### Changed

- Enhanced dashboard functionality and UI
- Improved build scripts for cross-browser compatibility

## [1.4.0] - 2026-01-17

### Added

- Environment detection and metadata display (local/development/staging/production)
- Console error capture and display in notes
- Page context script for capturing console errors
- Export and delete functionality for notes (bulk operations)
- Firefox extension port plan documentation
- Detailed Notes Data Model in ROADMAP

### Changed

- Enhanced note management features
- Improved error buffering and handling in page context script
- Refactored keydown event handling in popup dialog

## [1.3.0] - 2026-01-16

### Added

- Lighthouse CI setup for performance monitoring
- Critical CSS loading and async stylesheet handling
- Self-hosted fonts for improved performance

### Changed

- Major CSS refactoring and restructuring
- Enhanced site build process and performance
- Improved accessibility in dashboard
- Refactored dashboard and generate-key scripts
- Enhanced accessibility and styling for theme toggle and demo buttons

### Fixed

- Font path handling in bundled CSS for GitHub Pages compatibility
- Lighthouse accessibility and performance issues

## [1.2.0] - 2026-01-15

### Added

- Sticky Notes Dashboard for managing all notes
- Interactive demo styles on landing page
- Filtering and statistics features for notes API
- Comments functionality in notes panel
- Domain filtering options in notes panel

### Changed

- Enhanced iframe support with composite URL keys
- Refactored NoteManager and StickyNotesApp for improved note handling
- Enhanced note subscription handling for multiple frames
- Updated ROADMAP to reflect completion of MVP and phases

### Fixed

- Flaky test for top frame detection in CI
- Reverted CSS to single-file structure to fix styling issues

## [1.1.1] - 2026-01-12

### Changed

- Updated build process to include archiving and adjust output directory
- Conditionally create zip file based on environment
- Added extension key to manifest for consistent extension ID

## [1.1.0] - 2026-01-12

### Added

- Note minimizing feature (collapse notes to header only)
- Enhanced note metadata display (URL, browser, viewport, element selector)
- Copy buttons for each metadata field
- Note ID display in metadata panel
- Owner email and UID display in metadata
- Session tracking for newly created notes
- Automatic migration of local notes to Firebase on user login

### Changed

- Enhanced StickyNote component with improved minimized state styling
- Refined positioning logic to follow anchor element directly
- Enhanced formatRelativeTime to support serialized Firestore Timestamps

### Fixed

- Context validation for chrome.runtime in StickyNotesApp and StickyNote components

## [1.0.0] - 2026-01-09

### Added

- Comments feature for sticky notes with threaded discussions
- ConfirmDialog component for user confirmation actions
- Right-click context menu for quick note creation ("Create Sticky Note Here")
- Note sharing by email
- Toast notifications for error handling in popup
- Z-index management with bringToFront method
- Position picker with visual icons (top-left, top-right, bottom-left, bottom-right)

### Changed

- Enhanced Add Note button behavior and UI for restricted pages
- Improved SVG icon representation and position calculations
- Updated Firestore security rules for note sharing

## [0.9.0] - 2026-01-08

### Added

- Internationalization (i18n) support for English, French, German, and Hebrew
- SVG icons for position selection
- HTMLHint and Stylelint configurations for code quality

### Changed

- Enhanced Firebase configuration to support service worker context
- Revised pricing model in ROADMAP
- Updated site structure and build process

## [0.8.0] - 2026-01-08

### Added

- Landing page with marketing content
- Close button to popup
- GitHub Actions workflow for site deployment
- Test coverage reporting

### Changed

- Refactored build process
- Enhanced ESLint configuration
- Improved code quality across components

## [0.7.0] - 2026-01-07

### Added

- ESLint configuration with pre-commit hooks (Husky)
- Roadmap documentation outlining target audience, pain points, and development phases
- Firebase setup guide with step-by-step instructions
- Tests for VisibilityManager refresh and event handling

### Changed

- Refactored Firebase configuration to use environment variables
- Enhanced logging and error handling in background and Firestore operations
- Improved popup to retrieve notes from background script instead of local storage
- Refactored background and popup scripts for improved modularity and testability

### Security

- Environment variables for Firebase credentials

## [0.6.0] - 2026-01-07

### Added

- Context invalidation handling with user-friendly notifications
- RichEditor keyboard event isolation (prevents page shortcuts from interfering)

### Changed

- Simplified tooltip display in SelectionOverlay
- Enhanced popup functionality with HTML stripping for note content

## [0.5.0] - 2026-01-06

### Added

- Initial implementation of the Sticky Notes Chrome extension
- Element selection mode for anchoring notes to DOM elements
- Smart CSS selector generation with semantic attributes
- Visibility intelligence using IntersectionObserver
- Rich text editor with bold, italic, lists, and links
- Color themes (yellow, blue, green, pink)
- Draggable notes with position memory
- Local storage persistence
- Shadow DOM isolation for style conflicts
- Firebase integration for cloud storage
- Google Authentication
- Jest and Playwright testing setup

### Changed

- Updated icons and popup styles for visual consistency

[1.7.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.6.5...v1.7.0
[1.6.5]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.6.4...v1.6.5
[1.6.4]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.6.0...v1.6.4
[1.6.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v0.9.0...v1.0.0
[0.9.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/ravidorr/sticky-notes-chrome-extension/releases/tag/v0.5.0
