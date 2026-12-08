import { hasSpoilerPlaceholder, hiddenText, maskSpoilers, markdownInlineTokens, markdownText, markdownTokens, portableLink, shortLinkLabel, spoilerFallback } from "./link-text.mjs";

const safeHref = href => portableLink(href) || /^(https?:\/\/|mailto:)/i.test(href);
const decode = text => markdownText(spoilerFallback(text));

// Text and safe elements only. Compact Zoom bubbles are a single button;
// links and spoilers become interactive only inside the opened message.
export function messageMarkdown(text, { el, mention, compact = false }) {
  if (!text) return [];
  // Most timeline entries are plain messages and need no Markdown token tree.
  if (!compact && !/[\\`*_~[\]<>!&#\n\r|^:@\t]|www\.|^ {4}|^ {0,3}(?:[-+=]|\d{1,9}[.)]\s)/i.test(text)) return [el("p", {}, text)];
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

  function inline(tokens) {
    return tokens.flatMap(t => {
      switch (t.type) {
        case "text": return t.tokens ? inline(t.tokens) : [decode(t.text)];
        case "br": return [el("br")];
        case "html": case "escape": return [spoilerFallback(t.text)];
        case "codespan": return [el("code", {}, spoilerFallback(t.text))];
        case "strong": case "em": case "del": case "underline":
          return [el(t.type === "underline" ? "u" : t.type, {}, inline(t.tokens || []))];
        case "spoiler": return [compact ? hiddenText : spoiler(t.text)];
        case "image": case "link": {
          const image = t.type === "image";
          const children = image || t.autolink ? [spoilerFallback(t.text || t.href)] : inline(t.tokens || []);
          const title = t.title || "";
          if (hasSpoilerPlaceholder(t.href) || hasSpoilerPlaceholder(title) ||
              maskSpoilers(t.href) !== t.href || maskSpoilers(title) !== title) return children;
          if (!image && !hasSpoilerPlaceholder(t.text) && /^agentnet:(person|guest|agent|collective)\//.test(t.href)) return mention(t.raw);
          if (compact || !safeHref(t.href)) return children;
          const label = hasSpoilerPlaceholder(t.text) ? t.text : shortLinkLabel(t.text, t.href);
          const short = label !== t.text;
          return [el("a", { href: t.href, "data-message-link": "", target: "_blank", rel: "noopener noreferrer",
            title: short ? t.href : t.title, "aria-label": short ? t.href : undefined }, short ? label : children)];
        }
        default: return t.tokens ? inline(t.tokens) : [spoilerFallback(t.raw || "")];
      }
    });
  }

  function blocks(tokens) {
    return tokens.flatMap(t => {
      if (t.type === "space" || t.type === "def") return [];
      if (t.type === "hr") return [el(compact ? "br" : "hr")];
      if (t.type === "code") {
        const code = el("code", {}, spoilerFallback(t.text));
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
      const content = t.type === "html" ? [spoilerFallback(t.text)]
        : t.type === "blockquote" ? blocks(t.tokens || [])
        : t.tokens ? inline(t.tokens) : [decode(t.text || t.raw || "")];
      const children = t.type === "heading" ? el("strong", {}, content) : content;
      return compact ? [el("span", {}, children), el("br")]
        : [el(t.type === "blockquote" ? "blockquote" : "p", {}, children)];
    });
  }

  return blocks(markdownTokens(text, compact ? "mask" : "reveal"));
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
  for (const control of view.querySelectorAll(spoilerSelector + '[aria-pressed="true"]')) {
    const body = control.closest('.body-markdown');
    const source = body?.spoilerSource;
    if (!source) continue;
    if (!open.has(source.id)) open.set(source.id, { source, indexes: [], focused: -1 });
    const saved = open.get(source.id);
    const index = [...body.querySelectorAll(spoilerSelector)].indexOf(control);
    saved.indexes.push(index);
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
      if (index === saved.focused) {
        control.focus({ preventScroll: true });
        focused = true;
      }
    }
  }
  return focused;
}
