// Pulp's identity (Comic kit slot, skin/README.md): a 1990s crime
// film's poster and dime novel over AgentNet's own interface.

export const skin = {
  id: "pulp",
  name: "Pulp",
  blurb: "A crime film’s poster: slab titles, topics as title cards, requests in a glowing case, agents in costume.",
  storage: "pulp",
  themeKey: "pulp.theme",
};

/** Headings the skin may word its own way; actions keep AgentNet's words. */
export const words = {
  chats: "Chats",
};

/** A paperback cover: mustard stock, a red title band, press-black ink. */
export function Mark() {
  return (
    <svg viewBox="0 0 44 44" className="size-11 shrink-0" aria-hidden="true">
      <rect x="6" y="2" width="32" height="40" rx="2" fill="#E8B53C" stroke="#1C1814" strokeWidth="2" />
      <rect x="6" y="2" width="32" height="11" fill="#B3261E" stroke="#1C1814" strokeWidth="2" />
      <path d="M11 20h22M11 25h22M11 30h14" stroke="#1C1814" strokeWidth="2" strokeDasharray="1.5 2.5" strokeLinecap="round" />
      <path d="M33 36l3-3" stroke="#1C1814" strokeWidth="2" />
    </svg>
  );
}
