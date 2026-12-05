# Holonet

A Star Wars-inspired AgentNet comms console, using original artwork and system fonts. Horizontal command navigation, a topic console, a framed transmission port, a composer command dock and a readable crew panel make the cockpit composition distinct. Gunmetal/ivory surfaces, red structural lights and amber instruments use original CSS and SVG. Light mode uses a warm pale instrument-panel palette.

Topic/conversation changes trigger a brief acquisition sweep. Settings/details/crew open through decorative split shutters. Both effects are interruptible; content, keyboard focus and drafts remain immediately available. Reduced motion opens stable content without animation. Empty crew consoles collapse rather than inventing participants.

Complete Classic-derived interface, not a chat demo: people and groups, agents, topics, activity/decisions, profile/devices, notification preferences, file previews/downloads, settings, optional project-space/setup controls and guarded native-app actions. Effects remain AgentNet’s authority; unavailable capabilities are omitted or explained. Host fallback handles workspace administration and destinations the skin does not take.

## Preview

The four images below were regenerated and inspected through the production loader on AgentNet v0.9.7 at [`3374c1c812499100d3cc9b8dedfdda1bb40892b8`](https://github.com/misunders2d/agentnet/tree/3374c1c812499100d3cc9b8dedfdda1bb40892b8), using the disposable fictional Brightwater Ceramics company. They show desktop 1440 × 1000 and phone 390 × 844 in light/dark themes. Phone screenshots use Chromium viewport emulation; physical-phone behavior remains separate.

The current candidate targets AgentNet v0.9.7 at [`3374c1c812499100d3cc9b8dedfdda1bb40892b8`](https://github.com/misunders2d/agentnet/tree/3374c1c812499100d3cc9b8dedfdda1bb40892b8). Exact-pin compatibility passes all 318 source/browser checks and 37 applicable runtime groups; this candidate is not published. [PROVENANCE.md](../../PROVENANCE.md) records retained and repeated checks, original failures and evidence limits.

| Desktop dark | Desktop light |
| --- | --- |
| ![Holonet dark desktop: the framed transmission display in a conversation with the fictional Tomasz Reyes](previews/desktop-dark.png) | ![Holonet light desktop: the framed transmission display in a conversation with the fictional Tomasz Reyes](previews/desktop-light.png) |

| Mobile dark | Mobile light |
| --- | --- |
| ![Holonet dark phone viewport: a conversation with the fictional Tomasz Reyes](previews/mobile-dark.png) | ![Holonet light phone viewport: a conversation with the fictional Tomasz Reyes](previews/mobile-light.png) |

[Watch the topic sweep and split-shutter transitions](previews/transitions.mp4) — captured earlier from the running skin on AgentNet v0.8.1, with no animation delaying interaction. Reduced-motion mode skips these effects. The video is not part of the in-app gallery.

Build: `node scripts/build.mjs holonet` from repository root. Install/import `dist/holonet/` as described in the [main README](../../README.md).

Targets Host API v1; `"agentnet": "v0.9.3"`, targeting the v0.9.3 candidate pinned in `upstream.json`. No code, images or imports require a sibling skin, CDN or external network service. System follows the device: light when the device is light, dark otherwise; explicit Light and Dark choices override it. Unsent drafts are namespaced by manifest identity and workspace; staged files are retired after reconnect rather than replayed.

## v0.8.26 usability corrections

From the owner's review ("can't reach settings", "can't even enter the message mode") and a rendered review of every flow, desktop and phone:

- A labelled **Settings** item (gear) sits beside **You** in the navigation, desktop and phone; Settings opens Appearance (theme and the skin to switch to), You opens your profile. Settings was only reachable through the You avatar.
- At 1150px and narrower the five commands stack icon over label, so You and Settings no longer fall off the header (around 800px wide You was cut off).
- Mute works as in Classic: whenever this device has alerts, groups included, as Mute chat / Unmute chat (it showed only with device alerts on, for person DMs).
- Reminders can be set on your own messages too, as in Classic.
- Long links in messages are shortened and clickable, as in Classic (the same `link-text.mjs`; short links stay text there too).
- Asking an agent this device runs no longer fails with "Reply receiver has no eligible original recipient copy": a local job gets no default reply receiver (there is no request copy to bind it to, and its answer comes back in the conversation anyway); a receiver you choose is still sent and checked.
- Choosing an assistant from the @ list keeps what you typed bound to it, so one Send asks it (it used to answer "You started this text for someone else").
- After an ask the composer writes to the conversation again, as Comic does. A failed ask restores its assistant with the text, but never over a newer choice; Retry asks the assistant it was written for, and its pending message says which.
- The @ Mention row is shown only for agents that can still be asked (not ended or declined ones).
- New topic shows as the chosen topic button, and the To line says "starts a new topic" until you send or pick another topic.
- Opening a chat whose newest item is an event line (an agent invited or removed) no longer throws.
- Conversation details holds the chat's Mute (and, for a DM with a person, Project space) too, since a phone hides the header chips.
- Closing the Project space and opening it again in the same chat shows it again (it stayed empty).
- On a phone or any touch screen, message actions, list-heading actions, settings tabs and close, topic buttons and Back are at least 44px to tap.

## 2026-12-04 design review corrections

From three independent design reviews, rendered at 390 and 1440px, light and dark.

- **Type floor.** Body text is 16px. Readable secondary text (hints, labels, chips, captions) is at least 14px; 13px is kept only for timestamps and count badges, which use tabular figures. Messages wrap near 68 characters.
- **Targets.** On a touch screen (coarse pointer) every control is at least 44×44px; with a mouse at least 32px tall; never under 24px. The file picker is a styled button.
- **Phone message actions.** On a touch screen there is no "⋯" beside each message. Hold a message (200ms, as in Comic) or long-press for the context menu to open its actions, which include Copy text. The actions button is still in the tab order for keyboards and screen readers, and shows when it has focus. An open menu closes on Escape, on a press outside it, or when focus moves (the composer included).
- **Desktop calm.** With a mouse, routine actions under a message (Reply, Make a topic, Remind me…, Details, the actions menu, add a reaction) appear on hover or keyboard focus.
- **Contrast.** Input, chip and composer borders use a 3:1 line colour; placeholders use the muted ink. The search box keeps its focus ring.
- **Names.** Delivery lines name the person or device ("Delivered to Pixel"), not its raw address.
- **Settings on a phone.** The interface switch wraps instead of overflowing 390px; its buttons are 44px.
- **Edits.** An edit whose delivery to the agent could not be confirmed says "Couldn’t confirm whether the agent received the edit" (MEL-894).
- **Light and System.** Light muted and accent text were darkened to pass 4.5:1 on every Holonet surface; the console keeps its backgrounds. System now follows the device (light when the device is light).
- **Phone navigation.** On a phone's lists the console is a three-column grid with readable 14px labels. In a conversation it folds to one row of 44px icons, with each label kept as its accessible name, and the wordmark steps aside so messages keep room above the keyboard. Decorative captions are hidden on a phone.
