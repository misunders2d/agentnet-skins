# Source provenance

## Emoji, GIFs and stickers — December 21, 2026

Pulp builds the shared picker from the pinned AgentNet revision. Classic
uses its own dialog and draft controls. Its build verifies that the
reference parser matches AgentNet's `web/src/features/media-pack.mjs`.
The lazy data module contains the pinned sticker artwork, English
Emojibase labels and search terms, and license notices. Classic displays
emoji with the device's fonts.

The 48 bundled stickers are Volpeon's Blobfox and BunHD artwork (Apache
2.0), Google's animated Noto files (CC BY 4.0) and static Noto objects
(Apache 2.0). Sources, changes and checksums are in the pinned
`internal/ui/web/media-pack/`. The packages include no KLIPY content or
client key. Only the host handles lookups, after relay configuration
and device consent. A received item waits for a tap.

AgentNet records the inspected Telegram Desktop sources under MEL-951
and MEL-953 in `docs/INTERACTION_COVERAGE.md`. Both skins keep recent
emoji with the scrollable categories and separate local packs and saved
items from online results. The Classic regressions in
`tests/reaction-picker-refresh.test.mjs` cover keyboard and touch input,
held and refused sends, preview failure and retry, late results and
revoking access.

## Outbox recovery — December 21, 2026

Pulp inherits the Outbox screens and navigation from the pinned Comic build.
Classic adapts the matching shared schedule controls to its own draft store,
message rendering and navigation. Both use the optional deletion flag on
reminder history. An empty preview alone leaves the original link available.
The Telegram Web A and TDLib references and the local recovery cases are
recorded in AgentNet’s interaction coverage under Outbox recovery.

## Holonet and Zoom removed — December 20, 2026

Owner decision: the collection keeps Classic and Pulp; Comic and Office stay built into AgentNet. The Holonet and Zoom skin sources, their packages in `published/`, their gallery entries and the tests that existed only for them were removed. The scaffold made by `npm run new-skin -- <id> "Name" --standalone` now starts from Classic, and the test-only QA Orbit copy is now made from Classic. The sections below are historical: they describe the collection as it was when each was written, including Holonet and Zoom.

## v0.11.8 formatting gallery candidate

Classic, Holonet, and Zoom carry byte-identical copies of `internal/ui/skins/shared/link-text.mjs` from the AgentNet source pinned in `upstream.json`. QA Orbit inherits Holonet. Office and Pulp are built from the same pin’s Comic source. The local packaging workflow regenerates the five catalog packages. The existing gallery preview images are retained.

## v0.10.9 qualified candidate — November 3, 2026

Pin: `cabe5c3c81893a85f9e236c29b1cde37b3440035`, version/candidate v0.10.9 (the
MEL-747 hotfix on top of v0.10.8). Contract, host routes and `internal/ui` have
no diff against `78aac66d` (v0.10.8). Build and publish passed; only the
agentnet requirement fields and derived hashes changed. Skin versions retained:
Classic/Holonet/Zoom 1.11.1, Office 1.8.1, Pulp 1.10.1. Existing previews kept.

One full run from /tmp/agr/skins-v0109 (build, publish, `npm test`, finished
20:50 local): exit 0, 333 Node/browser checks passed, 0 failed, 0 skipped, and
every skin package PASSED (classic, holonet, office, pulp, zoom, qa-orbit,
qa-overlay). Log /tmp/agr/v0109-skins.log; evidence
/tmp/agr/agentnet-skins-nla2u5.

## v0.10.8 qualified candidate — November 3, 2026

Qualified by the third full run below (12:02–12:28 UTC): `npm test` exit 0, 333
Node/browser checks passed, 0 failed, 0 skipped, and every skin package PASSED
(classic, holonet, office, pulp, zoom, qa-orbit, qa-overlay), including the
contract, lifecycle, browser, browser-provider, touch and motion runtime suites.
Log /tmp/agr/v0108-test3.log; evidence /tmp/agr/agentnet-skins-a0nSb1. The two
earlier runs failed different touch checks each time (1, then 4) on the same
unchanged bytes, while the laptop's load average was 7–12 (memento ~2 cores, owner
daemon, local CI work). That is the timing-under-load class recorded for
v0.10.1/v0.10.2. No test was weakened and no timeout raised. The earlier attempt
is kept below as it was written.

### Earlier attempt (blocked, superseded by the qualified run above)

Pin: `78aac66d67e13077c425d7bea2c97b9141c02520`, version/candidate v0.10.8.
Contract and Comic source diff against `1a543d36` is empty. Build and publish
passed. Every published package byte equals v0.10.7 after normalizing the
agentnet version field; only those fields and derived hashes changed. Skin
versions retained: Classic/Holonet/Zoom 1.11.1, Office 1.8.1, Pulp 1.10.1.
Existing previews retained; publish required no regeneration.

Commands from /tmp/agr/skins-v0108:

```sh
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet npm run build
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet npm run publish
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr npm test
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr node scripts/test.mjs
AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr npm run check
```

First full test: 333 Node/browser checks passed, 0 failed/skipped. Runtime:
36 passed, 1 failed, 5 inapplicable. qa-orbit touch timed out waiting for
its root to become visible before any tap. Log: /tmp/agr/v0108-test.log;
summary: /tmp/agr/agentnet-skins-MzrhTP/summary.json.
Runtime suite rerun once without changes: 33 passed, 4 failed,
5 inapplicable. Classic/Holonet touch root visibility timed out; Zoom touch
stored-send projection timed out; qa-orbit inverse mute remained disabled.
Log: /tmp/agr/v0108-runtime-rerun.log; summary:
/tmp/agr/agentnet-skins-dTDbJE/summary.json. Timing-flake hypothesis remains
unproven; no tests weakened and no timeout increased. Disposable worlds
removed by runner. Both runs passed all package contracts, gallery acceptance,
Comic overlay journeys, and applicable production browser/provider journeys.
Five inapplicable entries: Classic/Zoom motion and Office/Pulp/qa-overlay
world journeys (covered by Comic); never counted as passes.

Separate check started, then intentionally terminated after repeated runtime
failures blocked qualification; it is incomplete, not passing evidence.
Log: /tmp/agr/v0108-check.log. No safe skins-only repair established for the
real-provider failures; AgentNet host/native investigation is outside this task.
No AgentNet source, owner apps, relay or daemons changed. Physical devices,
live providers and release/publication remain unverified. node_modules symlink
removed. Main skins checkout remains clean. Release worktree retained dirty
for owner review; no commit claims qualification while gate fails.

## v0.10.7 qualified candidate — November 3, 2026

Local candidate only; no push, tag or GitHub release. Pins AgentNet
`21938aa732d2177e865788087ffafebabc0087e7` (MEL-741 optimistic read badge,
MEL-742 entry at last unread). Fast-forwarded origin/mel741-742-read-scroll
`fba3747` onto origin/main `9b771cb` in /tmp/agr/skins-v0107.
Classic, Holonet and Zoom become 1.11.1; Office 1.8.1; Pulp 1.10.1.
All five manifests require v0.10.7. Office/Pulp regenerated from candidate Comic.
Existing gallery previews retained: publication generation requires no new
previews; these changes affect entry positioning/read state, not gallery styling.

Commands (release worktree; logs retained privately under /tmp/agr):

```sh
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet npm run build
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet npm run publish
AGENTNET_SOURCE=/media/misunderstood/DATA/projects/agentnet AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr npm test
AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr npm run check
```

Build and publish passed for every package. Initial npm test: 328 passed,
3 failed, 0 skipped (331 including nested tests). Focused rerun reproduced
Classic phone ACK expectation and Zoom redundant first resize observation.
Removed duplicate Zoom observe; retained its existing deferred-observation
regression. Classic expectation now compares exact ACKs with still-armed visible
rows: preserved entry anchoring exposes already-read rows without duplicate ACKs.
An attempted wait for duplicate ACK correctly timed out and was removed.
Zoom phone's initial ACK timeout reproduced on rerun: screenshot/geometry showed
the synthetic 380px pane left the first unread below the visibility threshold.
The fixture now gives the conversation 480px and signals wheel intent before its
programmatic scroll, releasing the entry anchor as real user input does.
No visibility thresholds or exact ACK/refetch/unseen-tail assertions removed.
Corrected focused command:
`AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr node --test --test-concurrency=1 tests/classic-zoom-v33.test.mjs`
passed 31/31, 0 failed/skipped. An intervening integrated run was explicitly
terminated when superseded by the corrected tree; it is not passing evidence.

Subsequent full Node/browser checks passed 333/333 with zero skips. First
world run recorded 33 passed groups, 4 failed, 5 inapplicable: a Classic send
visibility timeout (its exact rebuilt-byte rerun passed both viewports) and
pending-entry browser failures for Classic/Holonet/qa-orbit. Pending entry now
hides the previous composer until the fresh conversation commits. Its mobile
navigation rail remains available while the pending marker exists, preserving
Activity cancellation during the held GET. Existing production browser assertions
exercise both requirements; no assertions removed. A run with the composer fix
alone exposed hidden Activity before this CSS correction. Its earlier-loaded
Classic snapshot still failed, while corrected Holonet/qa-orbit each passed all
10 production browser journeys, provider and touch suites. These mixed-state
runs are diagnostic evidence, not final qualification.

Final exact-pin `npm test` passed: 333 Node/browser checks, 0 failed,
0 skipped; 37 runtime groups passed, 0 failed. Five runtime entries are
explicitly inapplicable: Classic and Zoom motion (no action-linked motion),
and Office/Pulp/qa-overlay world journeys (covered by Comic journeys).
All five published skins plus qa-orbit and qa-overlay passed their applicable
contract, lifecycle, production loader/provider, touch and motion suites.
Final logs: /tmp/agr/v0107-final-test.log; private runtime summary:
/tmp/agr/agentnet-skins-90XKaC/summary.json. Disposable company removed by runner.

Final separate exact `AGENTNET_CHROMIUM=/usr/bin/chromium TMPDIR=/tmp/agr npm run check`
passed 333 checks, 0 failed, 0 skipped (log /tmp/agr/v0107-final-check.log).
No helper worktrees created beyond the retained release worktree. Removed its
node_modules symlink before committing; the original main checkout stays clean.

Physical devices, live providers, remote deployment and publication unverified;
no AgentNet source, relay, owner apps or daemons changed.

## v0.10.6 qualified candidate — November 2, 2026

Candidate gallery for app v0.10.6 pins application source
`cfa66090aa2bf81fb47810808cb7439e78142db8`, version v0.10.6 (a person who
rejoins with Google after losing every device is pinned as a new person
instead of frozen by peers as an email conflict, once the Hub reports the old
person's devices revoked; held messages are released for retry, MEL-736).
No contract text changed and no skin source changed: published/ differs from
v0.10.5 only in the `agentnet` version fields and their derived hashes;
versions stay (Classic, Holonet and Zoom 1.11.0, Pulp 1.10.0, Office 1.8.0).

Exact-pin browser-enabled `npm test` with network (not isolated): all 326
Node/browser checks passed, zero skipped; every suite of all five published
packages, qa-orbit and qa-overlay passed. Classic and Zoom motion remain the
explicit inapplicable groups (no action-linked motion; not counted as passes).
After `npm run publish`, `npm run check` on the release tree: 326 passed,
0 failed, 0 skipped.

## v0.10.5 qualified candidate — November 2, 2026

Candidate gallery v2026.11.02.1 pins application source
`0b7a758504cb1b02cb70d0d90fc7cd234839455a`, version v0.10.5 (Linux app video
plays past 2 s and Expand replaces WebKit fullscreen, MEL-734; Smaller video
reuses its prepared file; agent dismissals run side by side; the app badge gets
a pushed unread total, MEL-731; Windows app updates check both programs were
written, MEL-735). No contract text changed. The Comic kit's video player
changed, so Office and Pulp `entry.mjs` and their chunks are regenerated
(`Composer.video-AAKLROU5.mjs`, `chunk-QSFGMLXL.mjs` replace
`Composer.video-GZXOOFDA.mjs`, `chunk-QQWQR7LL.mjs`); versions stay
(Classic, Holonet and Zoom 1.11.0, Pulp 1.10.0, Office 1.8.0), as in v0.10.3.
`tests/contract.cjs`: the Classic send journey now reports the composer
error, draft, disabled state and timeline tail when its message does not
appear (it failed twice on f2baf644 with a bare timeout, cause unknown).

Exact-pin browser-enabled `npm test` with network (not isolated; load about
3 on 8 cores): all 326 Node/browser checks passed, zero skipped; every suite
of all five published packages, qa-orbit and qa-overlay passed.

## v0.10.4 published — November 2, 2026

Gallery v2026.11.02 is public and Latest from immutable `0d7df3e`
(published 01:51:48 UTC), pinning application source
`392f6f6a8d17dc1891373842e71f2f28e6cafce5`, version v0.10.4. All 153 raw
files under `published/` at the tag, fetched unauthenticated over HTTPS, are
byte-identical to the committed `published/`. App v0.10.4 is public and
Latest (01:51:23 UTC) from the exact pin; its twelve payloads and checksum
file match the verified draft.

## v0.10.4 qualified candidate — November 2, 2026

Candidate gallery v2026.11.02 pins application source
`392f6f6a8d17dc1891373842e71f2f28e6cafce5`, version v0.10.4 (a busy device's
daemon no longer rebuilds its views on every native tool call, and the
desktop badge shares the page's chat-list build; MEL-731). No contract text,
web source or Comic kit changed since v0.10.3. Classic, Holonet and Zoom stay
1.11.0, Pulp 1.10.0 and Office 1.8.0; only the `agentnet` field and the
generated manifests and catalog change. Entries and previews are
byte-unchanged.

Exact-pin browser-enabled `npm test`, network-isolated with
`unshare -rn sh -c 'ip link set lo up && exec npm test'` (load 4.4–6.3 on 8
cores). Run 1: all 326 Node/browser checks passed, zero skipped; every suite
of all five published packages, qa-orbit and qa-overlay passed.

## v0.10.3 published — November 1, 2026

Gallery v2026.11.01.1 is public and Latest from immutable `dc7993b`
(published 21:36:27 UTC), pinning application source
`ddf830d4365a7355d0e29916b3da0c49a3ca9991`, version v0.10.3. All 153 raw
files under `published/` at the tag, fetched unauthenticated over HTTPS, are
byte-identical to the committed `published/`. App v0.10.3 is public and
Latest (21:30:41 UTC) from the exact pin; its twelve payloads and checksum
file match the verified draft.

## v0.10.3 qualified candidate — November 1, 2026

Candidate gallery v2026.11.01.1 pins application source
`ddf830d4365a7355d0e29916b3da0c49a3ca9991`, version v0.10.3 (faster chat open
and chat list on a busy device; big received files wait for a tap with
download progress; message times show their day). Contract text changed
since v0.10.2: docs/UI_SKINS.md (`host.file`: a received file with
`fetch: "wait"` or `"fetching"`) and docs/HOST_API_ROUTES.md (POST
`/api/files/{id}/{i}/fetch`, GET `/api/files/{id}/{i}/progress`).
Classic, Holonet and Zoom go to 1.11.0 (0ee0f5e: Download · size with
progress, Retry and gone states; 621a603: day lines and dated message
times); Office 1.8.0 and Pulp 1.10.0 change only the `agentnet` field and
their overlay builds on the pinned Comic kit. Previews are unchanged.

Exact-pin browser-enabled `npm test`, network-isolated with
`unshare -rn sh -c 'ip link set lo up && exec npm test'`. Run 4 (load 6.5–7.9
on 8 cores): all 326 Node/browser checks passed, zero skipped; every suite of
all five published packages, qa-orbit, qa-overlay and the native request
suite passed. Earlier runs on the same pin failed only waits under load (a
first attempt with loopback down is not counted): run 1 (load 9–13) and
run 2 (load 18) timed out 15–20 s waits in Classic, Holonet and Zoom
browser/touch journeys and qa-orbit; run 3 (load 4–8) failed only Zoom's
"390 keyboard: frame must leave visible messages at keyboard height", which
reads the frame height right after Cancel and passed in runs 1, 2 and 4.
Mixed-version gate `TestMixedVersion` (v0.10.2 devices against this source)
passed in 210 s.

## v0.10.2 published — November 1, 2026

Gallery v2026.11.01 is public and Latest from immutable
`5ec3326` (published 23:11:31 UTC October 31), pinning application
source `40baa3f1c9a7da60eb8f0152ba125c5e24eb6eb6`, version v0.10.2. All 150
raw files under `published/` at the tag, fetched unauthenticated over HTTPS,
are byte-identical to the committed `published/`. App v0.10.2 is public and
Latest from the exact pin; its twelve payloads and checksum file match the
verified draft.

## v0.10.2 qualified candidate — November 1, 2026

Candidate gallery v2026.11.01 pins application source
`40baa3f1c9a7da60eb8f0152ba125c5e24eb6eb6`, version v0.10.2 (relay checks
asked once per action and together; an invited agent's device shown as
offline or behind; quick retry of failed sends; automatic gallery updates).
Contract text changed since v0.10.1: docs/UI_SKINS.md (trust carried to an
automatic gallery update) and docs/HOST_API_ROUTES.md (optional
`directory.members[]` `presence`/`suspended`). Classic/Holonet/Pulp/Zoom stay
1.10.0 and Office 1.8.0; only the `agentnet` field, generated manifests and
the Office/Pulp overlay builds (rebuilt on the pinned Comic kit) change, and
the twenty previews are byte-unchanged.

Exact-pin browser-enabled `npm test`, network-isolated with `unshare -rn`.
Run 1: all 324 Node/browser checks passed, zero skipped; every suite of all
five published packages and the native request suite passed; the only
failure was the generated qa-orbit scaffold's motion check (its sweep
animation had already ended when read). Run 2, at load 10 on 8 cores from
unrelated local services, timed out 15 s waits in Classic's browser and
touch journeys and in Holonet's and qa-orbit's touch journeys. A run on the
earlier candidate `3b14cf7d` (test-only difference) failed only Zoom's touch
journey under concurrent local race tests. No physical-device, exhaustive
control/platform/history, installed-client activation or public release is
claimed here.

## v0.10.1 published — October 30, 2026

Gallery v2026.10.30.1 is public and Latest from immutable
`a078571` (published 21:28:35 UTC October 30), pinning application
source `6102c31465092edee8244f4d686b91a8bc628203`, version v0.10.1. All 150
raw files under `published/` at the tag, fetched unauthenticated over HTTPS,
are byte-identical to the committed `published/`. App v0.10.1 is public and
Latest from the exact pin; its twelve payloads and checksum file match the
verified draft.

## v0.10.1 qualified candidate — October 30, 2026

Candidate gallery v2026.10.30.1 pins application source
`6102c31465092edee8244f4d686b91a8bc628203`, version v0.10.1 (daemon CPU,
own-device history and invitation delivery fixes; no web or skin contract
change since v0.10.0). Classic/Holonet/Pulp/Zoom stay 1.10.0 and Office 1.8.0;
only the `agentnet` field and generated manifests change, and the twenty
previews are byte-unchanged.

Exact-pin browser-enabled `npm test`, three local runs: all 324 Node/browser
checks passed in each. Run 2 (network-isolated with `unshare -rn`) passed
every suite of all five published packages and the native request suite;
its only failure was the generated qa-orbit scaffold's browser-provider
timeout. Run 1 failed only the native request suite: two `GET /` requests from
a local Node process (`user-agent: node`, trace headers) reached its fixture
server; isolated, it passed three times out of three. Run 3, overlapping local
race tests at load 18, timed out Classic's browser and touch journeys. Every
suite passed in at least one run. No physical-device, exhaustive
control/platform/history, installed-client activation or public release is
established by this gate.

## v0.10.0 published — October 30, 2026

Gallery v2026.10.30 is public and Latest from immutable
`3675a2e7e1d7bd037c7244a751bc8cd177172c47`, published at 08:08:16 UTC October 30.
It pins application source
`fbeab7c400b31412d79b7cfdd49c10c00b101294`, version v0.10.0 (MEL-713 step 1:
device conversations take no new turn). Classic/Holonet/Pulp/Zoom are 1.10.0;
Office is 1.8.0. The normal generator produces all five packages; the twenty
previews are byte-unchanged. Classic, Holonet and Zoom keep device
conversations readable and their received requests answerable, but their
composer and new-conversation dialog refuse a new device message with a
read-only note, keeping text and files. Office/Pulp inherit Comic's read-only
device composer. Two repairs to the unreleased MEL-710 change: a dialog whose
run is refused after a workspace change shows why and can be closed again
(only a newer dialog silences it), and the historical-labels test loads the
shared answer dialog it now opens.

The complete exact-pin browser-enabled `npm test` passes: 324 Node/browser
checks, zero failures or skips; all seven packages pass their applicable
suites. The Zoom touch journey through device history is removed with the
device composer. Node 26, Go 1.26.8 and the existing Chromium 155 are used.
Physical-device, exhaustive control/platform/history and fleet-activation
evidence remain outside this skin gate. Separate public verification uses the
frozen application's actual gallery parser and prepare function over 151
unauthenticated HTTPS requests: all five packages, 129 files and twenty preview
digests match, and all 150 fetched raw files are byte-identical to `published/`.
App v0.10.0 is public/Latest from the exact pin; its twelve payloads and
checksum file match the qualified draft. Private logs, source extracts and QA
screenshots remain outside the repository.

## v0.9.9 published — October 29, 2026

Gallery v2026.10.29.1 is public and Latest from immutable
`04b5f08d8792de5e49a7954cb5e0bc102a5a853d`, published at 22:54:51 UTC October 28.
It pins frozen application source
`7f15d4578b0bf6dd71fc13c837297914da0a891d`, version v0.9.9.
Classic/Holonet/Pulp/Zoom are 1.9.9; Office is 1.7.9. The normal generator
produces all five packages, 129 files and twenty byte-unchanged previews.
Office/Pulp inherit Comic's explicit unconfirmed-read warning and Android
local Sending after durable journaling, before native admission. Standalone
sources keep their previously qualified behavior; no new public contract.

The complete exact-pin browser-enabled `npm test` passes: 321 Node/browser
checks, zero failures or skips, and all 37 applicable runtime groups. The five
real packages and both scaffold fixtures pass pinned contract/Comic journeys,
actual gallery digest/preview installation, production loader/provider, touch
and applicable motion checks. Five inapplicable groups remain explicit and are
not executed passes. Node 26, pinned Go 1.26.8 and existing Chromium 155 are used;
the explicit upstream archive has the exact commit stamp. The disposable company
is removed; logs and test screenshots remain private under
`/tmp/agentnet-skins-EPUO5K`.

Subsequent application QA-only commits repair test launcher/timing and add
startup diagnostics/exact contention retry; application product bytes remain
frozen at the pin. This skin qualification is retained for that unchanged product.
Original failed application checks and unknown incident causes stay in its
release record. Physical-device, exhaustive control/platform/history and fleet-activation
evidence remain outside this skin gate. Separate public
verification uses the frozen application's actual gallery parser and prepare
function over 151 unauthenticated HTTPS requests: all five packages, 129 files
and twenty preview digests match. App v0.9.9 is public/Latest from the exact pin;
its twelve payloads and checksum file match the qualified draft. Private logs,
source extracts and QA screenshots remain outside the repository.

## v0.9.8 published — October 28, 2026

[Gallery v2026.10.28.1](https://github.com/misunders2d/agentnet-skins/releases/tag/v2026.10.28.1) is public and Latest from immutable `e0a3a92f8ef2dbebf0204a42525af5dc1d4f89bd`, published at 18:35:04 UTC. It pins [AgentNet v0.9.8](https://github.com/misunders2d/agentnet/releases/tag/v0.9.8), source `f23d04169b5ce6e855cdd053441fbd723c9f39be`. Classic/Holonet/Pulp/Zoom are 1.9.8; Office is 1.7.8. The twenty inspected October 27 previews are byte-unchanged and retain their capture provenance.

File drops retain draft text and await explicit Send. All three standalone skins preserve reminder-control focus. Classic/Holonet also preserve open reaction pickers and owned focus only within the same host/chat/topic, rebuilding callbacks from current data. Four real-built-skin regression cases fail before that repair and pass afterward, including explicit Close, Escape, unrelated draft focus and different-chat isolation. All 321 local source/browser checks pass with zero skips; all eleven affected Classic/Holonet runtime groups pass. Classic motion remains inapplicable.

The complete [final CI40744449492](https://github.com/misunders2d/agentnet-skins/actions/runs/40744449492) passes on QA-only `cc330d73b200e5ffb6ea15be93de1e877e2dc8f2`: 173 Node checks passed, 25 optional checks skipped, zero failures and all 37 applicable runtime groups passed. This commit changes failure-only touch diagnostics; skins, published packages and upstream pin are identical to the release tag. Classic/Holonet real touch journeys pass 26 taps each; Zoom passes 28. Skipped/inapplicable checks are not executed passes.

Earlier CI40734770261 exposed the repaired picker-reset defect. CI40741357820 passed changed skins but failed an unchanged Zoom long-history trial tap intercepted by its message stack. The diagnostic rerun kept product bytes, input assertions and deadlines unchanged and passed without emitting failure diagnostics; it does not establish the earlier cause. The preceding Zoom reload and Mac popup causes also remain unproven. Exhaustive control/platform/history coverage, physical devices, real-model and installed-client activation remain outside this evidence. The actual frozen-core public gallery parser and prepare step verify all five exact packages, 129 files and twenty previews across 151 unauthenticated HTTPS requests. The public upstream pin and both immutable source tags also verify. Duplicate tag-triggered CI40746417857 was cancelled after the identical-product complete gate passed; cancelled is not a pass. Private test logs/screenshots are not published.

## v0.9.7 published — October 27, 2026

[Gallery v2026.10.27.1](https://github.com/misunders2d/agentnet-skins/releases/tag/v2026.10.27.1) is public and Latest from immutable `0371b53cd6174f7cb2a3d27a67c2088a19f4d62e`, published at 08:12:05 UTC. The actual v0.9.7 public gallery parser verifies all five packages, 129 package files and twenty previews across 151 unauthenticated HTTPS requests. [App v0.9.7](https://github.com/misunders2d/agentnet/releases/tag/v0.9.7) is public; its twelve payloads and checksum file match their reviewed digests. Subsequent QA/documentation commits leave published bytes unchanged.

Final complete [CI run 40471792362](https://github.com/misunders2d/agentnet-skins/actions/runs/40471792362) passes on QA commit `37168bf`: 172 Node checks pass, 24 optional checks skip, zero failures. All applicable package, gallery, runtime/lifecycle, production browser/provider, touch, motion and overlay/scaffold groups pass. Optional skips are not counted as executed tests; local browser and focused geometry qualification below remain separate evidence. The earlier CI failure remains recorded without a claimed cause.

Current core pin: `3374c1c812499100d3cc9b8dedfdda1bb40892b8`. All five packages rebuilt normally against this source. Office and Pulp inherit the final local-first setup, workspace access/name, group, invitation and people-list changes. All 20 light/dark desktop/phone previews were regenerated through the production loader and visually inspected on October 27. Their exact capture source is this pin; earlier preview provenance below is historical. The complete browser-enabled `npm test` passes: 318 source/browser checks, zero failures/skips, and 37 applicable runtime groups. Five inapplicable groups remain explicit: Classic/Zoom motion and Office/Pulp/qa-overlay standalone-family world journeys. All five packages and both scaffold fixtures pass; the actual gallery loader verifies package bytes and all previews. Zoom's complete production/provider/touch journey passes with 200 DM and 200 chained device messages. The disposable company was removed; logs/screenshots remain private under `/tmp/agentnet-skins-DfffGm`. These checks establish exact-pin compatibility; exhaustive interaction coverage and physical-phone qualification are not claimed.

The previously isolated signed Zoom touch journey passes after the concrete pending-send, navigation and mute corrections: 28 real taps using owned identities and 200-message histories. Earlier failed full runs remain below; their successful replacement evidence is not a claim that every interaction is qualified.

### Final touch-driver qualification

The duplicate [CI run 40467335202](https://github.com/misunders2d/agentnet-skins/actions/runs/40467335202) failed one Zoom phone tap when the surrounding message stack intercepted its measured center. Its original cause remains unproven; unchanged production and driver both pass the isolated 200-message journey in local Chromium 155 and CI-matching Chromium 145 / Playwright 1.58.2. The original failure remains evidence, not a passing CI run.

A separate deterministic regression reproduces a concrete driver defect: measuring the tap position before scrolling can leave the old center outside a resized button. The helper now lets native scroll/actionability settle before measuring, retaining the explicit center hit, 44px size, real tap and original deadline. The regression fails before this correction and passes afterward; a genuinely covered control still fails. Both focused geometry/mute tests pass without skips. All three actual 200-DM/200-device touch journeys pass again with the corrected helper in CI's browser: Classic 26 taps, Holonet 26, Zoom 28. Private evidence is `/tmp/agentnet-touch-geometry-fixed-ci.log`, `/tmp/agentnet-touch-all-fixed.log` and `/tmp/agentnet-zoom-touch-u0SooY`. The disposable company was removed.

This QA-only correction changes no published package, preview or application source. Retain the complete exact-pin gate above for unchanged groups. The immutable gallery tag remains `0371b53cd6174f7cb2a3d27a67c2088a19f4d62e`; subsequent QA/documentation commits do not alter its bytes.

### Earlier candidate evidence

Earlier core pin: `f73551540693945559b2ac145c72477f34547ee6`. Office and Pulp now inherit the connection, device-link/copy, device-removal and group-invitation responsiveness corrections. This pin predates the later people-list selection and group-administration work; it is not the final release candidate.

The October 27 run passes 308 unique Node checks after the normal local package generator updates Office/Pulp and the affected catalog suite passes all seven checks. Initially those two catalog cases correctly rejected stale generated overlay bytes; the other 306 checks were retained unchanged. The runtime run passes every applicable group except Zoom phone touch, which times out opening Anna’s chat after the tap. A focused reproduction then times out waiting for the mute-chip change after a complete trusted pointerdown/up/click sequence. Both failures and inspected screenshots are retained privately; neither is classified as runner noise or a pass. A bounded event trace now accompanies future touch failures. The first isolated reproduction had an invalid fixture URL because it omitted the full runner’s normalization of CLI explanatory text; the corrected reproduction is the mute failure described above.

The five real packages and both scaffolds were included. Inapplicable Classic/Zoom motion and Comic-overlay standalone journeys remain explicitly excluded from pass counts. Gallery assets are regenerated locally; no gallery release has been published. All twenty shipping appearance previews remain the previously inspected `54018a9a` captures, with their existing per-skin provenance. They do not claim current-candidate interaction coverage. Final core pin, passing touch recovery, full responsiveness qualification and any required preview refresh remain open. Private logs, profiles and QA screenshots stay outside the repository.

Zoom now reveals an admitted local send at the bottom of the currently selected conversation before storage finishes. This uses its existing one-shot scroll flag; later synchronization and retries for another chat/topic preserve the reader’s position. A rendered regression using the actual send-admission and scroll methods fails on the preceding source and passes at 390/1440 pixels with 100/1,000 rows. All 32 affected source/scroll checks and seven catalog integrity checks pass. The normal builder and local gallery generator update only Zoom’s package. This narrow correction does not resolve or waive the earlier full touch failures. Private diagnostic runs also observed a pending message not reaching its confirmed bubble and conversation reads exceeding seven seconds during fixture synchronization; the complete runtime and latency qualification remain open.

Earlier integrated core pin: `54018a9acfff3515a0723dd45965895fbf60260b`. Office/Pulp inherit the core local mutation, reminder generation and history-rendering fixes. Classic/Holonet/Zoom now project reminder creation, movement, completion and cancellation immediately, with duplicate guards, generation-conditioned writes, retained failure/retry and read-only post-write confirmation. Rendered delayed/failed/newer-generation tests pass all three skins at 390/1440 widths with 100/1,000 reminder records. Functional compatibility still does not qualify the complete responsiveness gate. The local package generator rebuilds overlays. All 20 shipping previews were refreshed from this exact pin and visually inspected at 1440/390 pixels in light/dark themes on October 27, 2026. The prior exact-pin run passed 306 Node checks and all runtime groups except one Zoom touch center-hit observation. That historical failure is retained; the later complete passing run is recorded below. No release or deployment is claimed.

The preceding d70235ad full run passed 307 static/Node checks, then failed Zoom's device-conversation center hit (covered by the bottom Activity rail) and the disposable qa-orbit mount timeout. Other runtime summary entries passed; inapplicable entries remain explicit. Those failures are retained. Zoom now uses native immediate disclosure, as Classic/Holonet already do; paused-animation controls pass at 390/1440 for all three. Reminder creation and stale-workspace error suppression now have executed coverage. Mount-phase diagnostics were added without changing the timeout. A new full exact-pin run remains required; no publication/deployment is claimed.

The full `54abbf4c` run passed 308 Node/static checks with no skips and 36 applicable runtime groups. Zoom's actual browser-provider journey failed because it waited for an empty list to have a visible box. Its failure screenshot instead shows the correct “No messages yet” DM and enabled Write action. The fixture now requires that visible enabled action and the attached timeline; the complete affected enrollment/send/file/open/reload journey passes separately. All 37 applicable runtime groups therefore have passing evidence, with the original failed run preserved and five inapplicable entries excluded. The previously failing Zoom touch and qa-orbit mount groups passed this run. Final core pin, full responsiveness coverage and refreshed/reviewed gallery previews remain required before publication.

The integrated `54018a9a` pin adds immediate profile-picture and notification preferences, preserves newer state and native consent, keeps unchanged video previews stable, and yields local feedback before codec work. The complete compatibility run passes: 308 Node checks, zero failures/skips, plus every applicable contract/lifecycle, production-loader, browser-provider, touch, motion, Comic overlay and gallery runtime group. The Classic/Zoom motion groups and Office/Pulp/qa-overlay standalone-family journeys are inapplicable and are not counted as executed passes. All five real packages and both generated scaffold fixtures pass. The preview refresh using an isolated fictional company and local package generator also complete; all 20 images were inspected. Private test screenshots and logs remain outside the repository. This pin predates the subsequent core connection/device-dialog corrections and is not the final release candidate. No release or deployment is claimed.

## Earlier v0.9.7 updater-only baseline compatibility

This collection pins AgentNet `3f9797f641a9707f3f945d35d6de6d5d810165de`.
Every manifest names v0.9.7. Classic, Holonet, Pulp and Zoom are 1.9.7;
Office is 1.7.7. The core hotfix reads its existing lightweight app endpoint
when checking the running version, so loading chat history does not block
an update check. UI, protocol, mobile and skin contracts are unchanged.
The standalone skin sources and overlay slots are unchanged; Office and Pulp
are rebuilt normally from the exact pin. Existing preview captures and their
recorded provenance are retained.

The complete final-pin, browser-enabled `npm test` passes locally on Linux
with Node 26.12.1, Go 1.26.8 and Chromium 155.0.8059.84: 306 Node checks passed,
zero failed and zero skipped. All applicable runtime suites pass for the five
skins and both disposable scaffolds: 37 passing summary entries and five
explicitly inapplicable entries. Coverage includes the pinned contract checks,
Comic journeys, actual gallery parsing and digest installation, standalone
runtime/lifecycle and production-loader journeys, actual browser Engine and
IndexedDB enrollment/sends/files/reload, touch and applicable motion. Classic
and Zoom motion and standalone-world journeys for Comic overlays remain
inapplicable, not passes. The disposable company was removed.

The normal generator produces five packages, 129 package files and 20 previews.
The pinned gallery parser lists, verifies previews and installs all five exact
digests. Compared with the v0.9.6 gallery, only the five package manifests and
three generated standalone manifest modules change their version metadata;
all executable assets, styles and previews are byte-identical. Retained
major-view visual evidence and capture provenance therefore remain applicable.
No private test logs or screenshots are committed. Physical devices, native
keyboards, live Google consent, real models and public deployment remain
separate evidence. Gallery publication remains the owner's action; v0.9.6
tags and published releases are unchanged.


## v0.9.6 topic continuation compatibility

This collection pins AgentNet `f887e2613ab05a0090a7beda6dde123dee5bd6cd`. Every manifest names
v0.9.6. Classic, Holonet, Pulp and Zoom are 1.9.6; Office is 1.7.6.
Office and Pulp are rebuilt from this exact Comic source. Their whole-topic
continuation controls retain the candidate's audience review, bounded quotation
pages, pause/resume/cancel state and private completed-location link. Comic,
Office and Pulp offer these controls; Classic, Holonet and Zoom keep their
existing standalone controls on the additive Host API v1 contract.

The complete final-pin, browser-enabled `npm test` passes locally on Linux
with Node 26.12.1, Go 1.26.8 and Chromium 155.0.8059.84: 306 Node checks passed,
zero failed and zero skipped. All applicable runtime suites pass for the five
skins and both disposable scaffolds: 37 passing summary entries and five
explicitly inapplicable entries. These cover the pinned core contract checks,
Comic journeys for overlays, gallery parsing/digest installation, standalone
runtime/lifecycle, production-loader journeys, actual browser Engine/IndexedDB
enrollment and sends/files/reload, touch and applicable motion checks.
Classic/Zoom motion and standalone-world journeys for Comic overlays are
inapplicable; they are not counted as passes. The disposable company was removed.

The normal generator produces five gallery packages, 129 package files and
20 previews. The candidate's gallery parser verifies and installs all five.
The published catalog is byte-identical to the earlier qualified preparation
on core `f3cc7bc94acf915d77c3621e16d9232049bd0ca5`; major-view visual evidence
from those identical package bytes is retained. Existing gallery previews keep
their recorded capture revision below. No new test evidence or screenshots are
published with this change. Physical devices, native keyboards, live Google
consent, real models and public deployment remain separate evidence.

An earlier preparation completed its 306 Node checks, then stopped before
runtime because inherited GOROOT selected Go 1.27.3 sources with the Go 1.26.8
executable. The mismatch was removed from the test environment. Its resumed
runtime passed, and the entire final-pin pipeline above subsequently passed
with that corrected environment. The failed attempt remains in private logs.
Gallery publication is pending the owner's release.

## v0.9.5 historical-device hook correction

[Gallery v2026.10.23.3](https://github.com/misunders2d/agentnet-skins/releases/tag/v2026.10.23.3)
was published October 23, 2026 at 16:25:56 UTC from
`c3a82940f1821f17aea8d09d048dc405bc6a51c3`. Unauthenticated verification through
the tagged v0.9.5 gallery parser passes all five packages, 129 files and 20 previews
across 151 HTTPS requests. This documentation update changes no published bytes.

This collection pins AgentNet `aaa4ff1d4963509c3ee12b8f46c931d21498ec87`.
Every manifest names v0.9.5. Classic, Holonet, Pulp and Zoom are 1.9.5;
Office is 1.7.5. Only version/pin/package metadata changes from the published
v0.9.4 collection. Generated standalone manifest modules change the version
string only. All other published executable assets, styles and previews are
byte-identical; the shared UI, protocol, envelope and skin contract trees are
also identical. The native hook correction changes no GUI contract.

Complete final-pin `npm test` [CI39983304890](https://github.com/misunders2d/agentnet-skins/actions/runs/39983304890)
passed at this gallery source. Root's fresh browser-enabled Node run passes
306/306, zero skips; the initial run without Chromium retains its 160 passes and
23 explicit skips. The duplicate tag-triggered run39984752902 was cancelled after
the identical-source branch gate passed. Existing capture provenance and physical
device limits below remain unchanged.


## Historical v0.9.4 focused chat recovery

[Gallery v2026.10.23.2](https://github.com/misunders2d/agentnet-skins/releases/tag/v2026.10.23.2)
was published October 23, 2026 at 15:28:20 UTC from published
`135ab451a49476c7e51079d4dae2ae4f9ccfa9b8`. The complete matching collection
[CI gate39975393352](https://github.com/misunders2d/agentnet-skins/actions/runs/39975393352)
passed against the final core pin. Unauthenticated public verification through the
actual v0.9.4 gallery parser passed all five packages, 129 package files and
20 previews across151 HTTPS requests. This documentation update changes no
published package, preview or tag.

This collection pins AgentNet `83376cbc9b70d71ee2c78047a660dab930b3a1f7`. Every manifest names v0.9.4. Classic, Holonet, Pulp and Zoom are1.9.4; Office is1.7.4. Source fixes preserve exact ordinary Reply ancestry, selected running attempts, text/files and retry identity. The standalone Reply gesture deliberately retargets an existing draft and clears New topic; removing the derived agent restores an ordinary reply. Handling refusals are visible rather than presented as success.

Complete local qualification at the immutable `c29cddfc41bbd8cbcad3f5b381a158656295a9c5` pin passed306 Node checks, with zero failures or skips. All five package contracts, Office/Pulp's complete Comic journeys, published-gallery parser acceptance and standalone/overlay scaffolds passed. Classic, Holonet and the standalone scaffold passed runtime, lifecycle, browser-provider, responsive, touch and applicable motion journeys. Zoom's browser, contract, lifecycle and touch passed. Its single browser-provider failure was a strict locator encountering both navigation layers during restore. The existing readiness wait now selects the sole layer; deterministic RED/GREEN and a fresh real browser-provider journey pass with exact device offer/person/key, single approval, sends/files and IndexedDB reload assertions retained. Original failures are kept. Inapplicable motion/world families are not counted as executed passes.

The final core pin changes native harness-hook visibility and its regression/docs after that qualification. Its final test-only update isolates synthetic rows from daemon writes without changing production bytes. `internal/ui`, `internal/protocol`, `internal/envelope`, `docs/UI_SKINS.md` and `docs/HOST_API_ROUTES.md` are byte-identical between the two pins. Every package was rebuilt at the final pin; all published file hashes and catalog digests match the qualified bytes, and the complete collection static check passes. This retains runtime evidence for unchanged UI/contract code instead of repeating unrelated suites.

The twenty appearance previews retain the recorded v0.9.3 capture revision below; no new physical-device capture is claimed. Tests use disposable fictional companies, real local TLS Hub/native and browser providers, and controlled synthetic responses where explicitly recorded. They do not qualify arbitrary third-party skins, physical phones, real provider accounts or public deployment.

## Historical v0.9.3 qualification

[Gallery v2026.10.23.1](https://github.com/misunders2d/agentnet-skins/releases/tag/v2026.10.23.1) was published October 23, 2026 at 07:50:19 UTC from immutable `5a12224bbc212db800459a40b8d16d6312f5d618`. Unauthenticated verification through the published core parser passes all 5 packages, 129 package files and 20 previews across 151 HTTPS requests. The app release is [v0.9.3](https://github.com/misunders2d/agentnet/releases/tag/v0.9.3).

The v0.9.3 collection pins AgentNet `3f5bbc4362e1ee6345c676e9000ee742668c64ad`. All five manifests name v0.9.3. Classic, Holonet, Pulp and Zoom are 1.9.3; Office is 1.7.3. Overlays are rebuilt from that immutable archive.

The final pin has byte-identical host contracts, shared UI and static inputs to the qualified `76da6ed8` archive. Only Android host, test, CI and documentation changes follow it. All five rebuilt package digests are checked against that qualification; complete retained runtime checks and actual preview capture remain separate from final-pin static/parser checks.

All twenty current wide/phone light/dark previews were captured through the production loader on `76da6ed826004067e82ed2b639022760a99de587`, then visually inspected. Source and published preview hashes match. The final core correction keeps selected topics visible on small screens, places storage failures beside their action controls, and explains unavailable scheduling in its disabled menu item. Office and Pulp were rebuilt and passed both their generic contract checks and complete Comic journeys on this exact archive. All five packages pass static and actual candidate gallery-parser validation. Classic, Holonet and Zoom have byte-identical package digests to the already qualified collection, so their complete unchanged results remain valid.

The complete local gate accounts for305 Node checks:304 retained passes plus the affected Zoom refresh check passing after its isolated VM fixture supplied the current captured-view binding and numeric navigation generation. The original failed run is retained. Every package and published-gallery acceptance passed, including Office/Pulp's Comic journeys and temporary standalone/overlay scaffolds. Classic, Holonet and the standalone scaffold passed their complete runtime, lifecycle, browser-provider, responsive, touch and applicable motion journeys. Zoom's contract, lifecycle and touch passed; its two failed browser selections were rerun after correcting test preconditions. The cold-start probe now guarantees a fresh document rather than same-document fragment navigation; the reload readiness check accepts the correctly restored chat before explicitly navigating Everyone. Exact targets, all original15/20second bounds, signed five-device roster/host-key proofs, files and IndexedDB reload assertions remain. Those final Zoom browser/provider selections passed40.677s/12.751s. No skin production change was needed for these final fixture repairs.

Focused product corrections cover actionable storage failures and exact retained-row retry, ordinary tagged clarification ancestry, captured Back routing, pending/former-member group projection, superseded accepted/declined invitations, Outbox names/wrapping, and current-visit navigation. The prior Zoom390 read-ACK comparison mixed two watcher lifetimes; its correction retains dispatch-time visit/token/visibility proof and never-visible unread negatives. Original failed evidence is retained; no product read permission was broadened. Physical-device, real provider-account, public-release and relay observations are separate. Skipped or inapplicable suites are not passes.

Historical v0.9.2 qualification follows.

The v0.9.2 collection pins AgentNet `628f30dbcbaff103a6edff6657a03dd2b1efbe7e`. All five manifests name v0.9.2; overlays are rebuilt from its Comic kit. [Complete integrated CI39749602975](https://github.com/misunders2d/agentnet-skins/actions/runs/39749602975) passes on collection source `45ba32c68270e04b552d8d328b66788ca5ee1216`: 158 Node checks passed, 20 optional rendered checks skipped, 178 total and zero failed. Every applicable package, gallery, runtime, responsive, motion, lifecycle and world journey passes for Classic, Holonet, Zoom, Office, Pulp and the standalone/overlay scaffolds. Actual browser Engine/IndexedDB enrollment, sends/files and reload pass for Classic, Holonet, Zoom and the standalone scaffold. Skipped optional and inapplicable checks are not passes. No physical-device or live Google acceptance is claimed.

Earlier final-pin CI39744986088 exposed person-card navigation waiting for an unsynced latest message in Classic and Zoom. A deterministic rendered RED reproduced the missing-message status in both skins at 1280 and 390 pixels, while Holonet passed. Person cards now use their existing Main-chat routes; exact notification-message and Retry routes are unchanged. Classic also reopens its same chat through the existing loader after returning to Chats, preserving its phone pane. The focused regression passes 15/15 with no skips, keeping original draft/File and exact-notification negatives. A first re-entry fixture attempt tried a hidden phone rail; it is retained as a fixture mistake, not product evidence. All twenty previews were regenerated on the exact core pin; all eight affected Classic/Zoom previews were regenerated again after these corrections and inspected. The earlier complete local run on production-identical core38309818 is historical evidence. The image-modal test waits for the close event to detach the dialog before checking its original focus-return assertion; a hidden native dialog can precede its close handler.

Historical v0.9.1 qualification follows.

Holonet baseline: [misunders2d/agentnet v0.8.1](https://github.com/misunders2d/agentnet/tree/daddab38d229f695936a6d975702668b381f3135), commit `daddab38d229f695936a6d975702668b381f3135`. Classic and Zoom: commit `b9c2a6e78be1d34f38f737517a7a5b0fe53a83b6`. All Apache-2.0.

The qualified v0.9.1 core pin is [`d5318cd92ccd48ebdc5caf771c409b2beb0104b4`](https://github.com/misunders2d/agentnet/tree/d5318cd92ccd48ebdc5caf771c409b2beb0104b4); `upstream.json` and all five source manifests target v0.9.1. [Complete collection CI39491173106](https://github.com/misunders2d/agentnet-skins/actions/runs/39491173106) passes on collection source [`43a4b86a24e884e4374962c57325308ef2aceff7`](https://github.com/misunders2d/agentnet-skins/tree/43a4b86a24e884e4374962c57325308ef2aceff7): 178 Node checks total, 158 passed, 20 optional rendered checks skipped and zero failed. The Node stage took 48.517 seconds; the complete npm-test step took 694 seconds. Every applicable backend journey passes for Classic, Holonet, Zoom, Office, Pulp and the standalone/overlay scaffolds (`qa-orbit`, `qa-overlay`). The production gallery loader verifies all five published-directory packages and previews. Classic/Zoom motion and standalone world journeys for Comic overlays are inapplicable, not passes. The log reports disposable company removal; physical devices, live provider authority and deployment remain separate observations. Gallery publication remains pending.

Separately, explicit local Node coverage passed 274/274 checks with zero skips on production-identical `771e738ee5b8d097cf342e375659992d10ecf80b`. That local complete collection attempt recorded one Classic browser failure of the combined restored-ask text/assistant predicate after leaving and reopening a chat. Its cause remains unproven; no fixture or product patch was made for it. The current exact-pin complete CI passes Classic’s unchanged browser journey. The local failure remains retained evidence, not a claimed repair or a reason to count CI skips as executed.

All twenty current light/dark desktop/phone previews were regenerated and inspected through the production loader at `771e738ee5b8d097cf342e375659992d10ecf80b`, using the disposable fictional Brightwater Ceramics company. This is their actual capture revision. The final `d5318cd92ccd48ebdc5caf771c409b2beb0104b4` pin has unchanged production inputs; its intervening changes concern qualification fixtures, workflow and documentation. Preview capture and final-pin testing are separate evidence, and neither proves physical-phone behavior.

Classic, Holonet and Zoom retain concrete harness/device labels, immutable direct-agent bindings and exact uncertain-send recovery. Their shared `schedule.mjs`, `schedule-model.mjs`, `schedule-saves.mjs` and `v33.css` implement the dedicated Outbox for Scheduled, Drafts and Reminders, preserving draft File objects and exact destinations. Notification landing reuses exact cached targets and bounded Retry. Existing views display moved/merged direct-topic originals; organization controls remain in Comic and the CLI. Office and Pulp inherit the pinned Comic implementation when rebuilt. The qualification record above covers the applicable collection journeys; physical-device and live-provider observations remain separate.

Historical v0.9.0 qualification: the verification candidate was [`6bd64377db879e7e61596cd7f084bcda080a1034`](https://github.com/misunders2d/agentnet/tree/6bd64377db879e7e61596cd7f084bcda080a1034). That test checkout was a fresh archive of the immutable commit, not a working-tree snapshot. All five manifests at that revision named v0.9.0. All five gallery packages and both standalone/overlay scaffolds pass their applicable complete runtime journeys; the production gallery loader verifies previews and installs the exact digests. The retained exact-pin static run passes all 235 checks with no failures or skips. All 20 desktop/phone light/dark previews were regenerated on this pin and inspected. Earlier attempts recorded SQLite BUSY during Zoom's native device-link bootstrap and a phone video-navigation visibility timeout. The exact diagnostic-enabled phone leaf subsequently passes, and the unchanged complete runtime stage passes in 600.69 seconds under passive OS lock/log observation. Neither failure's cause is established or claimed repaired/flaky. The observer identifies sampled same-daemon writer occupancy exceeding five seconds, but cannot name its transaction or establish the historical failure's mechanism; no product, fixture, retry, timeout or assertion change was made. Classic/Zoom motion without action-linked animation is not applicable, not a pass; overlays use Comic journeys rather than Classic-family world journeys. These checks do not prove native model/provider authority, physical-phone preservation or production deployment. Publication was a separate operation from that qualification.

In the v0.9.0 source record, Classic, Zoom and Holonet also vendor the candidate's canonical `internal/ui/skins/shared/{schedule,schedule-model}.mjs` and `v33.css` block, including separate accessible local date/time fields and preservation of an open schedule edit across host pushes. Their ordinary group Shared links controls reuse the existing member header/details dialog and captured host/workspace CAS; Office and Pulp inherit Comic's candidate implementation. The standalone additions also retain AgentNet's shared visibility, activity, unread Review, topic and video helpers; Holonet retains its routing and focus adapters. Earlier working-tree runs and historical v32/v33 previews did not qualify that v0.9.0 candidate.

Shared links opened from phone conversation details wait until that dialog's close handlers finish before reusing its modal. The rendered collection contract journey exercises this handoff, editable fields and viewport bounds for Classic, Zoom and Holonet under strict CSP; it does not assert copied source text.

Zoom's phone unread-return geometry uses the rendered canonical message IDs, independently of markers installed later by the visibility watcher. A controlled deferred-header-sync browser run exposed the old measurement race without changing production code; the corrected measurement retains the exact-ACK, anchored-scroll and unseen-tail checks.

| Local source | Pinned upstream source | Changes |
| --- | --- | --- |
| `skins/classic/src/*` | `internal/ui/static/skins/classic/` at [`b9c2a6e78be1d34f38f737517a7a5b0fe53a83b6`](https://github.com/misunders2d/agentnet/tree/b9c2a6e78be1d34f38f737517a7a5b0fe53a83b6) (the embedded package, built from `internal/ui/skins/classic/src/`, `internal/ui/skins/shared/` and `internal/ui/static/{pictures,optimistic}.mjs`) | Moved for AgentNet v0.8.25, which keeps only Comic built in. Contract fixes: manifest identity instead of undocumented `host.skin` (`skinKey`, `ownSkin`); CSS classes `proposal-text`, `copy-link`, `wrap-anywhere` replace four CSP-forbidden `style` attributes; the settings `close` listener ends with unmount; `skin.json` adds `"agentnet": "v0.8.25"`. Fixes for this collection's journeys: an opened file keeps its Download link across a redraw (as Holonet); dark accent `#1f7a71` for 4.5:1 text; 44px phone Send; a pending jump to a loading message is cancelled when the person writes or reopens the conversation; no list draw before the first overview. At the original move, other bytes were unchanged; subsequent candidate updates are described above. `manifest.mjs` is generated by the build. See each skin's README |
| `tests/contract.cjs` | `internal/ui/testdata/skin_contract_check.cjs` (v0.8.1) | Resolve host assets from pinned test checkout; scaffold-family journey; synthetic company DM notification target; no machine-specific browser path; sent texts unique per run (the Zoom journey was removed with Zoom on 2026-12-20) |
| `tests/lifecycle.cjs` | `internal/ui/testdata/classic_contract_check.cjs` (v0.8.1) | Dynamic package/manifest identity; absent optional capabilities; two-membership draft journey; portable paths; documented members of the pinned contract (`appCheckUpdate`, absent `gallery`/`android`/`onBack`), undocumented `host.skin` fails (the Zoom adapter was removed with Zoom on 2026-12-20) |
| `tests/browser.cjs`, `tests/browser-provider.cjs` | Original | Classic-family interaction adapter; measurements collected so one run names every failing check (the Zoom steps, after `internal/ui/testdata/zoom_package_journey.cjs`, were removed with Zoom on 2026-12-20) |
| `scripts/test.mjs` runs the pin's `internal/ui/testdata/skin_contract_check.cjs`; `tests/gallery-acceptance.mjs` imports the pin's `internal/ui/static/skin-gallery.mjs` and `local-skins.mjs` | Pinned checkout, unmodified | Run from the ignored test checkout, never copied |
| Overlay skins (`skins/<id>/overlay/`) | The pin's Comic kit, `internal/ui/web/src/skin/`, and its build `internal/ui/web/build.sh` | `new-skin` copies the kit's slots (not its README) and names the new skin in `brand.tsx`; builds run the pinned build script unmodified |
| `skins/pulp/overlay/` | The pin's Comic kit slots (`internal/ui/web/src/skin/`) | Pulp's own theme, brand, costumed avatars, send button, chapter card and case; fonts Libre Franklin, Bitter and Alfa Slab One (from the Fontsource packages 5.x; SIL OFL 1.1, licenses in `overlay/fonts/`) |
| Test fixture | `internal/ui/testdata/company_world.sh`, `company_seed.sh` | Fetched from exact pinned revision in ignored cache; wrapper installs packages only in disposable homes; URL parser strips fixture CLI explanatory text |

Shared collection tools, browser journeys and documentation are original additions. Historical, until Holonet's removal on 2026-12-20: its cockpit layout, console styling, `signal.svg` and `skin-motion.mjs` were original additions. Topic/conversation acquisition uses a cancellable decorative instrument sweep; dialog openings use split shutters. Controls and content remain usable immediately. Reduced motion skips both effects, and native closing/unmount cancels them. The SVG is geometric artwork, not a franchise logo. No external font/image asset is loaded. Existing Classic app-icon asset was not copied.

`qr.mjs` retains Paul Miller’s 2023 copyright and `MIT OR Apache-2.0` notice. This distribution selects Apache-2.0. Classic’s `link-text.mjs` bundles the marked Markdown lexer (MIT, Copyright (c) 2018+ MarkedJS and 2011-2018 Christopher Jeffrey) with Markdown’s licence (Copyright © 2004 John Gruber); both texts stay at the end of the file. Overlay packages are built from AgentNet’s Comic and bundle npm packages whose licences the build writes to `dist/<id>.LICENSES.txt`. Playwright is a development dependency under its upstream Apache-2.0 license, not bundled in packages.

Historical (Holonet, removed 2026-12-20). Design references only: the official [Imperial Security Bureau control center](https://www.starwars.com/databank/imperial-security-bureau-control-center) and [Millennium Falcon cockpit experience](https://www.starwars.com/news/7-things-we-learned-inside-the-millennium-falcon-experience) informed luminous structural ribs, industrial framing and physical control proportions. Reference photographs are not copied, bundled or published.

Builds generate `manifest.mjs` from each standalone skin’s manifest, an overlay’s complete manifest, and a checksum inventory outside the package. `published/` is generated by `npm run publish` from the build and each skin’s `gallery.json` and previews. Generated build output, test checkout, synthetic homes, keys, logs and test screenshots are ignored and not part of source publication. Gallery previews are rendered by `scripts/previews.mjs` with an invented company (Brightwater Ceramics).
