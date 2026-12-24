// Pulp's send control (Comic kit slot, skin/README.md): a plain mustard button.
// A submit button named by `label` (Send, Send your reply…), refusing while
// not ready or busy, keeping focus in the field on a tap.
import { IconSend } from "@tabler/icons-react";
import type { MouseEvent as ReactMouseEvent } from "react";

/** keep stops a tap from taking focus off the text field. */
const keep = (e: ReactMouseEvent) => e.preventDefault();

export function SendButton({ ready, busy, label }: { ready: boolean; busy: boolean; label: string }) {
  return (
    <button type="submit" data-part="send" onMouseDown={keep} aria-disabled={!ready || busy} aria-label={label} title={label}
      className={"pulp-send grid h-11 min-w-[52px] shrink-0 grid-flow-col place-items-center gap-1.5 self-end px-3 transition-colors duration-150 lg:h-10 " + (ready ? "pulp-send-on" : "pulp-send-off")}>
      {busy ? <span aria-hidden="true" className="flex gap-0.5 text-lg leading-none"><span className="working-dot">•</span><span className="working-dot">•</span><span className="working-dot">•</span></span> : <>
        <IconSend size={20} stroke={2} aria-hidden="true" />
        <span aria-hidden="true" className="hidden text-base font-semibold lg:block">{label}</span>
      </>}
    </button>
  );
}
