// Volpeon's Blobfox and BunHD PNG and APNG stickers (Apache-2.0).
// Google Noto stickers (WebP) from https://googlefonts.github.io/noto-emoji-files/
//   - Animated stickers: Google Animated Noto Emoji, CC BY 4.0
//   - Static transparent stickers: Google Noto Color Emoji, Apache-2.0
//
// Asset bytes live in one lazy data module (./media-pack-data.mjs) so startup
// stays lean, skins remain within the 32-file cap, and runtime makes zero
// remote calls. mediaURL(item) decodes an allowlisted item into a cached
// blob: URL compatible with AgentNet's `img-src 'self' blob:` CSP.

export const mediaPackVersion = "an1";

export const mediaPackAttribution = Object.freeze({
  credit: "Blobfox and BunHD by Volpeon · Noto Emoji by Google",
  source: "https://googlefonts.github.io/noto-emoji-files/?view=docs",
  licenses: Object.freeze({
    animated: "CC-BY-4.0",
    sticker: "Apache-2.0",
  }),
});

/** @type {readonly Readonly<{id:string, kind:"gif"|"sticker", name:string, emoji:string, keywords:string, src:string}>[]} */
export const mediaPack = Object.freeze([
  Object.freeze({ id: "an1/ablobfoxbongo", kind: "sticker", animated: true, pack: "Blobfox", name: "Bongo fox", emoji: "🥁", keywords: "fox drums music party dance", src: "m/media-pack/ablobfoxbongo.png" }),
  Object.freeze({ id: "an1/blobfoxcomfycomputer", kind: "sticker", pack: "Blobfox", name: "Working late", emoji: "🦊", keywords: "fox comfy laptop computer code", src: "m/media-pack/blobfoxcomfycomputer.png" }),
  Object.freeze({ id: "an1/blobfoxcofe", kind: "sticker", pack: "Blobfox", name: "Coffee break", emoji: "🫖", keywords: "fox morning drink tea", src: "m/media-pack/blobfoxcofe.png" }),
  Object.freeze({ id: "an1/blobfoxbonk", kind: "sticker", pack: "Blobfox", name: "Bonk", emoji: "🔨", keywords: "fox hit stop", src: "m/media-pack/blobfoxbonk.png" }),
  Object.freeze({ id: "an1/blobfoxfacepalm", kind: "sticker", pack: "Blobfox", name: "Facepalm", emoji: "🤦", keywords: "fox oops tired really", src: "m/media-pack/blobfoxfacepalm.png" }),
  Object.freeze({ id: "an1/blobfoxdealwithit", kind: "sticker", pack: "Blobfox", name: "Deal with it", emoji: "🕶️", keywords: "fox sunglasses cool confident", src: "m/media-pack/blobfoxdealwithit.png" }),
  Object.freeze({ id: "an1/blobfoxlurk", kind: "sticker", pack: "Blobfox", name: "Just watching", emoji: "👀", keywords: "fox lurk peek wait", src: "m/media-pack/blobfoxlurk.png" }),
  Object.freeze({ id: "an1/blobfoxdrakedislike", kind: "sticker", pack: "Blobfox", name: "No thanks", emoji: "🙅", keywords: "fox disagree dislike pass", src: "m/media-pack/blobfoxdrakedislike.png" }),
  Object.freeze({ id: "an1/blobfoxdrakelike", kind: "sticker", pack: "Blobfox", name: "That one", emoji: "👉", keywords: "fox yes agree like this", src: "m/media-pack/blobfoxdrakelike.png" }),
  Object.freeze({ id: "an1/blobfoxcry", kind: "sticker", pack: "Blobfox", name: "Fox tears", emoji: "😭", keywords: "fox sad cry", src: "m/media-pack/blobfoxcry.png" }),
  Object.freeze({ id: "an1/blobfoxcheer", kind: "sticker", pack: "Blobfox", name: "Cheering", emoji: "📣", keywords: "fox happy yes yay cheer", src: "m/media-pack/blobfoxcheer.png" }),
  Object.freeze({ id: "an1/blobfoxdoubt", kind: "sticker", pack: "Blobfox", name: "Not sure", emoji: "🤨", keywords: "fox doubt unsure really", src: "m/media-pack/blobfoxdoubt.png" }),
  Object.freeze({ id: "an1/abunhdhappyhop", kind: "sticker", animated: true, pack: "BunHD", name: "Happy hop", emoji: "🐇", keywords: "bunny jump joy", src: "m/media-pack/abunhdhappyhop.png" }),
  Object.freeze({ id: "an1/bunhdheart", kind: "sticker", pack: "BunHD", name: "Love you", emoji: "💌", keywords: "bunny heart thanks", src: "m/media-pack/bunhdheart.png" }),
  Object.freeze({ id: "an1/bunhdcomfysleep", kind: "sticker", pack: "BunHD", name: "Nap time", emoji: "💤", keywords: "bunny tired comfy sleep night blanket", src: "m/media-pack/bunhdcomfysleep.png" }),
  Object.freeze({ id: "an1/bunhdcry", kind: "sticker", pack: "BunHD", name: "Crying", emoji: "😢", keywords: "bunny sad tear cry", src: "m/media-pack/bunhdcry.png" }),
  Object.freeze({ id: "an1/bunhdgrumpy", kind: "sticker", pack: "BunHD", name: "Grumpy", emoji: "😠", keywords: "bunny annoyed angry mad", src: "m/media-pack/bunhdgrumpy.png" }),
  Object.freeze({ id: "an1/bunhdhappy", kind: "sticker", pack: "BunHD", name: "Happy bunny", emoji: "🐰", keywords: "bunny smile glad joy", src: "m/media-pack/bunhdhappy.png" }),
  Object.freeze({ id: "an1/bunhdlurk", kind: "sticker", pack: "BunHD", name: "Lurking", emoji: "🫣", keywords: "bunny hide shy peek", src: "m/media-pack/bunhdlurk.png" }),
  Object.freeze({ id: "an1/bunhdpeek", kind: "sticker", pack: "BunHD", name: "Peek", emoji: "👁️", keywords: "bunny look watch sneak", src: "m/media-pack/bunhdpeek.png" }),
  Object.freeze({ id: "an1/bunhdsmug", kind: "sticker", pack: "BunHD", name: "Smug", emoji: "😏", keywords: "bunny proud", src: "m/media-pack/bunhdsmug.png" }),
  Object.freeze({ id: "an1/bunhdprelurkcofe", kind: "sticker", pack: "BunHD", name: "First coffee", emoji: "🫗", keywords: "bunny drink morning", src: "m/media-pack/bunhdprelurkcofe.png" }),
  Object.freeze({ id: "an1/bunhdthinking", kind: "sticker", pack: "BunHD", name: "Let me think", emoji: "💭", keywords: "bunny thinking wonder question", src: "m/media-pack/bunhdthinking.png" }),
  Object.freeze({ id: "an1/bunhdaww", kind: "sticker", pack: "BunHD", name: "Aww", emoji: "🥹", keywords: "bunny cute adorable love", src: "m/media-pack/bunhdaww.png" }),
  // 12 curated animated Noto WebP stickers (CC BY 4.0)
  Object.freeze({ id: "an1/grin", kind: "sticker", animated: true, pack: "Noto Moves", name: "Grin", emoji: "😄", keywords: "grin smile happy joy haha lol cheerful", src: "m/media-pack/grin.webp" }),
  Object.freeze({ id: "an1/laugh", kind: "sticker", animated: true, pack: "Noto Moves", name: "Laugh", emoji: "😂", keywords: "laugh lol haha tears joy funny lmao", src: "m/media-pack/laugh.webp" }),
  Object.freeze({ id: "an1/wave", kind: "sticker", animated: true, pack: "Noto Moves", name: "Wave", emoji: "👋", keywords: "wave hi hello hey bye greet welcome", src: "m/media-pack/wave.webp" }),
  Object.freeze({ id: "an1/thumbs-up", kind: "sticker", animated: true, pack: "Noto Moves", name: "Thumbs up", emoji: "👍", keywords: "thumbs up ok yes approve good nice lgtm +1", src: "m/media-pack/thumbs-up.webp" }),
  Object.freeze({ id: "an1/clap", kind: "sticker", animated: true, pack: "Noto Moves", name: "Clap", emoji: "👏", keywords: "clap bravo applause congrats well done", src: "m/media-pack/clap.webp" }),
  Object.freeze({ id: "an1/party", kind: "sticker", animated: true, pack: "Noto Moves", name: "Party", emoji: "🎉", keywords: "party celebrate confetti hooray ship launch yay", src: "m/media-pack/party.webp" }),
  Object.freeze({ id: "an1/fire", kind: "sticker", animated: true, pack: "Noto Moves", name: "Fire", emoji: "🔥", keywords: "fire lit hot awesome flame great", src: "m/media-pack/fire.webp" }),
  Object.freeze({ id: "an1/heart", kind: "sticker", animated: true, pack: "Noto Moves", name: "Heart", emoji: "❤️", keywords: "heart love care warm like appreciate", src: "m/media-pack/heart.webp" }),
  Object.freeze({ id: "an1/thinking", kind: "sticker", animated: true, pack: "Noto Moves", name: "Thinking", emoji: "🤔", keywords: "thinking hmm consider wonder question", src: "m/media-pack/thinking.webp" }),
  Object.freeze({ id: "an1/mind-blown", kind: "sticker", animated: true, pack: "Noto Moves", name: "Mind blown", emoji: "🤯", keywords: "mind blown wow amazed shock explode", src: "m/media-pack/mind-blown.webp" }),
  Object.freeze({ id: "an1/cool", kind: "sticker", animated: true, pack: "Noto Moves", name: "Cool", emoji: "😎", keywords: "cool sunglasses chill nice smooth", src: "m/media-pack/cool.webp" }),
  Object.freeze({ id: "an1/thanks", kind: "sticker", animated: true, pack: "Noto Moves", name: "Thanks", emoji: "🙏", keywords: "thanks thank you please grateful appreciate", src: "m/media-pack/thanks.webp" }),

  // 12 distinct transparent static Noto WebP stickers (Apache-2.0)
  Object.freeze({ id: "an1/rocket", kind: "sticker", pack: "Noto Objects", name: "Rocket", emoji: "🚀", keywords: "rocket launch ship fast deploy go", src: "m/media-pack/rocket.webp" }),
  Object.freeze({ id: "an1/coffee", kind: "sticker", pack: "Noto Objects", name: "Coffee", emoji: "☕", keywords: "coffee morning tea break caffeine mug", src: "m/media-pack/coffee.webp" }),
  Object.freeze({ id: "an1/sparkles", kind: "sticker", pack: "Noto Objects", name: "Sparkles", emoji: "✨", keywords: "sparkles magic shine clean polish new", src: "m/media-pack/sparkles.webp" }),
  Object.freeze({ id: "an1/trophy", kind: "sticker", pack: "Noto Objects", name: "Trophy", emoji: "🏆", keywords: "trophy win winner award champion goal", src: "m/media-pack/trophy.webp" }),
  Object.freeze({ id: "an1/idea", kind: "sticker", pack: "Noto Objects", name: "Idea", emoji: "💡", keywords: "idea lightbulb tip thought bright", src: "m/media-pack/idea.webp" }),
  Object.freeze({ id: "an1/done", kind: "sticker", pack: "Noto Objects", name: "Done", emoji: "✅", keywords: "done check ok complete ready verified", src: "m/media-pack/done.webp" }),
  Object.freeze({ id: "an1/hundred", kind: "sticker", pack: "Noto Objects", name: "100", emoji: "💯", keywords: "100 hundred perfect agree exact", src: "m/media-pack/hundred.webp" }),
  Object.freeze({ id: "an1/target", kind: "sticker", pack: "Noto Objects", name: "Target", emoji: "🎯", keywords: "target bullseye goal focus exact hit", src: "m/media-pack/target.webp" }),
  Object.freeze({ id: "an1/robot", kind: "sticker", pack: "Noto Objects", name: "Robot", emoji: "🤖", keywords: "robot bot agent ai assistant automation", src: "m/media-pack/robot.webp" }),
  Object.freeze({ id: "an1/cat", kind: "sticker", pack: "Noto Objects", name: "Cat", emoji: "🐱", keywords: "cat kitty meow pet cute", src: "m/media-pack/cat.webp" }),
  Object.freeze({ id: "an1/pizza", kind: "sticker", pack: "Noto Objects", name: "Pizza", emoji: "🍕", keywords: "pizza food lunch dinner snack", src: "m/media-pack/pizza.webp" }),
  Object.freeze({ id: "an1/laptop", kind: "sticker", pack: "Noto Objects", name: "Laptop", emoji: "💻", keywords: "laptop computer code dev work build", src: "m/media-pack/laptop.webp" }),
]);

const byId = new Map();
const byText = new Map();

// Only a provider, kind and opaque item slug travel in a chat or a favorite.
// Online display names, URLs, search terms, app keys and bytes stay out.
const onlineID = /^klipy\/(gif|sticker)\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,127})$/;
const marker = /^(🎞️ \[GIF|🏷️ \[Sticker) · KLIPY · ([a-zA-Z0-9][a-zA-Z0-9_-]{0,127})\]$/;

export function savedItem(id) {
  if (typeof id !== "string") return;
  if (byId.has(id)) return byId.get(id);
  const match = onlineID.exec(id);
  if (!match) return;
  const [, kind, slug] = match;
  // A tracking suffix is useful to the provider, never part of the caption.
  const name = slug.replace(/-(?:-[a-zA-Z0-9_-]{9}|(?=[a-zA-Z0-9_]*[A-Z0-9])[a-zA-Z0-9_]{10})$/, "").replace(/[-_]+/g, " ");
  return Object.freeze({ id, kind, name, emoji: kind === "gif" ? "🎞️" : "🏷️", keywords: slug, src: "", pack: "KLIPY",
    width: kind === "gif" ? 4 : 1, height: kind === "gif" ? 3 : 1, animated: true });
}

export function onlineItem(result) {
  const saved = savedItem("klipy/" + result.kind + "/" + result.slug);
  if (!saved) throw new TypeError("Invalid KLIPY item");
  return Object.freeze({ ...saved, name: result.title || saved.name, width: result.width, height: result.height, remote: result });
}

function formatCanonical(entry) {
  const label = entry.kind === "gif" ? "GIF" : "Sticker";
  return `${entry.emoji} [${label} · ${entry.name} · ${entry.id}]`;
}

for (const entry of mediaPack) {
  byId.set(entry.id, entry);
  byText.set(formatCanonical(entry), entry);
}

function allowlisted(item) {
  if (!item || typeof item !== "object" || typeof item.id !== "string") return undefined;
  const entry = byId.get(item.id);
  if (!entry) return undefined;
  if (item.kind !== undefined && item.kind !== entry.kind) return undefined;
  if (item.src !== undefined && item.src !== entry.src) return undefined;
  return entry;
}

/** Deterministic exact human-readable whole-line token for an allowlisted item. */
export function mediaText(item) {
  const online = typeof item?.id === "string" && onlineID.exec(item.id);
  if (online && online[1] === item.kind && item.src === "") {
    const label = item.kind === "gif" ? "🎞️ [GIF" : "🏷️ [Sticker";
    return label + " · KLIPY · " + online[2] + "]";
  }
  const entry = allowlisted(item);
  if (!entry) throw new TypeError("Unknown media pack item");
  return formatCanonical(entry);
}

/** Exact allowlist lookup from message text; never trims or derives paths/URLs. */
export function mediaFromText(text) {
  if (typeof text !== "string" || !text) return undefined;
  const known = byText.get(text);
  if (known) return known;
  const match = marker.exec(text);
  if (match) return savedItem("klipy/" + (match[1].endsWith("GIF") ? "gif/" : "sticker/") + match[2]);
}

// A saved list or chat can reveal many items in one frame. Resolve up to one
// page together. Keep neither the URLs nor a catalog of viewed messages.
const queues = new WeakMap();
async function resolveBatch(client, kind, batch) {
  const work = batch.filter(job => !job.signal.aborted);
  if (!work.length) return;
  const controller = new AbortController();
  const cancel = () => { if (work.every(job => job.signal.aborted)) controller.abort(); };
  for (const job of work) job.signal.addEventListener("abort", cancel);
  try {
    const resolved = await client.resolve(kind, [...new Set(work.map(job => job.slug))], controller.signal);
    const bySlug = new Map(resolved.map(hit => [hit.slug, hit]));
    for (const job of work) {
      const hit = bySlug.get(job.slug);
      if (!hit || hit.kind !== kind) job.reject(new Error("Unavailable on KLIPY"));
      else job.resolve(hit);
    }
  } catch (error) {
    for (const job of work) job.reject(error);
  } finally {
    for (const job of work) job.signal.removeEventListener("abort", cancel);
  }
}

export async function onlinePicture(client, item, signal, onCredit) {
  const match = onlineID.exec(item.id);
  if (!match || match[1] !== item.kind || !client?.enabled()) throw new Error("KLIPY is off");
  const [, kind, slug] = match;
  let hit = item.remote;
  if (!hit) {
    hit = await new Promise((resolve, reject) => {
      let queue = queues.get(client);
      if (!queue) queues.set(client, queue = new Map());
      let batch = queue.get(kind);
      if (!batch || batch.length >= 24) {
        queue.set(kind, batch = []);
        queueMicrotask(() => {
          if (queue.get(kind) === batch) queue.delete(kind);
          void resolveBatch(client, kind, batch);
        });
      }
      const abort = () => reject(new DOMException("Canceled", "AbortError"));
      if (signal.aborted) return abort();
      signal.addEventListener("abort", abort, { once: true });
      batch.push({ slug, signal, resolve, reject });
    });
  }
  if (hit.kind !== kind || hit.slug !== slug) throw new Error("Wrong KLIPY item");
  if (hit.credit) onCredit?.(hit.credit);
  return client.image(hit, signal);
}

let dataPromise = null;
let generation = 0;
const urlMemo = new Map();
const inflight = new Map();

function loadData() {
  if (!dataPromise) {
    dataPromise = import("./media-pack-data.mjs").then(
      (mod) => {
        if (!mod || !mod.mediaPackData || typeof mod.mediaPackData !== "object") {
          dataPromise = null;
          throw new Error("Media pack data is invalid");
        }
        return mod.mediaPackData;
      },
      (err) => {
        dataPromise = null;
        throw err;
      },
    );
  }
  return dataPromise;
}

function decodeBase64(b64) {
  const raw = globalThis.atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/**
 * Resolves an exact allowlisted catalog item to a cached `blob:` URL decoded
 * from the lazy local data module. Never caches failures. Callers must
 * not revoke the returned URL.
 */
export function mediaURL(item) {
  const entry = allowlisted(item);
  if (!entry) return Promise.reject(new TypeError("Unknown media pack item"));
  const existing = urlMemo.get(entry.id);
  if (existing) return Promise.resolve(existing);
  const pending = inflight.get(entry.id);
  if (pending) return pending;
  const gen = generation;
  const job = loadData().then((data) => {
    if (gen !== generation) throw new Error("Media pack cleared");
    const b64 = Object.prototype.hasOwnProperty.call(data, entry.src) ? data[entry.src] : undefined;
    if (typeof b64 !== "string" || !b64) throw new Error("Missing media pack asset: " + entry.id);
    const bytes = decodeBase64(b64);
    const url = URL.createObjectURL(new Blob([bytes], { type: entry.src.endsWith(".png") ? "image/png" : "image/webp" }));
    if (gen !== generation) {
      URL.revokeObjectURL(url);
      throw new Error("Media pack cleared");
    }
    urlMemo.set(entry.id, url);
    return url;
  }).finally(() => {
    if (inflight.get(entry.id) === job) inflight.delete(entry.id);
  });
  inflight.set(entry.id, job);
  return job;
}

/** Revokes cached pack blob URLs and cancels pending creations (for unmount/tests; normal callers never revoke). */
export function clearMediaURLs() {
  generation++;
  for (const url of urlMemo.values()) URL.revokeObjectURL(url);
  urlMemo.clear();
  inflight.clear();
}

// Personal uploads use the same player, with bytes from the encrypted file path.
const ASCII = (b, off, s) => {
  if (!(b instanceof Uint8Array) || off < 0 || off + s.length > b.length) return false;
  for (let i = 0; i < s.length; i++) if (b[off + i] !== s.charCodeAt(i)) return false;
  return true;
};

/** Reports whether WebP bytes declare animation (VP8X animation bit or ANIM chunk). */
export function isAnimatedWebPBytes(b) {
  if (b.length < 16 || !ASCII(b, 0, "RIFF") || !ASCII(b, 8, "WEBP")) return false;
  let off = 12;
  while (off + 8 <= b.length) {
    const size = (b[off + 4] | (b[off + 5] << 8) | (b[off + 6] << 16) | (b[off + 7] << 24)) >>> 0;
    if (ASCII(b, off, "VP8X") && size >= 4 && off + 8 < b.length) {
      if ((b[off + 8] & 0x02) !== 0) return true;
    } else if (ASCII(b, off, "ANIM")) {
      return true;
    }
    const step = 8 + size + (size & 1);
    if (step <= 8 || off + step > b.length) break;
    off += step;
  }
  return false;
}

/** Reports whether GIF87a/GIF89a bytes contain more than one image frame. */
export function isAnimatedGifBytes(b) {
  if (b.length < 14 || (!ASCII(b, 0, "GIF87a") && !ASCII(b, 0, "GIF89a"))) return false;
  let pos = 13;
  const packed = b[10];
  if ((packed & 0x80) !== 0) {
    pos += 3 * (1 << ((packed & 0x07) + 1));
  }
  const skipSubBlocks = () => {
    while (pos < b.length) {
      const len = b[pos++];
      if (len === 0) return true;
      pos += len;
      if (pos > b.length) return false;
    }
    return false;
  };
  let frames = 0;
  while (pos < b.length) {
    const intro = b[pos++];
    if (intro === 0x3b) break; // Trailer
    if (intro === 0x2c) {
      // Image Descriptor: 9 bytes (left, top, width, height, packed)
      if (pos + 9 > b.length) break;
      const imgPacked = b[pos + 8];
      pos += 9;
      if ((imgPacked & 0x80) !== 0) {
        pos += 3 * (1 << ((imgPacked & 0x07) + 1));
      }
      if (pos >= b.length) break;
      frames++;
      if (frames >= 2) return true;
      pos++; // LZW minimum code size
      if (!skipSubBlocks()) break;
    } else if (intro === 0x21) {
      // Extension block
      if (pos >= b.length) break;
      pos++; // Extension label
      if (!skipSubBlocks()) break;
    } else {
      break;
    }
  }
  return false;
}

/** Reports whether GIF or WebP bytes are animated. Static images return false. */
export function isAnimatedImageBytes(b) {
  return isAnimatedWebPBytes(b) || isAnimatedGifBytes(b);
}

// Classic embeds the upstream catalog and ID parser above verbatim.
// The build checks the pin and supplies the lazy artwork and emoji data.
import {reactionChoices, recordReaction} from "./reaction-preferences.mjs";

let mountedPickers = 0;
const unsaved = new Map();
function preferences(key) {
  if (unsaved.has(key)) return unsaved.get(key);
  try {
    const s = localStorage.getItem(key);
    const data = s && s.length <= 16384 && JSON.parse(s);
    const ids = (field, limit) => Array.isArray(data?.[field])
      ? [...new Set(data[field].filter(id => typeof id === "string" && id && id.length <= 150))].slice(0, limit) : [];
    return { favorites: ids("favorites", 48), recent: ids("recent", 8) };
  } catch { return { favorites: [], recent: [] }; }
}
function remember(key,prefs) {
  try { localStorage.setItem(key, JSON.stringify(prefs)); unsaved.delete(key); }
  catch { unsaved.set(key,prefs); }
}
const moves = item => item.animated || item.kind === "gif";
const label = item => item.name + (item.kind === "gif" ? " GIF" : " sticker");
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function splitMediaDraft(text) {
  if (text?.endsWith("]")) {
    const split = text.lastIndexOf("\n\n");
    const item = mediaFromText(split < 0 ? text : text.slice(split + 2));
    if (item) return { caption: split < 0 ? "" : text.slice(0, split), item };
  }
  return { caption: text || "", item: null };
}

export function mediaSummary(text) {
  if (!text?.endsWith("]")) return text;
  const item = mediaFromText(text);
  return item ? item.emoji + " " + label(item) : text;
}

// A frozen frame, not a CSS animation pause (which cannot stop an <img>).
function still(el, img, size) {
  const canvas = el("canvas", {width:size, height:size, "aria-hidden":"true"});
  const context = canvas.getContext("2d");
  if (!context) return el("span", {class:"pack-fallback"}, img.alt || "Paused");
  const paint = () => {
    const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(scale * img.naturalWidth));
    canvas.height = Math.max(1, Math.round(scale * img.naturalHeight));
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  if (img.naturalWidth) paint();
  else img.addEventListener("load", paint, {once:true});
  return canvas;
}

export function motionButton(el, img, name, className, size = 128) {
  const button = el("button", {type:"button", class:className + " media-motion"});
  let paused = reduced(), visible = true, frame;
  function render() {
    if (paused || !visible) { img.loading = "eager"; frame ||= still(el, img, size); }
    const action = (paused ? "Play " : "Pause ") + name;
    button.setAttribute("aria-label", action);
    button.title = action;
    button.replaceChildren(paused || !visible ? frame : img, el("span", {"aria-hidden":"true"}, paused ? "▶" : "Ⅱ"));
  }
  button.onclick = () => { paused = !paused; render(); };
  button.visibleMedia = next => { if (visible !== next) { visible = next; render(); } };
  button.pauseMedia = () => { if (!paused) { paused = true; render(); } };
  render();
  return button;
}

export const draftPicture = (el, src) => {
  const image = el("img", {src,alt:"",class:"attach-thumb"});
  if (!reduced()) return image;
  const frame = still(el,image,96);
  frame.classList.add("attach-thumb");
  return frame;
};

// An already available attachment uses the host's ordinary verified file
// read only while near the viewport. Open and Download remain independent.
export function mountAnimation({root, el, file, load, allowed, onVisibility}) {
  let dead = false, near = false, reading = false, url, button;
  const active = () => !dead && near && !document.hidden && allowed() && root.isConnected;
  const sync = async () => {
    if (button) { button.visibleMedia(active()); return; }
    if (!active() || reading) return;
    reading = true;
    try {
      const {bytes} = await load();
      if (dead || !root.isConnected || !isAnimatedImageBytes(bytes)) return;
      url = URL.createObjectURL(new Blob([bytes],{type:bytes[0] === 71 ? "image/gif" : "image/webp"}));
      const img = el("img",{src:url,alt:file.name,onerror:()=>root.replaceChildren()});
      button = motionButton(el,img,file.name,"inline-file-motion",768);
      root.replaceChildren(button);
      button.visibleMedia(active());
    } catch { /* The normal file card keeps Open and reports any read error there. */ }
  };
  const observer = new IntersectionObserver(events => {
    near = events[events.length-1].isIntersecting;
    void sync();
  }, {rootMargin:"80px"});
  observer.observe(root);
  const stop = onVisibility?.(sync);
  document.addEventListener("visibilitychange",sync);
  return {
    deactivate() { near = false; button?.visibleMedia(false); },
    destroy() {
      dead = true;
      observer.disconnect();
      stop?.();
      document.removeEventListener("visibilitychange",sync);
      if (url) URL.revokeObjectURL(url);
      root.replaceChildren();
      root.setAttribute("data-message-file-retired","");
    },
  };
}

// Provider blobs belong to the displayed image. Never use a URL from a
// message. Release the temporary handle after decode, including failures.
async function picture(el, item, client, signal) {
  let src, credit;
  if (item.src) src = await mediaURL(item);
  else {
    const bytes = await onlinePicture(client,item,signal,text=>{ credit=text; });
    signal.throwIfAborted();
    src = URL.createObjectURL(bytes);
  }
  const img = el("img",{alt:label(item),src});
  try {
    await img.decode();
    signal.throwIfAborted();
    return {img,credit};
  } finally {
    if(!item.src) URL.revokeObjectURL(src);
  }
}

// A single observer serves the visible part of an open picker. Leaving a
// tile or closing the panel drops the work and the decoded picture.
function previewGrid(container, el, client) {
  const active = new Map();
  function leave(pick){
    active.get(pick)?.abort();
    active.delete(pick);
    pick.firstChild.replaceChildren(pick.item.emoji);
    pick.setAttribute("aria-label",pick.action);
    pick.setAttribute("aria-disabled","true");
  }
  async function load(pick){
    if(active.has(pick)||!pick.isConnected)return;
    const stop=new AbortController(), item=pick.item, art=pick.firstChild;
    active.set(pick,stop);
    pick.setAttribute("aria-disabled","true");
    pick.setAttribute("aria-label",pick.action);
    art.replaceChildren(item.emoji);
    try{
      const {img,credit}=await picture(el,item,client,stop.signal);
      if(stop.signal.aborted||!pick.isConnected)return;
      const preview=moves(item)&&(item.kind!=="gif"||reduced())?still(el,img,128):img;
      art.replaceChildren(preview);
      if(credit)art.append(el("span",{class:"pack-credit"},credit));
    }catch{
      if(stop.signal.aborted||!pick.isConnected)return;
      active.delete(pick);
      art.textContent="Retry";
      pick.setAttribute("aria-label","Retry "+label(item));
    }
    pick.removeAttribute("aria-disabled");
  }
  const observer = new IntersectionObserver(events=>{
    for(const {target:pick,isIntersecting} of events){
      if(isIntersecting)void load(pick);else leave(pick);
    }
  },{root:container,rootMargin:"100px"});
  return {
    tile(item,action,choose){
      const art=el("span",{class:"pack-art","aria-hidden":"true"},item.emoji);
      const pick=el("button",{type:"button",class:"pack-pick","aria-label":action,"aria-disabled":"true",
        onfocus:()=>{if(pick.hasAttribute("aria-disabled"))void load(pick);},
        onclick:()=>{if(pick.hasAttribute("aria-disabled"))return;if(active.has(pick))choose();else void load(pick);}},art);
      pick.item=item;pick.action=action;observer.observe(pick);
      return pick;
    },
    stop(){observer.disconnect();for(const pick of active.keys())leave(pick);},
  };
}

export function mountMediaPicker({root, host, fingerprint, el, field, trigger, chip, current, changed, signal, canAttach, attach, quick, submit}) {
  const client=host.klipy, ws=host.workspace||{};
  const enabled=()=>!!client?.enabled();
  const key=()=>"agentnet.messenger.media-choices.v1."+JSON.stringify([ws.id,ws.realm||ws.endpoint,fingerprint()]);
  const title=()=>client?.configured?"GIFs and stickers":"Stickers";
  let selected=null, activePanel, kind="sticker";
  mountedPickers++;
  function changedProvider(){
    trigger.setAttribute("aria-label",title());
    trigger.title=title();
    if(!client?.configured&&kind==="gif")kind="sticker";
    for(const box of root.querySelectorAll("[data-online-clip]"))box.resetClip();
    activePanel?.refresh();
  }
  const off=client?.subscribe(changedProvider);
  changedProvider();
  signal.addEventListener("abort",()=>{
    off?.();activePanel?.close();
    if(--mountedPickers===0)clearMediaURLs();
  },{once:true});
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",e=>{
    if(e.matches)for(const image of root.querySelectorAll(".media-motion"))image.pauseMedia?.();
  },{signal});

  function star(item,initial){
    const button=el("button",{type:"button",class:"pack-star","aria-label":"Favorite "+label(item)});
    const saved=()=>preferences(key()).favorites.includes(item.id);
    function refresh(on=saved()){
      button.setAttribute("aria-pressed",String(on));
      button.textContent=on?"★":"☆";
    }
    button.refreshStar=refresh;button.itemId=item.id;refresh(initial);
    button.onclick=()=>{
      const prefs=preferences(key());
      const rest=prefs.favorites.filter(id=>id!==item.id);
      prefs.favorites=rest.length===prefs.favorites.length?[item.id,...rest].slice(0,48):rest;
      remember(key(),prefs);
      for(const other of root.querySelectorAll(".pack-star"))if(other.itemId===item.id)other.refreshStar();
      activePanel?.favorites(item,button);
    };
    return button;
  }

  // Only canonical lines reach this mapper. An online clip loads without a
  // press as it comes near view, so a long history doesn't fetch every one.
  const nearView=new IntersectionObserver(seen=>{
    for(const {isIntersecting,target} of seen)if(isIntersecting){nearView.unobserve(target);target.loadClip?.();}
  },{rootMargin:"200px"});
  signal.addEventListener("abort",()=>nearView.disconnect(),{once:true});
  // Back online: a failed clip is asked for again once it is in view.
  addEventListener("online",()=>{for(const box of root.querySelectorAll("[data-online-clip=failed]"))box.resetClip();},{signal});
  function line(text, sending=false){
    const item=mediaFromText(text);
    if(!item)return null;
    const name=label(item), box=el("span",{class:"media-inline"});
    let request;
    const button=title=>el("button",{type:"button",class:"text-btn",onclick:load},title);
    async function load(){
      const stop=request=new AbortController();
      box.replaceChildren(el("span",{role:"status"},"Loading…"));
      try{
        const {img,credit}=await picture(el,item,client,stop.signal);
        if(!box.isConnected||stop.signal.aborted||signal.aborted)return;
        box.replaceChildren(moves(item)?motionButton(el,img,name,"media-inline-play"):img,star(item));
        if(!item.src)box.append(el("span",{class:"pack-credit"},credit?"KLIPY · "+credit:"KLIPY"));
      }catch{
        if(stop.signal.aborted)return;
        box.replaceChildren(button("Retry "+name));
        if(!item.src)box.setAttribute("data-online-clip","failed");
      }
    }
    if(item.src)load();
    else{
      box.setAttribute("data-online-clip","");
      box.resetClip=()=>{
        request?.abort();
        nearView.unobserve(box);
        box.setAttribute("data-online-clip","");
        if(enabled()){box.replaceChildren(el("span",{role:"status"},"Loading…"));nearView.observe(box);}
        else box.replaceChildren(name,el("span",{},client?.configured?"KLIPY is off on this device.":"Online media is off for this workspace."));
      };
      box.loadClip=load;
      if(sending&&enabled())load();else box.resetClip();
    }
    return box;
  }

  function select(item){
    selected=item;
    chip.hidden=!item;
    if(!item){chip.replaceChildren();return;}
    chip.replaceChildren(line(mediaText(item),true),el("strong",{},label(item)),el("button",{
      type:"button",class:"icon-btn","aria-label":"Remove "+label(item),onclick:()=>{
        select(null);changed();field.focus();
      }},"×"));
  }
  function open(react){
    if(activePanel || (!react && (field.disabled||trigger.disabled)))return;
    const origin=current();
    const ready=()=>origin===current()&&!signal.aborted&&!field.disabled&&!trigger.disabled;
    const instant=()=>!selected&&!field.value&&quick();
    const tabs=el("div",{class:"pack-tabs",role:"group","aria-label":"Media type"});
    const search=el("input",{type:"search",autocomplete:"off"});
    const grid=el("div",{class:"pack-results"});
    const nav=el("div",{class:"pack-nav"});
    const own=el("button",{type:"button",class:"pack-own text-btn",onclick:()=>{
      if(ready()&&canAttach()){panel.close();attach();}
    }},"Add your own");
    const shortcuts=el("div",{class:"pack-shortcuts",role:"group","aria-label":"Search shortcuts"});
    for(const [word,emoji] of [["love","♡"],["yes","👍"],["no","👎"],["party","🎉"],["happy","😀"],["sad","😢"]]){
      shortcuts.append(el("button",{type:"button","aria-label":"Search for "+word,onclick:()=>{search.value=word;draw();}},emoji));
    }
    const offer=el("div",{class:"pack-offer"});
    const close=el("button",{type:"button",class:"icon-btn",onclick:()=>panel.close()},"×");
    const panel=el("dialog",{class:"pack-dialog",onkeydown:e=>e.stopPropagation()},
      el("div",{class:"pack-header"},tabs,close),el("div",{class:"pack-search"},search,shortcuts),offer,grid,el("div",{class:"pack-footer"},nav,own));
    const previews=previewGrid(grid,el,client);
    let starred;
    let view=react?"emoji":kind, timer, request, asked=false;
    function add(item){
      if(!ready()||!item.src&&!enabled()){panel.close();return;}
      const send=instant();
      select(item);
      const prefs=preferences(key());
      prefs.recent=[item.id,...prefs.recent.filter(id=>id!==item.id)].slice(0,8);
      remember(key(),prefs);panel.close();changed();field.focus();
      if(send)submit();
    }
    function tile(item){
      const pick=previews.tile(item,(instant()?"Send ":"Add ")+label(item),()=>add(item));
      const shape=item.width>item.height*1.3?" wide":item.height>item.width?" tall":"";
      return el("div",{class:"pack-tile"+shape},pick,star(item,starred.has(item.id)));
    }
    function emojiPick(emoji){
      panel.close();
      if(origin!==current()||signal.aborted)return;
      if(react){react(emoji);return;}
      if(!ready())return;
      field.setRangeText(emoji,field.selectionStart,field.selectionEnd,"end");
      field.dispatchEvent(new Event("input",{bubbles:true}));
      recordReaction(emoji);field.focus();
    }
    function jump(title,heading,icon){
      nav.append(el("button",{type:"button",title,"aria-label":"Go to "+title,onclick:()=>{
        grid.scrollTop+=heading.getBoundingClientRect().top-grid.getBoundingClientRect().top;
      }},icon));
    }
    function section(title,items,icon){
      if(!items.length)return;
      const heading=el("h3",{},title);
      grid.append(heading,el("div",{class:"pack-grid"},items.map(tile)));
      if(icon)jump(title,heading,icon);
    }
    function stop(){
      clearTimeout(timer);request?.abort();previews.stop();
    }
    function refresh(){
      search.value="";asked=false;
      if(view==="gif"&&!client?.configured)view=kind="sticker";
      const name=react?"Choose a reaction":title();
      panel.setAttribute("aria-label",name);
      close.setAttribute("aria-label","Close "+name);
      draw();
    }
    function draw(){
      stop();
      const active=request=new AbortController();
      const live=()=>!active.signal.aborted && panel.open && !signal.aborted;
      const query=search.value.trim(), match=query.toLowerCase();
      own.hidden=react||view==="emoji"||!canAttach();
      starred=new Set(preferences(key()).favorites);
      const online=view!=="emoji"&&enabled();
      search.placeholder=online?"Search KLIPY":view==="emoji"?"Search emoji":"Search";
      search.setAttribute("aria-label",search.placeholder);
      shortcuts.hidden=!online||!!query;
      search.disabled=view==="gif"&&!online;
      const buttons=react?[["emoji","Emoji"]]:[["emoji","Emoji"],["sticker","Stickers"]];
      if(!react&&client?.configured)buttons.push(["gif","GIFs"]);
      tabs.replaceChildren(...buttons.map(([id,text])=>el("button",{type:"button","aria-pressed":String(view===id),onclick:()=>{
        if(view===id)return;
        view=id; if(!react)kind=id;
        refresh();tabs.querySelector('[aria-pressed="true"]').focus();
      }},text)));
      grid.replaceChildren();grid.scrollTop=0;nav.replaceChildren();offer.replaceChildren();
      if(view==="emoji"){
        grid.append(el("span",{role:"status"},"Loading emoji…"));
        import("./media-pack-data.mjs").then(({emojiData})=>{
          if(!live())return;
          grid.replaceChildren();
          const groups=["Smileys","People","","Animals","Food","Travel","Activities","Objects","Symbols","Flags"];
          const available=new Map(emojiData.map(row=>[row[0],row]));
          function group(name,rows,icon){
            if(!rows.length)return;
            const heading=el("h3",{},name);
            grid.append(heading,el("div",{class:"pack-emoji"},rows.map(([emoji,text])=>
              el("button",{type:"button",title:text,"aria-label":(react?"React ":"Insert ")+emoji,onclick:()=>emojiPick(emoji)},emoji))));
            if(!query)jump(name,heading,icon);
          }
          if(query){
            group("Results",emojiData.filter(([e,name,,tags])=>(e+" "+name+" "+tags).toLowerCase().includes(match)));
            if(!grid.children.length)grid.append(el("p",{role:"status"},"No matching emoji."));
          }else{
            group("Frequently used",reactionChoices([],50).map(e=>available.get(e)).filter(Boolean),"◷");
            groups.forEach((name,i)=>{
              const rows=emojiData.filter(row=>row[2]===i);
              if(rows.length)group(name,rows,rows[0][0]);
            });
          }
        }).catch(()=>{if(live())grid.replaceChildren(el("button",{type:"button",onclick:draw},"Retry loading emoji"));});
        return;
      }
      if(client?.configured){
        const toggle=(name,action)=>el("button",{type:"button",class:"text-btn",onclick:action},name);
        const enable=()=>{try{client.consent(true);}catch(e){offer.append(el("p",{role:"alert"},e.message));}};
        if(online)offer.append(el("strong",{},"KLIPY"),toggle("Turn off KLIPY",()=>{try{client.consent(false);}catch(e){offer.append(el("p",{role:"alert"},e.message));}}));
        else if(asked||view==="gif")offer.append(el("p",{},"KLIPY sees your IP address, searches and the clips you view, and can use them for ads. Chat text stays private."),
          toggle("Turn on KLIPY",enable),toggle("Cancel",()=>{asked=false;if(view==="gif")kind=view="sticker";draw();}));
        else offer.append(toggle("Search online",()=>{asked=true;draw();}));
      }
      const local=mediaPack.filter(item=>item.kind===view);
      if(query){
        section("Stickers",local.filter(item=>[item.name,item.emoji,item.keywords,item.pack].join(" ").toLowerCase().includes(match)));
      }else{
        const prefs=preferences(key()),seen=new Set();
        const items=ids=>ids.map(savedItem).filter(item=>{
          if(!item||item.kind!==view||(!item.src&&!online)||seen.has(item.id))return false;
          seen.add(item.id);return true;
        });
        for(const [name,list,icon] of [["Favorites",prefs.favorites,"★"],["Recent",prefs.recent,"◷"]]){
          const saved=items(list);
          section(name,saved.filter(item=>item.src),icon);
          section(name+" · KLIPY",saved.filter(item=>!item.src),icon);
        }
        for(const pack of new Set(local.map(item=>item.pack))){
          const all=local.filter(item=>item.pack===pack&&!seen.has(item.id));
          if(all.length)section(pack,all,all[0].emoji);
        }
      }
      if(!online){
        if(query&&!grid.children.length)grid.append(el("p",{role:"status"},"No matching stickers."));
        return;
      }
      const heading=el("h3",{},query?"From KLIPY":"Trending on KLIPY");
      const results=el("div",{class:view==="gif"?"pack-mosaic":"pack-grid"});
      const status=el("div",{role:"status"});
      grid.append(heading,results,status);
      if(!query)jump("KLIPY",heading,"KLIPY");
      async function page(index){
        if(!live())return;
        status.textContent="Loading from KLIPY…";
        try{
          const reply=await client.search(view,query,index,active.signal);
          if(!live())return;
          results.append(...reply.items.map(value=>tile(onlineItem(value))));
          status.textContent=results.children.length?"":"Nothing on KLIPY.";
          if(reply.more)status.append(el("button",{type:"button",class:"text-btn",onclick:()=>page(index+1)},"Load more"));
        }catch(e){
          if(live())status.replaceChildren(el("p",{role:"alert"},e.message),el("button",{type:"button",class:"text-btn",onclick:()=>page(index)},"Try again"));
        }
      }
      timer=setTimeout(()=>page(1),query?300:0);
    }
    activePanel={refresh,close:()=>panel.close(),favorites(item,button){
      if(search.value || !item.src)return;
      const y=grid.scrollTop;
      draw();grid.scrollTop=y;
      [...grid.querySelectorAll(".pack-star")].find(b=>b.itemId===item.id)?.focus({preventScroll:true});
    }};
    search.oninput=draw;
    panel.addEventListener("close",()=>{stop();activePanel=null;panel.remove();},{once:true});
    root.append(panel);refresh();panel.showModal();
    if(!search.disabled&&!matchMedia("(pointer: coarse)").matches)search.focus();
  }
  trigger.addEventListener("click",()=>open(),{signal});
  return {
    line,
    openEmoji(react){open(react);},
    hasContent() { return !!selected || !!field.value; },
    value() { return selected ? (field.value ? field.value+"\n\n" : "")+mediaText(selected) : field.value; },
    restore(text) {
      const {caption, item} = splitMediaDraft(text);
      field.value=caption;
      select(item);
    },
  };
}
