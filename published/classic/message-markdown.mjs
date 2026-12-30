import { hasSpoilerPlaceholder, hiddenText, maskSpoilers, markdownInlineTokens, markdownText, markdownTokens, portableLink, shortLinkLabel, spoilerFallback } from "./link-text.mjs";

const safeHref = href => portableLink(href) || /^(https?:\/\/|mailto:)/i.test(href);
const decode = text => markdownText(spoilerFallback(text));
const quoteSpans = new WeakMap();

// Text and safe elements only. Compact Zoom bubbles are a single button;
// links and spoilers become interactive only inside the opened message.
export function messageMarkdown(text, { el, mention, compact = false, quoteDocument, media, parseCollective = () => false }) {
  if (!text) return [];
  // Most timeline entries are plain messages and need no Markdown token tree.
  if (!compact && !/[\\`*_~[\]<>!&#\n\r|^:@\t]|www\.|^ {4}|^ {0,3}(?:[-+=]|\d{1,9}[.)]\s)/i.test(text)) {
    const paragraph = el("p", {}, text);
    if (quoteDocument) quoteSpans.set(paragraph.firstChild, {start:0,end:text.length});
    return [paragraph];
  }
  const tokens = markdownTokens(text, compact ? "mask" : "reveal");
  const projection = quoteDocument && projectQuote(tokens, parseCollective, true);
  const markedText = (text, span) => {
    if (!span || text.length !== span.end - span.start) return text;
    const node = quoteDocument.createTextNode(text);
    quoteSpans.set(node,span);
    return node;
  };
  const textOf = (text, token) => markedText(text,projection?.ranges.get(token));
  function spoiler(text) {
    const setOpen = open => {
      control.setAttribute("aria-pressed", String(open));
      control.replaceChildren(...(open ? inline(markdownInlineTokens(text)) : [hiddenText]));
    };
    const toggle = () => setOpen(control.getAttribute("aria-pressed") !== "true");
    const control = el("span", { class: "message-spoiler", role: "button", tabindex: "0", "aria-pressed": "false",
      onclick: event => {
        const link = event.target.closest("a[href]");
        if (link && control.contains(link)) return;
        event.stopPropagation();
        toggle();
      },
      onkeydown: event => {
        if (event.target !== control || ![" ", "Enter"].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        toggle();
      } }, hiddenText);
    control.setSpoilerOpen = setOpen;
    return control;
  }

  function inline(tokens, top = false) {
    return tokens.flatMap((t,i) => {
      // Only complete plain lines in top-level paragraphs. Keep links,
      // quotes, code, spoilers and other Markdown literal.
      if (top && media && t.type === "text" && !t.tokens && t.raw === t.text &&
          (!i || tokens[i-1].type === "br") && (i+1 === tokens.length || tokens[i+1].type === "br")) {
        const item = media(t.text);
        if (item) return [item];
      }
      switch (t.type) {
        case "text": return t.tokens ? inline(t.tokens) : [textOf(decode(t.text),t)];
        case "br": return [el("br")];
        case "html": case "escape": return [textOf(spoilerFallback(t.text),t)];
        case "codespan": return [el("code", {}, textOf(spoilerFallback(t.text),t))];
        case "strong": case "em": case "del": case "underline":
          return [el(t.type === "underline" ? "u" : t.type, {}, inline(t.tokens || []))];
        case "spoiler": return [compact ? hiddenText : spoiler(t.text)];
        case "image": case "link": {
          const image = t.type === "image";
          const children = image || t.autolink ? [textOf(spoilerFallback(t.text || t.href),t)] : inline(t.tokens || []);
          const title = t.title || "";
          if (hasSpoilerPlaceholder(t.href) || hasSpoilerPlaceholder(title) ||
              maskSpoilers(t.href) !== t.href || maskSpoilers(title) !== title) return children;
          if (!image && !hasSpoilerPlaceholder(t.text) && /^agentnet:(person|guest|agent|collective)\//.test(t.href)) {
            const rendered = mention(t.raw);
            const span = projection?.ranges.get(t);
            if (!span || !t.text.startsWith("@")) return rendered;
            const atom = el("span", {"data-quote-atom":""},rendered);
            quoteSpans.set(atom,span);
            return [atom];
          }
          if (compact || !safeHref(t.href)) return children;
          const label = hasSpoilerPlaceholder(t.text) ? t.text : shortLinkLabel(t.text, t.href);
          const short = label !== t.text;
          return [el("a", { href: t.href, "data-message-link": "", target: "_blank", rel: "noopener noreferrer",
            title: short ? t.href : t.title, "aria-label": short ? t.href : undefined }, short ? label : children)];
        }
        default: return t.tokens ? inline(t.tokens) : [textOf(spoilerFallback(t.raw || ""),t)];
      }
    });
  }

  function blocks(tokens, top = false) {
    return tokens.flatMap(t => {
      if (t.type === "space" || t.type === "def") return [];
      if (t.type === "hr") return [el(compact ? "br" : "hr")];
      if (t.type === "code") {
        const value = spoilerFallback(t.text), spans = projection?.codeLines.get(t);
        const code = el("code", {}, spans ? value.split("\n").flatMap((line,i)=>[i?"\n":null,markedText(line,spans[i])]) : value);
        return compact ? [code, el("br")] : [el("pre", {}, code)];
      }
      if (t.type === "list") {
        if (compact) return t.items.flatMap((it,i) => [el("span", {}, t.ordered ? String(Number(t.start || 1) + i) + ". " : "• ", blocks(it.tokens)), el("br")]);
        return [el(t.ordered ? "ol" : "ul", t.ordered ? { start: t.start } : {}, t.items.map(it =>
          el("li", {}, it.task ? (it.checked ? "☑ " : "☐ ") : null, blocks(it.tokens))))];
      }
      if (t.type === "table") {
        if (compact) return [t.header, ...t.rows].flatMap(row =>
          [el("span", {}, row.flatMap((c,i) => [i ? " · " : "", inline(c.tokens)])), el("br")]);
        const row = (cells, tag) => el("tr", {}, cells.map(c => el(tag, {}, inline(c.tokens))));
        return [el("div", { class: "markdown-table" },
          el("table", {}, el("thead", {}, row(t.header, "th")), el("tbody", {}, t.rows.map(cells => row(cells, "td")))))];
      }
      const content = t.type === "html" ? [textOf(spoilerFallback(t.text),t)]
        : t.type === "blockquote" ? blocks(t.tokens || [])
        : t.tokens ? inline(t.tokens, top && t.type === "paragraph") : [textOf(decode(t.text || t.raw || ""),t)];
      const children = t.type === "heading" ? el("strong", {}, content) : content;
      return compact ? [el("span", {}, children), el("br")]
        : [el(t.type === "blockquote" ? "blockquote" : "p", {}, children)];
    });
  }

  return blocks(tokens, true);
}

const messageLinkSelector = "a[data-message-link]";

export function messageCopyLinks(body, el, copy) {
  const urls = [...new Set(Array.from(body?.querySelectorAll(messageLinkSelector) || [], link => link.getAttribute("href")))];
  return urls.map(url => el("button", { type: "button", title: url, onclick: event => {
    event.currentTarget.closest("details").open = false;
    void copy(url);
  } }, urls.length === 1 ? "Copy link" : "Copy link: " + (url.length <= 42 ? url : url.slice(0, 41) + "…")));
}

export function mountLinkActions(root, { el, copy, holdGesture, schedule, cancel, signal }) {
  let anchor;
  const hide = () => {
    if (menu.matches(":popover-open")) menu.hidePopover();
    anchor?.removeAttribute("data-link-menu-anchor");
    anchor = null;
  };
  const menu = el("div", { class: "format-menu message-link-menu", popover: "manual", role: "group", "aria-label": "Link actions" },
    el("button", { type: "button", onclick: () => {
      const link = anchor;
      hide();
      if (link?.isConnected) link.click();
    } }, "Open link"),
    el("button", { type: "button", onclick: () => {
      const link = anchor;
      hide();
      link?.focus({ preventScroll: true });
      if (link?.isConnected) void copy(link.getAttribute("href"));
    } }, "Copy link"));
  const show = link => {
    if (anchor === link && menu.matches(":popover-open")) return;
    hide();
    anchor = link;
    link.setAttribute("data-link-menu-anchor", "");
    link.after(menu);
    menu.showPopover();
  };
  const focus = () => menu.firstElementChild.focus({ preventScroll: true });
  const linkAt = target => target.closest?.(messageLinkSelector);
  const hold = holdGesture({ resolve: link => root.contains(link) ? link : null,
    show, hide, focus, schedule, cancel });
  const options = { signal };
  const capture = { signal, capture: true };
  root.addEventListener("pointerdown", event => {
    if (!menu.contains(event.target)) hide();
    if (event.isPrimary) hold.down(event, event.pointerType === "touch" ? linkAt(event.target) : null);
  }, options);
  const win = root.ownerDocument.defaultView;
  win.addEventListener("pointermove", event => hold.move(event), capture);
  win.addEventListener("pointerup", event => hold.up(event), capture);
  win.addEventListener("pointercancel", event => hold.cancelled(event), capture);
  root.addEventListener("click", event => {
    if (hold.swallows(event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, capture);
  root.addEventListener("contextmenu", event => {
    const link = linkAt(event.target);
    if (!link || event.shiftKey) return;
    event.preventDefault();
    if (!hold.active()) { show(link); focus(); }
  }, options);
  root.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.matches(":popover-open")) {
      event.preventDefault();
      event.stopPropagation();
      const link = anchor;
      hide();
      link?.focus({ preventScroll: true });
      return;
    }
    const link = linkAt(event.target);
    if (link && (event.key === "ContextMenu" || event.key === "F10" && event.shiftKey)) {
      event.preventDefault();
      show(link);
      focus();
    }
  }, options);
  menu.addEventListener("toggle", () => {
    if (!menu.matches(":popover-open")) hide();
  });
}


// A live refresh creates new message nodes. Carry a reveal only to the same
// message and exact displayed revision inside the caller's current view.
const spoilerSelector = '.message-spoiler';
export function captureMessageSpoilers(view, active) {
  const open = new Map();
  for (const control of view.querySelectorAll('.message-spoiler[aria-pressed="true"], .message-spoiler:focus')) {
    const body = control.closest('.body-markdown');
    const source = body?.spoilerSource;
    if (!source) continue;
    if (!open.has(source.id)) open.set(source.id, { source, indexes: [], focused: -1 });
    const saved = open.get(source.id);
    const index = [...body.querySelectorAll(spoilerSelector)].indexOf(control);
    if (control.getAttribute("aria-pressed") === "true") saved.indexes.push(index);
    if (control === active) saved.focused = index;
  }
  return open;
}

export function restoreMessageSpoilers(view, open) {
  if (!open.size) return false;
  let focused = false;
  for (const body of view.querySelectorAll('.body-markdown')) {
    const source = body.spoilerSource;
    const saved = source && open.get(source.id);
    if (!saved || saved.source.dir !== source.dir || saved.source.from !== source.from ||
        saved.source.revision !== source.revision || saved.source.text !== source.text) continue;
    const controls = body.querySelectorAll(spoilerSelector);
    for (const index of saved.indexes) {
      const control = controls[index];
      if (!control?.setSpoilerOpen) continue;
      if (control.getAttribute("aria-pressed") !== "true") control.setSpoilerOpen(true);
    }
    // A reaction can redraw the row between focus and Enter. Keep focus
    // on a masked spoiler too, without revealing it.
    if (controls[saved.focused]) {
      controls[saved.focused].focus({ preventScroll: true });
      focused = true;
    }
  }
  return focused;
}

// Shared reply quote codec and projection from AgentNet MEL-905.
// Reply with a quote (MEL-905), as Telegram's "Reply with quote": a person
// selects part of a message and replies to that part. Telegram carries the
// fragment beside the reply as formatted text plus its position in the
// original (tdlib td_api.tl inputTextQuote {text, position}, rev
// d18edaa2992e9caf2968d44b5fb8bec52ebd1e66).
//
// AgentNet adds no wire field. The fragment rides in the reply body as a
// Markdown blockquote whose last line is an explicit, versioned marker:
//
//   > fragment line
//   > another line
//   > [](agentnet:quote/v1/PARENT/AT/LEN)
//
//   reply text
//
// PARENT is the quoted (display) message id; AT and LEN are UTF-16 offsets in
// that message's quote projection (quoteLeaves in quote-source.ts). Only a
// blockquote ending in this exact marker is a quote; a hand-typed blockquote,
// however similar, stays an ordinary blockquote. Older clients show the
// blockquote and an empty link (nothing visible); agents read the Markdown.
// The marker matches no mention grammar, and quoted mentions are plain text,
// so a quote tags nobody. Presentation lifts the fragment into the reply
// header only while the parent, recomputed at AT/LEN, gives the same text.
//
// Shared with skins: this file is dependency free. A skin builds leaves from
// the parent's body (see quote-source.ts) and calls sliceQuote / quotedBody /
// parseQuote / quoteMatches.

// Telegram's default message_reply_quote_length_max.
export const quoteMax = 1024;

const marker = /^> \[\]\(agentnet:quote\/v1\/([A-Za-z0-9_-]{1,64})\/(0|[1-9]\d{0,6})\/([1-9]\d{0,3})\)$/;
const markerLine = (q) => "> [](agentnet:quote/v1/" + q.to + "/" + q.at + "/" + q.len + ")";

// Backslash-escape Markdown punctuation, so the fragment shows as written.
// "](" also gets its parenthesis escaped: literal link text quoted from a
// message must never read as a mention or agent tag to anything scanning the
// raw body (client/agenttags.go, mentionreaction.go, readsync.go).
const escape = (s) => s.replace(/[\\`*_~[\]<>|^#&!]/g, "\\$&").replace(/\\\]\(/g, "\\]\\(");
const linkish = /\]\(/;
const openers = { u: "^^", s: "~~", b: "**", i: "*" };
const order = ["u", "s", "b", "i"];

function codespan(s) {
  const run = Math.max(0, ...Array.from(s.matchAll(/`+/g), (m) => m[0].length));
  const fence = "`".repeat(run + 1), pad = /^`|`$/.test(s) ? " " : "";
  return fence + pad + s + pad + fence;
}

function wrap(text, marks) {
  // Whitespace stays outside emphasis markers (CommonMark flanking).
  const lead = /^\s*/.exec(text)[0], trail = /\s*$/.exec(text.slice(lead.length))[0];
  const core = text.slice(lead.length, text.length - trail.length);
  if (!core) return text;
  // Code cannot be escaped: code holding link syntax is quoted as plain text.
  let out = marks.includes("code") && !linkish.test(core) ? codespan(core) : escape(core);
  for (const m of order.slice().reverse()) if (marks.includes(m)) out = openers[m] + out + openers[m];
  return lead + out + trail;
}

/**
 * sliceQuote: the quote for canonical offsets [start, end) of a message's
 * leaves ({text, kind: "text"|"mention"|"spoiler"|"break", marks?}), or null.
 * Whitespace at both ends is dropped, a partly selected mention is taken
 * whole, and any overlap with a spoiler (masked or revealed) refuses it.
 * Returns {at, len, text} where text is the fragment's Markdown, formatting
 * kept and mentions as inert "@Name" text.
 */
export function sliceQuote(leaves, start, end) {
  if (!Array.isArray(leaves) || !(start < end)) return null;
  let at = 0;
  const spans = leaves.map((l) => { const s = { ...l, start: at, end: at + l.text.length }; at = s.end; return s; });
  for (const l of spans) if (l.kind === "mention" && l.start < end && l.end > start) { start = Math.min(start, l.start); end = Math.max(end, l.end); }
  const canonical = spans.map((l) => l.text).join("");
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > canonical.length) return null;
  while (start < end && /\s/.test(canonical[start])) start++;
  while (end > start && /\s/.test(canonical[end - 1])) end--;
  if (start >= end || end - start > quoteMax) return null;
  if (spans.some((l) => l.kind === "spoiler" && l.start < end && l.end > start)) return null;
  // Group consecutive pieces with the same formatting, so markers pair once.
  const groups = [];
  for (const l of spans) {
    if (l.end <= start || l.start >= end) continue;
    const piece = l.text.slice(Math.max(0, start - l.start), Math.min(l.text.length, end - l.start));
    const marks = l.kind === "break" ? "\n" : (l.marks || []).slice().sort().join(",");
    const last = groups[groups.length - 1];
    if (last && last.marks === marks && marks !== "\n") last.text += piece;
    else groups.push({ marks, text: piece });
  }
  const md = groups.map((g) => g.marks === "\n" ? "\n" : g.text.split("\n").map((t) => wrap(t, g.marks.split(","))).join("\n")).join("");
  const lines = md.split("\n").map((l) => l.trim()).filter(Boolean)
    .map((l) => l.replace(/^[-+=]/, "\\$&").replace(/^(\d+)([.)])/, "$1\\$2"));
  if (!lines.length) return null;
  return { at: start, len: end - start, text: lines.join("\n") };
}

/** Compare fragments captured by a draft or restored from its saved state. */
export function samePickedQuote(a,b) {
  return a === b || !!a && !!b && a.to === b.to && a.at === b.at && a.len === b.len && a.text === b.text;
}

/** quotedBody: the reply body carrying quote q ({to, at, len, text}); without one, body unchanged. */
export function quotedBody(q, body) {
  if (!q || !q.text || !q.to || !(q.len > 0) || !(q.at >= 0)) return body;
  if (!marker.test(markerLine(q))) return body;
  const head = q.text.split("\n").map((l) => "> " + l).join("\n") + "\n" + markerLine(q);
  return body ? head + "\n\n" + body : head;
}

/**
 * inlineQuote: the readable fallback for a send that cannot carry the signed
 * display parent (an answer: envelope.CheckQuote admits no quote on it): the
 * fragment as an ordinary blockquote, no marker, so no header is ever claimed.
 */
export function inlineQuote(q, body) {
  if (!q || !q.text) return body;
  const head = q.text.split("\n").map((l) => "> " + l).join("\n");
  return body ? head + "\n\n" + body : head;
}

/**
 * parseQuote: {to, at, len, text, quoted, rest} for a body that starts with an
 * explicit v1 quote, else null. quoted is the blockquote without its marker
 * (what to show when the parent no longer has the fragment).
 */
export function parseQuote(body) {
  const s = String(body || "");
  if (!s.startsWith("> ")) return null;
  const lines = s.split("\n");
  let i = 0;
  while (i < lines.length && /^> ./.test(lines[i]) && !marker.test(lines[i])) i++;
  if (!i || i >= lines.length) return null;
  const m = marker.exec(lines[i]);
  if (!m) return null;
  let rest = "";
  if (i + 1 < lines.length) {
    if (lines[i + 1] !== "" || i + 2 >= lines.length) return null;
    rest = lines.slice(i + 2).join("\n");
    if (!rest.trim()) return null;
  }
  const quoted = lines.slice(0, i).join("\n");
  return { to: m[1], at: Number(m[2]), len: Number(m[3]), text: lines.slice(0, i).map((l) => l.slice(2)).join("\n"), quoted, rest };
}

/** quoteMatches: true when the parent's leaves still give exactly this quote. */
export function quoteMatches(q, leaves) {
  if (!q) return false;
  const again = sliceQuote(leaves, q.at, q.at + q.len);
  return !!again && again.at === q.at && again.len === q.len && again.text === q.text;
}

/** replyText: what a message says without its own quote (for previews, edit and copy). */
export function replyText(body) {
  const q = parseQuote(body);
  return q ? q.rest : String(body || "");
}

/** withQuoteOf: an edited text keeps the original body's quote (with empty text: the quote alone, for a file-only reply). */
export function withQuoteOf(original, text) {
  const q = parseQuote(original);
  return q ? quotedBody(q, text) : text;
}

/** shownWithoutMarker: a body for plain-text views (schedule lists, reviews): the quote as a blockquote, no marker. */
export function shownWithoutMarker(body) {
  const q = parseQuote(body);
  return q ? q.quoted + (q.rest ? "\n\n" + q.rest : "") : String(body || "");
}

// Use the same canonical text and formatting in every skin. Token bounds
// also identify each real DOM text node, even when two leaves spell the same words.
const mentionHref = /^agentnet:(person|guest|agent)\/([A-Za-z0-9_-]{1,64})$/;

function projectQuote(tokens,parseCollective,recordRanges,forPicker = false) {
  const leaves = [];
  const ranges = recordRanges ? new Map() : null;
  const codeLines = recordRanges ? new Map() : null;
  let offset = 0;
  const leaf = (text,kind="text",marks=[]) => {
    if (!text) return;
    leaves.push(marks.length ? {text,kind,marks} : {text,kind});
    offset += text.length;
  };
  const brk = () => {
    if (leaves.length && leaves.at(-1).kind !== "break") leaf("\n","break");
  };
  const visit = (children,fn) => {
    for (const token of children) {
      const start = offset;
      const end = fn(token) ?? offset;
      ranges?.set(token,{start,end});
    }
  };
  const inline = (children,marks) => visit(children,t=>span(t,marks));
  function span(t,marks) {
    switch (t.type) {
      case "text": if (t.tokens) inline(t.tokens,marks); else leaf(decode(t.text),"text",marks); return;
      case "escape": case "html": leaf(spoilerFallback(t.text),"text",marks); return;
      case "strong": inline(t.tokens || [],[...marks,"b"]); return;
      case "em": inline(t.tokens || [],[...marks,"i"]); return;
      case "del": inline(t.tokens || [],[...marks,"s"]); return;
      case "underline": inline(t.tokens || [],[...marks,"u"]); return;
      case "codespan": leaf(spoilerFallback(t.text),"text",[...marks,"code"]); return;
      case "spoiler": leaf(hiddenText,"spoiler"); return;
      case "br": brk(); return;
      case "checkbox": return;
      case "link":
        if ((parseCollective(t.href) || mentionHref.test(t.href)) && t.text.startsWith("@")) leaf(t.text,"mention",marks);
        else {
          const first = leaves.length;
          inline(t.tokens || [],marks);
          // A shortened label has no selectable DOM span on desktop. Keep
          // its canonical length for later offsets, but block the whole link.
          if (forPicker && safeHref(t.href) && !hasSpoilerPlaceholder(t.text) && shortLinkLabel(t.text,t.href) !== t.text)
            for (let i = first; i < leaves.length; i++) Object.assign(leaves[i], { kind: "spoiler", shortened: true });
        }
        return;
      case "image": leaf(spoilerFallback(t.text || t.href),"text",marks); return;
      default: leaf(spoilerFallback(t.raw),"text",marks);
    }
  }
  function block(t) {
    switch (t.type) {
      case "space": case "def": case "hr": return;
      case "paragraph": case "heading": inline(t.tokens || [],[]); break;
      case "text": if (t.tokens) inline(t.tokens,[]); else leaf(decode(t.text)); break;
      case "code": {
        const spans = [];
        for (const [i,line] of spoilerFallback(t.text).split("\n").entries()) {
          if (i) brk();
          const start = offset;
          leaf(line,"text",["code"]);
          spans.push({start,end:offset});
        }
        codeLines?.set(t,spans);
        break;
      }
      case "blockquote": visit(t.tokens || [],block); break;
      case "list": for (const it of t.items) { visit(it.tokens,block);brk(); } break;
      case "table":
        for (const row of [t.header,...t.rows]) {
          for (const [i,c] of row.entries()) { if (i) leaf(" ");inline(c.tokens,[]); }
          brk();
        }
        break;
      default: if (t.tokens) inline(t.tokens,[]); else leaf(spoilerFallback(t.raw));
    }
    const end = offset;
    brk();
    return end;
  }
  visit(tokens,block);
  while (leaves.at(-1)?.kind === "break") leaves.pop();
  return {leaves,ranges,codeLines};
}

export function quoteLeaves(body,parseCollective=()=>false,forPicker=false) {
  const text = parseQuote(body)?.rest ?? body;
  return projectQuote(markdownTokens(text,"reveal"),parseCollective,false,forPicker).leaves;
}

export function selectedQuote(host,body,parseCollective) {
  if (!host) return null;
  const root = host.getRootNode();
  const inside = range => host.contains(range.startContainer) && host.contains(range.endContainer);
  let range;
  for (const selection of [root.getSelection?.(),host.ownerDocument.defaultView.getSelection()]) {
    if (!selection || selection.isCollapsed || !selection.rangeCount) continue;
    const normal = selection.getRangeAt(0);
    if (inside(normal)) { range = normal;break; }
    if (typeof selection.getComposedRanges !== "function" || !(root instanceof ShadowRoot)) continue;
    let composed;
    try { composed = selection.getComposedRanges({shadowRoots:[root]})[0]; }
    catch { try { composed = selection.getComposedRanges(root)[0]; } catch { composed = undefined; } }
    if (!composed || composed.collapsed || !inside(composed)) continue;
    range = host.ownerDocument.createRange();
    range.setStart(composed.startContainer,composed.startOffset);
    range.setEnd(composed.endContainer,composed.endOffset);
    break;
  }
  return rangeQuote(host, body, parseCollective, range);
}

export function rangeQuote(host, body, parseCollective, range) {
  if (!range || range.collapsed || !host.contains(range.startContainer) || !host.contains(range.endContainer)) return null;
  for (const spoiler of host.querySelectorAll(".message-spoiler")) if (range.intersectsNode(spoiler)) return null;
  const walker = host.ownerDocument.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  let start = Infinity, end = -Infinity;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!range.intersectsNode(node)) continue;
    const from = node === range.startContainer ? range.startOffset : 0;
    const to = node === range.endContainer ? range.endOffset : node.data.length;
    if (from >= to) continue;
    const atom = node.parentElement?.closest("[data-quote-atom]");
    const span = quoteSpans.get(atom || node);
    // A shortened URL label or synthetic glyph has no source range.
    if (!span) {
      if (node.data.slice(from,to).trim()) return null;
      continue;
    }
    start = Math.min(start,span.start + (atom ? 0 : from));
    end = Math.max(end,atom ? span.end : span.start + to);
  }
  return start < end ? sliceQuote(quoteLeaves(body,parseCollective),start,end) : null;
}
