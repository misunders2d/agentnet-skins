# Pulp

A 1990s crime film's colours on a messenger you can read all day, on
AgentNet's own interface. Pulp is an **overlay skin**: it is Comic, AgentNet's
default skin, with its own skin layer (`overlay/`), so it has every Comic
feature (chats, topics, agents, approvals, files, people, settings,
workspaces) and picks up Comic's fixes whenever it is rebuilt.

- **The masthead.** The chat list's title is fat yellow lettering on a red
  band; the open tab is a yellow card on a black rail.
- **Chapters.** Every topic opens with a black title card ("Chapter one").
- **The case.** A request that needs your OK arrives as a black case with gold
  light under its lid. What it says inside is plain ink on paper; Allow once,
  Decline and the other actions are AgentNet's own, always shown.
- **The cast.** Agents are AgentNet's robot in one of five costumes (curls
  and sideburns; long centre-parted hair combed back to the collar; a black bob; a shaved head with a
  bandage; a crew cut and a boxing glove), chosen from the agent's key, so
  each agent always wears the same one. Moods (working, waiting, done,
  asleep) stay as in Comic.
- **One job for each colour.** Yellow is what you can press or what waits for
  you, red is the masthead, the unread count and danger, teal is an agent,
  plum is a guest.
- **Readable first.** Messages, lists and forms are plain text in Libre
  Franklin (messages 16px, labels at least 14px, times 13px). Text keeps at
  least 4.5:1 on its surface in both themes, and the edges of fields and
  buttons at least 3:1. Pulp dropped its typewriter face, tilted stamp, heavy
  outlines and offset shadows in 1.15.0 (owner decision, 2026-12-24).
- **Three faces, on purpose.** Libre Franklin for everything you read, Bitter
  for names and headlines, and Alfa Slab One for the masthead, screen titles
  and chapter titles only.
- **Day and night.** Ink on paper, or black, yellow and red.

## Previews

These four previews were rendered and inspected through the production loader on AgentNet v0.11.40 at [`48c174726c4e`](https://github.com/misunders2d/agentnet/tree/48c174726c4ef93e341033aff4cafc051f2221c5), using the fictional Brightwater Ceramics company, at 1440 × 1000 and 390 × 844 in Chromium.

| Desktop, day | Desktop, night |
| --- | --- |
| ![Pulp on a desktop, day](previews/desktop-light.png) | ![Pulp on a desktop, night](previews/desktop-dark.png) |

| Phone, day | Phone, night |
| --- | --- |
| ![Pulp on a phone, day](previews/mobile-light.png) | ![Pulp on a phone, night](previews/mobile-dark.png) |

This overlay targets Host API v1 and is rebuilt from the Comic source pinned in `upstream.json`.

## What is in the overlay

| File | Replaces Comic's |
| --- | --- |
| `theme.css` | Colours, fonts, corners and the part styles (masthead, rail, attention card) plus Pulp's own pieces (send button, chapter card, case) |
| `document.css`, `fonts/` | Libre Franklin and Bitter, both with Cyrillic, and Alfa Slab One (Latin; Cyrillic titles fall to Bitter); SIL Open Font License, licenses in `fonts/` |
| `brand.tsx` | Name, Settings line, the paperback mark, storage under `pulp.` |
| `Avatar.tsx` | The costumed robots |
| `SendButton.tsx` | The send button |
| `TopicIntro.tsx` | The chapter card |
| `RequestFrame.tsx` | The case |

## Inspiration and limits

Inspired by pulp-era paperbacks, diners and 1990s crime films in general. It
uses no film title, logo, poster layout, dialogue, character names or actor
likeness; costumes are generic hair, clothes and one prop on AgentNet's own
robot.

## License

Apache-2.0, like AgentNet's Comic it builds on. Fonts: SIL Open Font License
1.1 (see `overlay/fonts/LICENSE-*.txt`).
