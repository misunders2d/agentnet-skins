# Host API v1 conformance

The AgentNet v0.11.8 [UI_SKINS.md contract](https://github.com/misunders2d/agentnet/blob/5d02bcb90fc90a269dcbe9730dda5cc5ec6f26f5/docs/UI_SKINS.md) defines Host API behavior.

| Requirement | Implementation / shared evidence |
| --- | --- |
| Manifest API/identity, declared files, reserved names, safe paths, sizes | Shared build/check; negative manifest cases; actual installed/local importer |
| `mount(root, host)`, `unmount(root)`; own root only | Runtime checker mounts snapshotted package bytes at unrelated paths; A/B/A; empty root; no outside mutations |
| Transport through captured `host.api`, `listen`, `stage`, `file` | Runtime checker traps direct fetch/API/events/private globals; source lint rejects polling; native send and downloaded-byte journeys |
| Notifications | Required `onOpen` takes channel/conversation, opts into message/review; exact production message routing; untaken kinds remain host fallback |
| Draft/host integrity | Isolated two-host A/B/A drafts with identical conversation IDs, pending send across remount, reconnect retains text/retire staged files, no replay |
| Teardown | Unsubscribe streams/catalog; AbortController listeners; timers/object URLs cleaned; runtime listener and outside-DOM checks |
| Optional native clipboard/app/project space | Retained reference guards and captured callbacks; absent/rejected optional methods, app replacement cancel/confirm and partial-status merge, update preparation and native text paste exercised; unavailable controls explained/omitted; native OS/live provider behavior separate |
| Features/capabilities | Complete reference implementation; real sends/files, topics Done/Reopen, people/agents/activity/settings; core returns available actions |
| Responsive/accessibility | 1440/390, light/dark, keyboard-sized viewport with visible messages, readable composer and 44px send target, reduced motion, measured semantic contrast, settings focus containment, wrapping/root overflow, screenshots per major view |
| Message formatting (Classic, Holonet, Zoom, QA Orbit) | Right-click Formatting submenu, shortcuts, touch Formatting control, link URL and Apply link, and keyboard/tap spoiler reveal. The production-loader journey checks sent and edited text, collapsed previews, quotes and search. It measures local feedback with a 1.1 s bound and holds write responses to check draft, selection and retry behavior. |
| Long-press through live chat updates (MEL-900) | Keep the rendered row by message ID in the same host and conversation view, following Telegram Web A at `f67a4087` (`src/components/middle/MessageListContent.tsx:419–430`). Chromium drives a real touch press in Classic, Holonet and Zoom while the host pushes a message. The body and video stay connected, and the actions stay open on release. The earlier Classic build drops the body. Changing chats with a reused ID cancels the old hold. Reordering keeps the editor focused, and a changed attempt gets a fresh Reply callback. |
| Copy a message link (MEL-895) | Follow Telegram Desktop `a8de5f9` and Android `7606ec2`. Reuse the standalone Formatting popover, the message hold recognizer and the native clipboard. The Chromium touch fixture opens the two link actions by right-click and long-press, checks the full copied URL, and verifies that the message menu lists the two visible links without the concealed spoiler link. |
| Move one message to a topic (MEL-910) | Zulip `fa5ef2afcc6d` opens the topic picker from a single message. Reuse the standalone dialog and the Host API's topic organization preview and apply. The Chromium touch fixture verifies 44 px menu rows, the New topic option, one exact existing destination, and retrying the same review after a refusal. |
| Action-linked motion | Actual production-loader assertions: repeat selection cancels its prior sweep; dialog close/reopen preserves new shutters; reduced motion skips effects; drafts/topic focus survive; crew closes/restores across resize; unmount while open cancels live animations |
| AgentNet’s own contract check | `internal/ui/testdata/skin_contract_check.cjs` of the pin, for every package against the pinned demo daemon (`agentnet ui --demo`): private globals, direct `/api`/`/events`, undeclared files, DOM writes outside the root, listeners left after unmount, errors, A/B/A; AgentNet’s Classic and Zoom journeys for those ids, its Comic journey for overlays |
| Gallery | `published/` recomputed in `npm run check`; the pinned AgentNet’s `skin-gallery.mjs` and `local-skins.mjs` read it as the latest release, verify every file and preview and install each package whose id the pin does not reserve |
| Trusted escape | Production host switcher outside skin; browser-local import/trust; Switch to Comic |
| File safety | Reference magic-byte picture checks, direction-aware `host.file`; never inline-execute HTML/SVG; actual download bytes verified during delayed host.file + topic rerender |

Package bounds: at most 32 packages; 32 declared assets per package, 4 MiB each, 16 MiB per package, 64 MiB catalog/browser storage. Do not set `builtin` or `digest`: the host computes trust/digests. Unix installs need owner-only writable directories/files and no symlinks.

Size every main frame from root with `height:100%`, not viewport-height units. The host positions its bar above the root. Popups stay inside root; bottom sheets read `--an-keyboard`/`--an-viewport-h`, never set them. Text from people/messages is rendered as text nodes. Opening a setting, notification or imported package must never silently approve or send.

Receipts prove custody/delivery/quarantine/expiry, never task completion. Execution/authority comes from core views and local grants. Keep identity/key warnings, browser restrictions, explicit Drive plaintext consent, app replacement confirmation and optional-method rejection handling.

## Evidence limits

Tests use captured Host API v1 adapters, a real pinned native provider/loader and an actual enrolled browser Engine/IndexedDB provider in a disposable local company. Interaction adapters exist for the Classic family (Holonet, Classic, standalone scaffolds) and Zoom; overlays keep Comic’s interface and run AgentNet’s Comic journey. A different layout needs its own adapter rather than a superficial pass; action-linked motion checks apply to Holonet’s motion only and are reported as not applicable elsewhere. Chromium viewport emulation is not a physical Android/iOS keyboard test. No live Google account/consent, real model, remote relay deployment or macOS/Windows runtime is claimed. Full-trust skins are never certified safe merely because tests pass.

Tests keep screenshots/results private; CI intentionally uploads none. Gallery publication additionally requires current screenshots of the real rendered implementation, with desktop/mobile and supported-theme coverage using synthetic content. Inspect images for private data, URLs and readability; record the tested revision and refresh after visible changes. Mockups are not implementation evidence, and a preview does not replace passing tests. Authors review privacy and permissions for depicted content; maintainers review gallery inclusion. Logs, keys and fixture data stay private. See the [PR checklist](../.github/pull_request_template.md).

A skin should offer a distinct layout, interaction or playful experience. A recolor/corner change is a theme variant. Compatibility tests do not establish visual design acceptance.
