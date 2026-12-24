// Pulp's request frame (Comic kit slot, skin/README.md): a case. act (your
// decision) has a black lid with gold light under it, work (running) the same
// lid without the light, quiet (stopped or handed over) is a plain slip. Everything inside (who asks, what,
// every action) is the interface's own and always shown.
import type { ReactNode } from "react";
import { timeOf } from "../model";

export function RequestFrame({ tone, label, at, children, labelledBy }: { tone: "act" | "work" | "quiet"; label: string; at: string; children: ReactNode; labelledBy?: string }) {
  return (
    <article aria-labelledby={labelledBy} data-part="request" data-tone={tone} className={"fade-in pulp-request pulp-request-" + tone}>
      <header className="pulp-request-head">
        {tone !== "quiet" && <span className="pulp-latch" aria-hidden="true" />}
        <span className="pulp-request-label">
          {tone === "work" && <span className="flex gap-0.5" aria-hidden="true"><i className="working-dot size-1 rounded-full bg-current" /><i className="working-dot size-1 rounded-full bg-current" /><i className="working-dot size-1 rounded-full bg-current" /></span>}
          {label}
        </span>
        <time dateTime={at} className="pulp-request-time">{timeOf(at)}</time>
        {tone !== "quiet" && <span className="pulp-latch" aria-hidden="true" />}
      </header>
      <div className="pulp-request-in">{children}</div>
    </article>
  );
}
