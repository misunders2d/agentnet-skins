import { mediaFromText, mountMediaPicker,splitMediaDraft,mediaText,mediaSummary,motionButton,isAnimatedImageBytes,draftPicture,mountAnimation} from './media-picker.mjs';
import {installHint, installLink} from './assistant-setup.mjs';
import {watchVisibleRows} from './visible-rows.mjs';
import {nativeActivityDetail} from './native-activity.mjs';
import {mountVideoFile,videoFileName} from './video-file.mjs';
import {mountFileFetch,waitsForTap} from './file-fetch.mjs';
import {sniffVideo} from './pictures.mjs';
import {unreadReview} from './unread-review.mjs';
import {inviteHistorySince,mountSchedule} from './schedule.mjs';
import { composerFollowup, currentComposerFollowup, composerReplyFollowup, replyFollowupAgent, currentDirectComposerFollowup, sameFollowup, concreteAgentLabel, directBinding, directChatKey, sameDirectAgent, ComposerRecovery, directTopicQuery, directAgentKey } from "./composer-followup.mjs";
import { nativeRequestItem } from "./native-request.mjs";
import { reactionChoices, recordReaction, humanReactionOrder } from "./reaction-preferences.mjs";
import {collectiveOptions, parseCollective, collectiveHref} from './collective-mentions.mjs';
import { maskSpoilers, previewText, portableLink } from "./link-text.mjs";
import { captureMessageEdits, formattingField, restoreMessageEdits } from "./text-formatting.mjs";
import { connectMessageFiles, historyPaging, messageContext, messageFileSlot, placeMessageRows } from "./choices.mjs";
import { captureMessageSpoilers, messageCopyLinks, messageMarkdown, mountLinkActions, parseQuote, quoteLeaves, quoteMatches, quotedBody, inlineQuote as answerBody, replyText, restoreMessageSpoilers, samePickedQuote, selectedQuote, rangeQuote, sliceQuote, quoteMax, shownWithoutMarker, withQuoteOf } from "./message-markdown.mjs";
function niceGoogleDevice(address) { const name = String(address || "").split("/").pop() || "device"; return name.charAt(0).toUpperCase() + name.slice(1); }
import { avatarPicture, openPictureEditor, pastePictures } from "./pictures.mjs";
import { moveOneTopic, topicControls, topicNeedsYouItems, personRoots, personTopicEntries, mainPreferences } from './topics.mjs';
import { stashShelf } from './stashes.mjs';
import { pendingSends, pendingTopic, sendID, groupedSends } from "./optimistic.mjs";
import { markup } from './template.mjs';
import manifest from './manifest.mjs';
const mounted = new WeakMap();
// ---- people words (MEL-529, MEL-525) -------------------------------------
// Pure helpers over the host's overview: a device is an agent only when it
// says it runs one (overview.agent_devices; me.agent for this one); people
// see a person and a device, never an address (the address stays in the
// title, as a verified detail); a name shared with another person, or only
// listed by the server, shows its key's first group. The same rules as
// Comic's model.ts and the vectors in internal/ui/testdata/device_words.json.
const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const deviceSpecial = { iphone: "iPhone", ipad: "iPad", imac: "iMac", mac: "Mac", macbook: "MacBook" };
function deviceWords(address) {
  const s = String(address || ""), i = s.indexOf("/");
  return (i < 0 ? s : s.slice(i + 1)).split("-").filter(Boolean)
    .map((w, j) => deviceSpecial[w.toLowerCase()] || (j === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(" ");
}
function runsAgentIn(o, address) {
  if (!o || !address) return false;
  if (address === o.me.address) return !!o.me.agent;
  return (o.agent_devices || []).includes(address);
}
const shortKeyOf = (fp) => String(fp || "").replace(/^SHA256:/i, "").trim().split(/[-\s]/)[0] || "";
// whoParts: { name, device, key } for a device address ("You", "Pixel", "").
function whoParts(o, address) {
  const device = deviceWords(address);
  if (!o) return { name: address, device: "", key: "" };
  if (address === o.me.address) return { name: "You", device, key: "" };
  const holds = (p) => !!p && (p.address === address || (p.devices || []).some((d) => d.address === address));
  const p = holds(o.person) ? o.person : (o.people || []).find(holds);
  if (!p) return { name: device || address, device: "", key: "" };
  if (o.person && (p === o.person || (p.person && p.person === o.person.person))) return { name: "You", device, key: "" };
  const label = String(p.label || "").trim().toLowerCase(), same = (x) => (x.person && x.person === p.person) || x.address === p.address;
  const clash = !!label && [o.person, ...(o.people || [])].some((x) => x && !same(x) && String(x.label || "").trim().toLowerCase() === label);
  const fp = ((p.devices || []).find((d) => d.address === address) || {}).fingerprint || (p.address === address ? p.fingerprint : "") || "";
  return { name: p.label || device, device, key: clash || p.state === "listed" ? shortKeyOf(fp) : "" };
}
// whoTextIn: "Vitalii · Phone", "You · Pixel", "Sergey · 19c77bce · Box".
function whoTextIn(o, address) {
  const w = whoParts(o, address);
  return [w.name, w.key, w.device].filter(Boolean).join(" · ");
}
// devicesText: a person's devices in words, "on Desk, Phone", never addresses.
function devicesText(p) {
  return "on " + (p.devices && p.devices.length ? p.devices : [{ address: p.address }]).map((d) => deviceWords(d.address)).join(", ");
}
// whoMatches: search finds a device by its address or by who it is in words
// ("sergey" finds admin/pixel, shown as "Sergey · Pixel"); q is lower case.
function whoMatches(o, address, q) {
  return String(address || "").toLowerCase().includes(q) || whoTextIn(o, address).toLowerCase().includes(q);
}
// ---- end of people words
export async function mount(root, host) {
  if (host.version !== 1) throw new Error('Classic requires AgentNet host API v1');
  await unmount(root);
  const doc = new DOMParser().parseFromString(markup, 'text/html');
  root.replaceChildren(...doc.body.childNodes);
  root.classList.add('classic-root');
  root.style.visibility = 'hidden';
  root.lang = navigator.language || 'en';
  const stop = createClassic(root, host);
  mounted.set(root, stop);
  const reveal = () => { if (mounted.get(root) === stop) root.style.removeProperty('visibility'); };
  // Let the host route a cold Android notification while the overview loads.
  if (host.platform === 'android') { void stop.ready.then(reveal); return; }
  await stop.ready;
  reveal();
}
export async function unmount(root) { const stop = mounted.get(root); if (stop) { mounted.delete(root); stop(); } }
function createClassic(root, host) {
let currentHost = host, alive = true;
const abort = new AbortController(), cleanups = [], timers = new Set();
const nativeResponses = new Map(); cleanups.push(() => nativeResponses.clear());
const nativeDropZones = new Map();
cleanups.push(() => {
  for (const draft of Object.values(state.drafts)) for (const file of draft.files || []) if (file.nativeReading) { file.nativeReading = false; file.nativeError = "Attachment interrupted. Remove it and drop it again."; }
  for (const file of state.files) if (file.nativeReading) { file.nativeReading = false; file.nativeError = "Attachment interrupted. Remove it and drop it again."; }
});
if (typeof host.onFileDrop === "function") cleanups.push(host.onFileDrop(drop => {
  for (const [zone, accept] of [...nativeDropZones].reverse()) {
    if (!zone.isConnected) { nativeDropZones.delete(zone); continue; }
    const r = zone.getBoundingClientRect();
    const hit = zone.getRootNode().elementFromPoint(drop.x, drop.y);
    if (r.width && r.height && drop.x >= r.left && drop.x <= r.right && drop.y >= r.top && drop.y <= r.bottom && hit && zone.contains(hit)) return accept(drop);
  }
  return false;
}));

const on = (target, kind, handler) => target.addEventListener(kind, handler, {signal: abort.signal});
const setTimeout = (fn, ms) => { const timer = globalThis.setTimeout(() => { timers.delete(timer); if (alive) fn(); }, ms); timers.add(timer); return timer; };
// AgentNet messenger page. Text from anyone is inserted as text nodes only.
// Every change goes through the server's actions, which use the same client
// operations and rules as the command line; the page decides nothing itself.
"use strict";

const $ = (id) => root.querySelector("#" + CSS.escape(id));
const topicSelections={},topicFresh={};
const choosePersonMain=mainPreferences(currentHost.workspace.id,()=>root.ownerDocument.defaultView.localStorage);
function flatTopicScope(t) {
 const roots=personRoots(state.overview,t),main=choosePersonMain(roots,t?.peer?.person);
 return main?{roots,main,view:t}:null;
}
async function choosePersonTopic(conv,topic) {
 state.messageOpening=null;
 topicSelections[conv]=topic||'';topicFresh[conv]=false;if(conv===state.dm)selectReadTopic();
 if(conv===state.dm&&root.classList.contains('show-conv')){setDMReply(null);renderDMBody(false);markDMRead();}else await openDM(conv);
}
function openPersonMain(p,dms) {
 const main=choosePersonMain(dms,p.person);
 if(main){void choosePersonTopic(main,'');return true;}return false;
}
const sends = pendingSends(host, () => { if (alive) renderBody(false); });
const olderHistory = historyPaging({
  el, current: () => alive && state.dm === state.dmData?.id ? state.dmData : null,
  host: () => currentHost, send: (id, owner) => api("/api/dm/history/older", { id }, owner),
  redraw: () => { if (alive) renderDMBody(false); },
});
const state = { contentRevision:0, reviewOpen:false, scheduleReady:false, scheduleBlocking:false, thread: null, data: null, seq: -1, answering: null, lastSeen: {}, presence: {},
  drafts: {}, draftKey: null, replyReceiver: null, replyReceiverHost: null, receiverCatalog: null, receiverCatalogSeq: 0, receiverBindings: [], sending: false, hub: null, hubUp: null, query: "", singlesOpen: {}, directoryOpen: false,
  dm: null, dmData: null, dmReply: null, dmAgent: null, seenReported: {}, pendingOpen: null, clickedAtStart: null,
  files: [], opened: [], downloads: {}, pendingTopicDismiss: {}, contactView: "recent", contactLimit: 20,
  version: "", updating: false, newVersion: "", dialogRestore: null, dialogBusy: false, gen: 0, switching: null, capturedFor: null };


function handleBack() {
    const top = [...root.querySelectorAll('dialog[open]')].at(-1);
    if (top) {
      if (top.id !== 'dialog' || !state.dialogBusy) {
        const cancel = new Event('cancel', {cancelable:true});
        if (top.dispatchEvent(cancel)) top.close();
      }
      return true;
    }
    if (inlineQuote) { inlineQuote.cancel(); return true; }
    if (mentionView) { closeMentions(); return true; }
    if (!$('review').hidden) { toggleReview(false); return true; }
    if (root.classList.contains('show-conv')) { void backOneLevel(); return true; }
    if (state.contactView === 'people' || state.contactView === 'agents') { selectSection('chats'); return true; }
    return false;
}
if (host.onBack) cleanups.push(host.onBack(handleBack));

// Personal attention shares the existing open-topic read bookkeeping. Only
// explicit navigation arms generations; refreshes never create another visit.
function attentionKey(m){return m.attention?JSON.stringify([m.id,m.attention.rev,m.attention.writer]):m.id;}
function attentionRows(t,kind,rows=t?.messages||[]){
 if(!t)return [];
 const topic=topicFresh[t.id]?'':topicSelections[t.id]||'';
 return rows.filter(m=>!m._local&&!m.hidden&&!m.deleted&&!m.sub&&!m.event&&!m.topic_event&&['message','question','task','answer','result'].includes(m.kind)&&!(m.kind==='message'&&m.status==='review_notice'&&!m.reply_to&&!(m.attachments||[]).length)&&(kind!=='dm'||(m.topic||'')===topic));
}
function leaveReadVisit(){state.closeComposerTools?.();++unreadRequest;retireVisibleRead();retireViewMedia();retireSchedule();state.readVisit=null;}
function enterReadVisit(kind,id,explicit=true){
 if(!id){leaveReadVisit();return null;}
 if(kind==='thread'&&state.data?.messages?.some(m=>m.id===id))id=state.data.id||id;
 const topic=kind==='dm'?(topicFresh[id]?'':topicSelections[id]||''):'',scope=JSON.stringify([kind,id,topic]);
 const old=state.readVisit;
 if(old?.host===currentHost&&old.scope===scope)return old;
 state.closeComposerTools?.();
 retireVisibleRead();retireViewMedia();retireSchedule();
 const same=old?.host===currentHost&&old.kind===kind&&old.id===id;
 const pending=same&&(old.entering||old.loading>0);
 const view=same&&kind==='dm'&&old.fresh===state.dmData?state.dmData:null;
 const read=pending?old:{kind,id,host:currentHost,loading:0};
 Object.assign(read,{scope,topic,entryPinned:false,visible:new Set(),firstUnread:undefined,landed:false,target:null,entry:new Map(),pending:new Set(),done:new Set(),entering:explicit,fresh:view});
 state.readVisit=read;
 // A local topic transition can reuse the already committed full fresh view.
 // While its first GET is pending, keep that entry object for the same GET.
 if(explicit&&view&&!pending){read.entry=new Map(attentionRows(view,kind).filter(m=>m.attention).map(m=>[m.id,attentionKey(m)]));read.entering=false;read.firstUnread=attentionRows(view,kind).find(m=>m.unread)?.id||'';}
 return read;
}
function commitReadView(read,t,kind,fresh){
 if(!read||state.readVisit!==read||read.host!==currentHost||read.kind!==kind||!fresh||kind==='dm'&&read.id!==t.id)return;
 if(kind==='thread'){read.id=t.id;read.scope=JSON.stringify([kind,t.id,'']);}
 read.fresh=t;
 if(read.firstUnread===undefined)read.firstUnread=attentionRows(t,kind).find(m=>m.unread)?.id||'';
 if(read.entering){read.entry=new Map(attentionRows(t,kind).filter(m=>m.attention).map(m=>[m.id,attentionKey(m)]));read.entering=false;}
}
async function markPersonalRead(t,kind){
 const read=state.readVisit,host=currentHost;
 if(!readAllowed(read,t,kind))return;
 const scope=read.scope,pending=read.pending,done=read.done;
 const rows=attentionRows(t,kind).filter(m=>read.visible.has(m.id)).filter(m=>{
  const key=attentionKey(m);
  return !pending.has(key)&&!done.has(key)&&(m.attention?read.entry.get(m.id)===key:m.unread||kind==='thread'&&m.dir==='out');
 });
 if(!rows.length)return;
 const ids=[...new Set(rows.map(m=>m.id))],attention=Object.fromEntries(rows.filter(m=>m.attention).map(m=>[m.id,{rev:m.attention.rev,writer:m.attention.writer}]));
 rows.forEach(m=>pending.add(attentionKey(m)));
 try{
  await api('/api/act',{do:'read',ids,...(Object.keys(attention).length?{attention}:{})},host);
  if(alive&&state.readVisit===read&&read.scope===scope&&host===currentHost){rows.forEach(m=>{done.add(attentionKey(m));done.add(m.id);});if(kind==='dm')void refetch(false);}
 }catch{}finally{rows.forEach(m=>pending.delete(attentionKey(m)));}
}
function canMarkPersonal(m,conv){
 const kind=conv?'dm':'thread',view=conv?state.dmData:state.data;
 return !!view&&!view.read_only&&!view.readOnly&&!(kind==='dm'&&dmVisitor(view))&&(conv?state.dm===conv&&view.id===conv:!state.dm)&&attentionRows(view,kind,[m]).length>0;
}
async function markPersonalUnread(m,conv,fromHere){
 if(!canMarkPersonal(m,conv))return;
 const host=currentHost,kind=conv?'dm':'thread',view=conv?state.dmData:state.data,rows=attentionRows(view,kind),index=rows.findIndex(row=>row.id===m.id);
 if(index<0)return;
 const ids=[...new Set((fromHere?rows.slice(index):[rows[index]]).map(row=>row.id))];
 try{await api('/api/act',{do:'unread',id:m.id,ids},host);if(alive&&host===currentHost)void refetch(false);}catch(e){announce(e.message);}
}
function selectReadTopic(){if(state.dm)return enterReadVisit('dm',state.dm,true);}


// A send may finish after this root was unmounted. Workspace renderer state
// holds its activity; completion updates only the currently mounted view.
const skinKey = manifest.id;
const pendingKey = skinKey + "Pending";
const ownSkin = (id) => id === manifest.id || id === "local:" + manifest.id;
const workspaceState = currentHost.workspaces?.state?.(currentHost.workspace.id);
const pending = workspaceState ? (workspaceState[pendingKey] ??= {busy: false}) : {busy: false};
const pendingChanged = () => { if (alive) syncComposer(); };
const pendingAccepted = ({key, text, files, reply, answering}) => {
  if (!alive || state.draftKey !== key || !samePickedQuote(state.dmReply?.fragment,reply?.fragment)) return;
  if (mediaDraft.value() === text) { mediaDraft.restore(''); grow(); state.typedFor = null; state.mentions = []; state.mentionText = ''; }
  if (reply && state.dmReply?.id === reply.id && samePickedQuote(state.dmReply.fragment,reply.fragment)) setDMReply(null);
  if (answering && state.answering?.id === answering.id) setAnswering(null);
  dropFiles(files); keepDraft();
};
pending.changed = pendingChanged; pending.accepted = pendingAccepted;
Object.defineProperty(state, 'sending', {get: () => pending.busy, set: value => {pending.busy = value; pending.changed?.();}});

const mediaDraft = mountMediaPicker({
  host, fingerprint:()=>state.overview?.me?.fingerprint,
  quick:()=>state.dm && !state.files.length && !state.dmReply && !state.dmAgent && !state.answering &&
    !selectedAgentPIDs().length && !topicFresh[state.dm] && !state.sending && !groupContextWaiting(),
  submit:()=>void send(),
  root, el, field:$("body"), trigger:$("media-picker"), chip:$("media-chip"), signal:abort.signal,
  canAttach:() => filesAllowed(), attach:() => $("file-input").click(),
  current:() => JSON.stringify([state.gen,state.draftKey,targetId(),topicSelections[state.dm],topicFresh[state.dm],state.dmReply?.id,state.answering?.id]),
  changed() { noteTyping(); closeMentions(); keepDraft(); syncComposer(); },
});

const modules = { typing: () => import('./typing.mjs'), drivespace: () => import('./drivespace.mjs'),
  'drivespace-setup': () => import('./drivespace-setup.mjs'), 'assistant-setup': () => import('./assistant-setup.mjs') };
const moduleOf = (name) => modules[name]();

// present flattens children and drops the ones a condition left out (false,
// null, undefined, ""), so they never reach the page as text.
const present = (list) => list.flat(Infinity).filter((k) => k !== undefined && k !== null && k !== false && k !== "");
const node = (k) => typeof k === "string" ? document.createTextNode(k) : k;

// fill replaces an element's children; use it instead of replaceChildren.
function fill(parent, ...kids) {
  parent.replaceChildren(...present(kids).map(node));
  return parent;
}

function revisionKeyOf(m) {
  return typeof m?.revision_key === "string" && m.revision_key ? m.revision_key : "";
}
function revisionToken(rev, revKey = "") {
  const n = Number(rev || 0);
  return revKey ? n + ":" + revKey : String(n);
}
function revisionTokenOf(m) {
  return revisionToken(m?.revision || 0, revisionKeyOf(m));
}
function fileCacheKey(dir, id, idx, rev, revKey = "") {
  return JSON.stringify([dir || "", id || "", idx, Number(rev || 0), revKey || ""]);
}
function sameEditSource(a, b) {
  return !!a && !!b && a.dir === b.dir && a.revision === b.revision && a.text === b.text && a.files === b.files;
}
function isStaleEditError(error) {
  return error?.status === 409 || /edited elsewhere|review the latest|stale revision|revision.*(changed|mismatch|conflict)/i.test(error?.message || "");
}
function isCurrentFileRevision(id, dir, rev, revKey = "") {
  const view = state.dm ? state.dmData : state.data;
  const live = view?.messages?.find(x => x.id === id && (x.dir === dir || (state.dm && humanGroup(view) && (x.synced_from || x.via) && dir === "in")));
  if (!live) return true;
  return !live.deleted && Number(live.revision || 0) === Number(rev || 0) && revisionKeyOf(live) === (revKey || "");
}
function restoreTimelineEdits(edits, container, focused, view) {
  const matching = [];
  let restoreFocus;
  for (const edit of edits) {
    const { box } = edit;
    if (container.contains(box)) continue;
    box.followStored?.(view);
    const row = container.querySelector(box.messageSelector);
    const bubble = row?.matches(".bubble, .zoom-message") ? row : row?.querySelector(".bubble");
    const body = bubble?.querySelector(".body") || null;
    const next = body?.editSource || bubble?.editSource;
    const previous = box.editSource || box.originalBody?.editSource;
    if (bubble && box.dataset.stale !== "true" && sameEditSource(next, previous)) {
      matching.push(edit);
      continue;
    }
    const live = (view?.messages || []).find(x => x.id === box.editMessageId && x.dir === previous?.dir) || null;
    if (bubble && box.markStaleEdit?.(bubble, live)) {
      if (box.contains(focused)) restoreFocus = focused.closest("dialog") ? box.querySelector("textarea") : focused;
    } else {
      box.cleanupEdit?.();
    }
  }
  const restored = matching.length > 0 && restoreMessageEdits(matching, container, focused);
  if (!restored && restoreFocus) restoreFocus.focus({ preventScroll: true });
  return restored || !!restoreFocus;
}

// Keep unchanged rows and restore reaction pickers on redrawn rows in the
// exact host/chat/topic.
function fillTimeline(timeline, key, view, ...kids) {
  const host=currentHost,previous=timeline.pickerScope,opened=new Map();
  const active=timeline.getRootNode().activeElement;
  const context=messageContext(view);
  const sameView=previous?.host===host&&previous.key===key&&previous.context===context;
  const edits=sameView ? captureMessageEdits(timeline) : [];
  if(!sameView)for(const box of timeline.querySelectorAll('.edit-box'))box.cleanupEdit?.();
  const spoilers=sameView ? captureMessageSpoilers(timeline,active) : null;
  if(sameView){
    for(const picker of timeline.querySelectorAll('.react-pick[open]')){
      const message=picker.closest('.msg[id]');if(!message)continue;
      opened.set(message.id,picker.contains(active)?{tag:active.tagName,label:active.getAttribute('aria-label'),text:active.textContent}:null);
    }
  }
  placeMessageRows(timeline, present(kids), sameView, view.messages);
  connectMessageFiles(timeline);
  timeline.pickerScope={host,key,context};
  restoreTimelineEdits(edits, timeline, active, view);
  if(spoilers)restoreMessageSpoilers(timeline,spoilers);
  for(const picker of timeline.querySelectorAll('.react-pick')){
    const id=picker.closest('.msg[id]')?.id;if(!opened.has(id))continue;
    picker.open=true;
    const focus=opened.get(id);
    if(focus){
      const target=[picker,...picker.querySelectorAll('summary,button')].find(node=>node.tagName===focus.tag&&node.getAttribute('aria-label')===focus.label&&node.textContent===focus.text);
      target?.focus({preventScroll:true});
    }
  }
  return timeline;
}

// el builds an element; string children become text nodes.
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of present(kids)) e.append(node(k));
  return e;
}

// Every operation keeps the host it started with.
async function api(path, body, host = currentHost) { return host.api(path, body); }
function openTopicNeedsItem(item) {
  if (!item) return;
  if (item.conv) { void openMessage({ id: item.id, conv: item.conv }); return; }
  if (item.topic) { void openThread(item.topic, item.id); }
}
function liveTopicViewFor(item) {
  if (item.conv) {
    if (state.dmData?.id === item.conv) return state.dmData;
    return topicUI.viewFor?.(item.conv) || null;
  }
  if (state.data && (state.data.id === item.topic || state.data.topic?.id === item.topic)) return state.data;
  return null;
}
function liveTopicPendingIDs(item, view) {
  if (item.conv) {
    if (!view) return [];
    if (!item.topic) return view.main_topic?.pending_ids || [];
    return (view.topics || []).find(t => t.id === item.topic)?.pending_ids || [];
  }
  if (view?.topic?.id === item.topic) return view.topic.pending_ids || [];
  return (state.overview?.threads || []).find(t => t.id === item.topic)?.pending_ids || [];
}
function liveTopicExists(item, view) {
  if (item.conv) {
    if (!view || view.frozen) return false;
    if (!item.topic) return true;
    return (view.topics || []).some(t => t.id === item.topic);
  }
  if (!item.peer || !item.topic) return false;
  if (view) return view.id === item.topic || view.topic?.id === item.topic;
  return (state.overview?.threads || []).some(t => t.id === item.topic && t.peer === item.peer);
}
function findLiveTopicNeedsItem(item, { includeDismissed = false } = {}) {
  if (!item || !item.id) return null;
  const view = liveTopicViewFor(item);
  if (!liveTopicExists(item, view)) return null;
  const items = topicNeedsYouItems({
    conv: item.conv || "",
    peer: item.peer || "",
    topic: item.topic || "",
    pendingIDs: liveTopicPendingIDs(item, view),
    view,
    overview: state.overview,
    dismissed: includeDismissed ? null : state.pendingTopicDismiss,
  });
  return { live: items.find(x => x.id === item.id) || null, view };
}
function prunePendingTopicDismiss() {
  const keys = Object.keys(state.pendingTopicDismiss);
  if (!keys.length) return;
  const ws = wsNow();
  for (const id of keys) {
    const d = state.pendingTopicDismiss[id];
    if (!d || d.ws !== ws) { delete state.pendingTopicDismiss[id]; continue; }
    if (!d.saved) continue;
    const found = findLiveTopicNeedsItem(d, { includeDismissed: true });
    const stillOld = !!found?.live && found.live.version === d.version &&
      (d.offscreen ? (state.overview?.seq || 0) <= d.seq : (found.view?.seq || 0) <= d.viewSeq);
    if (!stillOld) delete state.pendingTopicDismiss[id];
  }
}
function resolveTopicNeedsItem(item) {
  if (!item || !item.canResolve || !item.id) return;
  const host = currentHost, gen = state.gen, ws = wsNow();
  const capturedDM = state.dm || "", capturedThread = state.thread || "";
  const capturedTopicSel = capturedDM ? (topicSelections[capturedDM] || "") : "";
  const initial = findLiveTopicNeedsItem(item);
  if (!initial?.live || !initial.live.canResolve || (item.version && initial.live.version !== item.version)) {
    announce("This request changed and can no longer be marked as handled here.");
    topicUI.repaint();
    return;
  }
  const expectedVersion = initial.live.version;
  const target = { ...item, version: expectedVersion, offscreen: !!initial.live.offscreen };
  dialog({
    title: "Mark as handled?",
    ok: "Mark as handled",
    body: [el("p", {}, "No reply is sent and the request is not run again. A closed status may sync to participants and your other devices. Other pending requests stay untouched.")],
    run: async () => {
      if (!alive || host !== currentHost || gen !== state.gen || wsNow() !== ws) throw Error("Workspace changed. Open the request again.");
      if ((state.dm || "") !== capturedDM || (state.thread || "") !== capturedThread || (capturedDM && (topicSelections[capturedDM] || "") !== capturedTopicSel)) {
        throw Error("This topic changed. Review the request in its current topic.");
      }
      const check = findLiveTopicNeedsItem(target);
      if (!check?.live || !check.live.canResolve || check.live.version !== expectedVersion) {
        topicUI.repaint();
        throw Error("This request changed and can no longer be marked as handled here.");
      }
      const token = {};
      const entry = {
        id: target.id,
        conv: target.conv || "",
        peer: target.peer || "",
        topic: target.topic || "",
        version: expectedVersion,
        seq: state.overview?.seq || 0,
        viewSeq: check.view?.seq || 0,
        offscreen: !!check.live.offscreen,
        ws,
        token,
        saved: false,
      };
      state.pendingTopicDismiss[target.id] = entry;
      topicUI.repaint();
      void (async () => {
        try {
          const r = await api("/api/act", { do: "resolve", id: target.id }, host);
          if (state.pendingTopicDismiss[target.id]?.token === token) entry.saved = true;
          if (!alive || host !== currentHost || gen !== state.gen || wsNow() !== ws) return;
          announce(r?.note || "Marked as handled. No reply was sent.");
          try {
            await loadOverview();
            if (alive && host === currentHost && gen === state.gen && wsNow() === ws) {
              if (state.dm) await loadDM(false);
              else if (state.thread) await loadThread(false);
            }
          } finally {
            if (alive && host === currentHost && gen === state.gen) {
              prunePendingTopicDismiss();
              topicUI.repaint();
            }
          }
        } catch (error) {
          if (state.pendingTopicDismiss[target.id]?.token === token) delete state.pendingTopicDismiss[target.id];
          if (alive && host === currentHost && gen === state.gen) {
            announce(error?.message || "Could not mark as handled. Try again.");
            topicUI.repaint();
          }
        }
      })();
    },
  });
}
const topicUI=topicControls(root,{api,isFresh:()=>!!topicFresh[state.dm||state.thread],chooseRoot:choosePersonTopic,announce:text=>announce(text),openItem:openTopicNeedsItem,resolveItem:resolveTopicNeedsItem,choose:id=>{state.messageOpening=null;clearNotificationStatus();if(state.dm){topicSelections[state.dm]=id;topicFresh[state.dm]=false;selectReadTopic();setDMReply(null);renderDMBody(false);markDMRead();}else if(id!==state.thread)void openThread(id);},fresh:()=>{state.messageOpening=null;clearNotificationStatus();const id=state.dm||state.thread;topicFresh[id]=true;if(state.dm){topicSelections[id]='';selectReadTopic();renderDMBody(false);markDMRead();}announce('New topic: your next message starts a separate flow.');topicUI.repaint();syncComposer();$('body').focus();},changed:async()=>{await loadOverview();state.dm?await loadDM(false):await loadThread(false);}});
cleanups.push(()=>topicUI.stop());

// A time is an RFC 3339 string, or unix seconds (a host's report and its
// answers, client.Report, count in seconds).
function messageScrollRoot(){return $('timeline');}
function messageTopReserve(){return 0;}
function viewReadyForRead(){return true;}
const narrowView = root.ownerDocument.defaultView.matchMedia('(max-width: 760px)');
function currentReadViewShown(){return root.classList.contains('show-conv') || !narrowView.matches;}
function refreshUnreadBack(){ $('back').textContent='Back to Unread';}
// Entry-owned view lifetimes; the shared modules retain their own contracts.
let visibleRead = null, nativeVisible = currentHost.android?.visible?.() !== false;
const videoFiles = new Map(), contentSubscribers = new Set();
let mediaEpoch = 0, unreadRequest = 0, scheduleUI = null, scheduleContainer = null, scheduleEpoch = 0;
function retireVisibleRead() {
 const previous=visibleRead;visibleRead=null;
 if(previous){previous.read.visible=new Set();previous.watcher.destroy();previous.resize.disconnect();previous.scroller.removeEventListener('scroll',previous.scroll);for(const type of ['wheel','touchmove','pointerdown','keydown'])previous.scroller.removeEventListener(type,previous.release);}
}
function retireViewMedia() {
 ++mediaEpoch;
 for(const item of videoFiles.values()){item.player.deactivate();item.player.destroy();}
 videoFiles.clear();
}
function retireSchedule() {
 ++scheduleEpoch;scheduleUI?.destroy();scheduleUI=null;scheduleContainer?.remove();scheduleContainer=null;
}
function readAllowed(read,t,kind) {
 return !!(alive&&read&&state.readVisit===read&&read.host===currentHost&&read.kind===kind&&t&&read.id===t.id&&currentReadViewShown()&&read.fresh===t&&!read.entering&&!read.loading&&!state.reviewOpen&&!state.messageOpening&&nativeVisible&&root.ownerDocument.visibilityState==='visible'&&root.ownerDocument.hasFocus()&&!root.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'));
}
function returnToUnreadReview(){if(!state.reviewReturn||state.reviewReturn!==state.readVisit)return false;state.reviewReturn=null;showList();showUnreadChats();return true;}
function topicMetadata(t) {prunePendingTopicDismiss();return {binding:!state.dm&&directBinding(t).agent?directBinding(t):null,revision:state.contentRevision||0,seq:state.overview?.seq||0,mainUnread:t?.main_topic?.unread||0,mainTitle:t?.main_topic?.title||'',mainRenamed:!!t?.main_topic?.renamed,unreadTotal:state.overview?.unread_total,view:t,overview:state.overview,dismissed:state.pendingTopicDismiss,getOverview:()=>state.overview,getDismissed:()=>state.pendingTopicDismiss,getView:conv=>conv?(state.dmData?.id===conv?state.dmData:null):state.data};}
// Ordinary entry follows Telegram's separate unread-bar/end placement.
// Exact navigation still owns its target. Native read state never chooses scroll.
function placeReadEntry(read,scroller){
 if(state.readVisit!==read||state.messageOpening)return;
 const divider=scroller.querySelector('[data-unread-divider]');
 if(read.firstUnread&&divider)scroller.scrollTop+=divider.getBoundingClientRect().top-scroller.getBoundingClientRect().top-scroller.clientTop-messageTopReserve();
 else if(!read.firstUnread)scroller.scrollTop=scroller.scrollHeight;
 read.entryScroll=scroller.scrollTop;
}
function syncVisibleRead() {
 const read=state.readVisit,t=state.dm?state.dmData:state.data,kind=state.dm?'dm':'thread',scroller=messageScrollRoot();
 if(!read||!t||!scroller||!viewReadyForRead()){retireVisibleRead();return;}
 const canonical=attentionRows(t,kind),ids=new Set(canonical.map(m=>m.id)),nodes=[...scroller.querySelectorAll('[id^="m-"], [data-mid]')].filter(n=>ids.has(n.dataset.mid||n.id.slice(2)));
 for(const n of nodes)n.dataset.mid=n.dataset.mid||n.id.slice(2);
 scroller.querySelector('[data-unread-divider]')?.remove();
 const first=nodes.find(n=>n.dataset.mid===read.firstUnread);
 if(first){const divider=el(['UL','OL'].includes(first.parentElement.tagName)?'li':'div',{role:'separator','aria-label':'Unread messages','data-unread-divider':'',class:'unread-divider'},'Unread messages');first.before(divider);}
 if(state.messageOpening)read.landed=true;
 if(!read.landed){const target=nodes.find(n=>n.dataset.mid===(read.target||read.firstUnread));if(read.target&&target){target.scrollIntoView({block:'center'});highlight(target);}else{read.entryPinned=true;placeReadEntry(read,scroller);}read.landed=true;}
 if(read.entryPinned)placeReadEntry(read,scroller);
 if(visibleRead&&(visibleRead.read!==read||visibleRead.scroller!==scroller))retireVisibleRead();
 if(!visibleRead){
  const host=currentHost,watcher=watchVisibleRows(scroller,{reserveTop:messageTopReserve,reserve:()=>0,allowed:()=>host===currentHost&&state.readVisit===read&&readAllowed(read,state.dm?state.dmData:state.data,kind)&&viewReadyForRead(),onChange:ids=>{if(state.readVisit!==read||host!==currentHost)return;read.visible=ids;void markPersonalRead(state.dm?state.dmData:state.data,kind);reportSeen();}});
  const release=()=>{read.entryPinned=false;},scroll=()=>watcher.evaluate(),resize=new root.ownerDocument.defaultView.ResizeObserver(()=>{if(read.entryPinned)placeReadEntry(read,scroller);scroll();});
  resize.observe(scroller);scroller.addEventListener('scroll',scroll,{passive:true});for(const type of ['wheel','touchmove','pointerdown','keydown'])scroller.addEventListener(type,release,{passive:true});visibleRead={read,scroller,watcher,resize,scroll,release};
 }
 visibleRead.resize.disconnect();visibleRead.resize.observe(scroller);for(const node of nodes)visibleRead.resize.observe(node);
 visibleRead.watcher.update(nodes,ids);
 for(const [key,item] of videoFiles)if(!root.contains(item.node)){item.player.destroy();videoFiles.delete(key);}
}
function prepareMediaRender(t,kind) {
 const next=new Map();
 for(const m of attentionRows(t,kind))if(!m.deleted)for(const [i,f] of (m.attachments||m.files||[]).entries())if(videoFileName(f.name)||/\.(?:gif|webp)$/i.test(f.name)){const dir=kind==='dm'&&humanGroup(t)&&(m.synced_from||m.via)?'in':m.dir;next.set(dir+':'+m.id+':'+(f.index===undefined?i:f.index),JSON.stringify([m.revision||0,revisionKeyOf(m),f.name,f.size,f.openable,f.availability]));}
 for(const [key,item]of videoFiles)if(next.get(key)!==item.signature){item.player.deactivate();item.player.destroy();videoFiles.delete(key);}
}
function mediaFileSlot(m,file,index,video) {
 const key=m.dir+':'+m.id+':'+index,signature=JSON.stringify([m.revision||0,revisionKeyOf(m),file.name,file.size,file.openable,file.availability]),old=videoFiles.get(key);
 if(old&&old.signature===signature)return old.node;
 old?.player.destroy();const host=currentHost,epoch=mediaEpoch,node=el('span',{class:video?'file-video':'file-animation'});
 const source={root:node,file:{...file,openable:true},load:()=>host.file(m.id,index,m.dir),
   allowed:()=>alive&&host===currentHost&&epoch===mediaEpoch&&nativeVisible,onVisibility:host.android?.onVisibility?.bind(host.android)};
 const player=video?mountVideoFile({...source,sniffVideo,waitForMediaPlayback:host.waitForMediaPlayback?.bind(host),download:async()=>{const f=await host.file(m.id,index,m.dir);if(!alive||host!==currentHost||epoch!==mediaEpoch)return;const url=URL.createObjectURL(new Blob([f.bytes],{type:'application/octet-stream'}));state.opened.push(url);const link=el('a',{href:url,download:file.name,class:'text-btn'},'Download '+file.name);node.append(link);link.click();}}):mountAnimation({...source,el});
 videoFiles.set(key,{node,player,signature});return node;
}
function scheduleDraft(conv) {
 const active=state.dm===conv,raw=active?null:state.drafts['dm:'+conv]||{};
 return {text:active?mediaDraft.value():raw.text||'',files:active?state.files:raw.files||[],topic:topicSelections[conv]||undefined,newTopic:!!topicFresh[conv],replyTo:active?state.dmReply?.id:raw.reply?.id,fragment:active?state.dmReply?.fragment:raw.reply?.fragment,agent:active?state.dmAgent:raw.agent};
}
function applyScheduleDraft(conv,next) {
 if(state.dm!==conv){const key='dm:'+conv,old=state.drafts[key]||{};state.drafts[key]={...old,text:next.text,files:next.files,reply:next.replyTo?old.reply:null,agent:next.agent||null,newTopic:!!next.newTopic};if(!next.newTopic)topicFresh[conv]=false;return;}
 mediaDraft.restore(next.text);const write=$('write-body');if(write)write.value=next.text;
 dropFiles(state.files.filter(f=>!(next.files||[]).includes(f)));state.files=next.files||[];
 if(!next.replyTo&&state.dmReply)setDMReply(null);
 if(!next.text){state.mentions=[];state.mentionText='';state.typedFor=null;}
 if(!next.agent&&state.dmAgent)setDMAgent(null);
 // The new topic is the scheduled message's now: the next one starts where the chat is.
 if(!next.newTopic&&topicFresh[conv]){topicFresh[conv]=false;topicUI.repaint();}
 renderPending();keepDraft();grow();syncComposer();
}
// The tagged agents that can't be asked now, in this topic, and why.
function scheduleGone(draft) {
 const picked=selectedAgentPIDs(draft.text).map(agentOf),fits=a=>a?.can_ask&&(a.topic==null||!draft.newTopic&&a.topic===(draft.topic||''));
 if(!picked.length||picked.every(fits))return '';
 const a=picked.find(a=>!fits(a));
 return (a?agentName(a):'That agent')+' can’t be asked here now.'+(a&&!a.can_ask&&a.state_text?' ('+a.state_text+')':'');
}
function scheduleAgentText(pid,conv) {
 const here=state.dmData?.id===conv&&agentOf(pid);if(here)return agentName(here);
 for(const p of [state.overview?.person,...(state.overview?.people||[])])for(const a of p?.agents||[])if((a.dms||[]).some(d=>d.pid===pid))return a.agent_id?namedAgentLabel(a.agent_id,a.address,undefined,isMe(p)?'Your':p.label?p.label+"'s":''):'Earlier default on '+deviceWords(a.address);
 return 'an agent';
}
function syncScheduleControls(parent) {
 if(!state.scheduleReady)return;
 if(!scheduleUI){
  const host=currentHost,epoch=scheduleEpoch; scheduleContainer=el('div',{class:'schedule-controls'});(parent||$('composer')).append(scheduleContainer);
  scheduleUI=mountSchedule({...outboxOptions(),root:scheduleContainer,host,owner:skinKey,topicText:id=>(state.dmData?.topics||[]).find(t=>t.id===id)?.title||'Named topic',agentText:scheduleAgentText,context:()=>{const t=state.dmData,conv=state.readVisit?.kind==='dm'&&state.readVisit.id===state.dm?state.dm:'',d=scheduleDraft(conv);return {supported:state.overview?.schedules===true,conv,ordinary:!!t&&!!conv&&!state.answering,frozen:!!t?.frozen,visitor:!!t&&dmVisitor(t),gone:conv?scheduleGone(d):'',missing:!d.newTopic&&!!d.topic&&!(t?.topics||[]).some(x=>x.id===d.topic)||!!d.replyTo&&!(t?.messages||[]).some(x=>x.id===d.replyTo),followup:false,fileReason:state.files.length?overLimit(state.files):''};},capture:conv=>{const draft=scheduleDraft(conv);return {body:quotedBody(draft.fragment,encodeMentions(draft.text,validMentions(state.mentions,draft.text))),asks:selectedAgentPIDs(draft.text),draft};},getDraft:scheduleDraft,setDraft:applyScheduleDraft,subscribe:fn=>{contentSubscribers.add(fn);return()=>contentSubscribers.delete(fn);},isCurrent:()=>alive&&host===currentHost&&epoch===scheduleEpoch,onBlockingChange:value=>{state.scheduleBlocking=value;}});
 }else if(parent&&!parent.contains(scheduleContainer))parent.append(scheduleContainer);
 scheduleUI.update();
}
function unreadAuthor(m,chat) {return chat?m.send_group_author||m.claimed_key:m.from_key||(m.dir==='out'?state.overview?.me?.fingerprint:undefined);}
async function openUnreadRow(row) {
 const request=++unreadRequest,host=currentHost,gen=state.gen,previous=state.readVisit,chat=row.kind==='chat';
 const current=()=>alive&&host===currentHost&&gen===state.gen&&request===unreadRequest&&unreadListShown()&&state.readVisit===previous;
 try{
  if((!chat&&row.kind!=='device')||!row.id||!row.lid||!row.author||(chat?!row.conv:!row.peer||!row.thread))throw Error('That unread destination is no longer available.');
  const view=await api((chat?'/api/dm?id=':'/api/thread?id=')+encodeURIComponent(chat?row.conv:row.thread),undefined,host);
  if(!current())return;
  const message=(view.messages||[]).find(m=>m.id===row.id&&m.dir===row.dir),author=message&&unreadAuthor(message,chat);
  if(view.id!==(chat?row.conv:row.thread)||!chat&&view.peer!==row.peer||!message||message.deleted||(!author||author!==row.author)||(message.lid||message.id)!==row.lid||chat&&(message.topic||'')!==(row.topic||''))throw Error('That unread message changed. Refresh Unread and choose it again.');
  leaveReadVisit();if(chat){topicSelections[view.id]=row.topic||'';topicFresh[view.id]=false;}
  const visit=enterReadVisit(chat?'dm':'thread',view.id,true);visit.target=row.id;
  toggleReview(false);
  if(chat)await openDM(view.id,view,true,true);else await openThread(view.id,undefined,view,true,true);
  if(alive&&host===currentHost&&state.readVisit===visit){state.reviewReturn=visit;refreshUnreadBack();syncVisibleRead();}
 }catch(e){if(current())announce(e.message);}
}
// Requests holds decisions only (owner, 2026-12-20): exact unread messages
// are browsed under Chats, in its Unread filter, below the unread chats.
const unreadRoot=el('div',{class:'unread-review-slot'});$('conv-list').after(unreadRoot);
function unreadListShown(){return !state.reviewOpen&&state.contactView==='unread'&&!(state.query||'').trim();}
// Leaving Unread (another filter, a search, Requests) cancels an exact jump still loading.
function syncUnreadList(){const on=unreadListShown();if(!on)++unreadRequest;unreadUI?.show(on);}
function showUnreadChats(){selectSection('chats');state.contactView='unread';rerenderContacts();syncUnreadList();}
const unreadUI=unreadReview(unreadRoot,{api:(path,body)=>api(path,body,host),onChoose:openUnreadRow});
cleanups.push(()=>{retireVisibleRead();retireViewMedia();retireSchedule();unreadUI.stop();contentSubscribers.clear();});
if(typeof host.android?.onVisibility==='function')cleanups.push(host.android.onVisibility(visible => {
  const returned = visible && !nativeVisible;
  nativeVisible = visible;
  visibleRead?.watcher.evaluate();
  if (returned && alive && state.overview) {
    // Read the open stored chat as soon as Android returns. The overview
    // and focus/read acknowledgement have their own lifecycles.
    const catchup = state.thread ? loadThread(false) : state.dm ? loadDM(false) : refetch(false);
    void catchup.catch(() => {});
  }
}));

const asDate = (s) => new Date(typeof s === "number" && s < 1e11 ? s * 1000 : s);
const time = (s) => asDate(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const when = (s) => {
  const d = asDate(s);
  return d.toDateString() === new Date().toDateString() ? time(s)
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
};
// A message's time keeps its day once the day line has scrolled away (owner,
// November 1, 2026), as in Comic: the time today, then "Yesterday", the
// weekday within a week, the date, and the year from another year. One "now"
// and one formatter per form serve a whole synchronous render.
const stampFormats = new Map();
let renderNow = null;
const stampFormat = (key, options) => {
  let f = stampFormats.get(key);
  if (!f) {
    if (!stampFormats.size) queueMicrotask(() => stampFormats.clear());
    stampFormats.set(key, f = new Intl.DateTimeFormat([], options));
  }
  return f;
};
const nowOfRender = () => renderNow || (queueMicrotask(() => { renderNow = null; }), renderNow = new Date());
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const msgStamp = (s, now = nowOfRender()) => {
  const d = asDate(s), days = Math.round((dayStart(now) - dayStart(d)) / 864e5);
  if (!Number.isFinite(d.getTime()) || days === 0) return time(s);
  if (days === 1) return "Yesterday " + time(s);
  if (days > 1 && days < 7) return stampFormat("week", { weekday: "short", hour: "numeric", minute: "2-digit" }).format(d);
  return d.getFullYear() === now.getFullYear()
    ? stampFormat("date", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d)
    : stampFormat("year", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
};
const fullStamp = (s) => { const d = asDate(s); return Number.isFinite(d.getTime()) ? stampFormat("full", { dateStyle: "full", timeStyle: "short" }).format(d) : ""; };
// The day line before each day's first message, by when it arrived, as
// Comic's: "Today", "Yesterday" or "Thursday, Oct 29".
const dayName = (d, now = nowOfRender()) => {
  if (d.toDateString() === now.toDateString()) return "Today";
  const y = new Date(now); y.setDate(now.getDate() - 1);
  return d.toDateString() === y.toDateString() ? "Yesterday" : stampFormat("day", { weekday: "long", month: "short", day: "numeric" }).format(d);
};
// withDays draws rows with a day line before each day's first message; draw
// gets the previous message only on the same day, so a group never runs on
// across a day line.
const withDays = (rows, draw, of = (r) => r) => rows.flatMap((r, i) => {
  const m = of(r), before = i ? of(rows[i - 1]) : undefined, d = asDate(m.at);
  if (!Number.isFinite(d.getTime()) || before && asDate(before.at).toDateString() === d.toDateString()) return [draw(r, before)];
  const label = dayName(d);
  return [el("li", { class: "day-line", role: "separator", "aria-label": label }, label), draw(r, undefined)];
});
const size = (n) => n < 1024 ? n + " B" : n < 1 << 20 ? (n / 1024).toFixed(1) + " KB" : (n / (1 << 20)).toFixed(1) + " MB";
// A person mention in text: [@Name](agentnet:person/ID) or agentnet:guest/PID
// (see mentionWho). mentionPlain reads each as @Name.
const mentionRef = /\[@([^\[\]\r\n]{1,80})\]\(agentnet:(person|guest|agent|collective)\/([A-Za-z0-9_.,/-]{1,280003})\)/g;
const mentionName = (s) => String(s || "").replace(/[\[\]\r\n]/g, "").trim().slice(0, 80);
const mentionPlain = (s) => typeof s === "string" ? s.replace(mentionRef, (all, name, kind, id) => kind!=="collective" || parseCollective("agentnet:collective/"+id)?"@"+name:all) : s;
const collapsedText = s => mentionPlain(maskSpoilers(s || ""));
const firstLine = (s, n) => {
  const l = previewText(collapsedText(mediaSummary(s))).split("\n")[0]; // a person mention reads as @Name
  return l.length > n ? l.slice(0, n - 1).trimEnd() + "…" : l;
};
const announce = (t) => { if (alive) $("live").textContent = t; };
const kindTag = { question: "Question", task: "Task" };
const statusWord = { declined: "Declined", failed: "Failed", timeout: "Timed out", cancelled: "Cancelled", interrupted: "Interrupted",
  review_notice: "Report", proposal: "Proposed task (not run)" };

// Addresses are person/agent: the person leads, the agent is secondary.
// A device as people see it: the person (or "You"), then the device; the
// address is its title, as a verified detail.
const runsAgent = (addr) => runsAgentIn(state.overview, addr);
const whoText = (addr) => whoTextIn(state.overview, addr);
// namedState: the host's status line ("Delivered to <address>") names the peer
// instead of showing its routing address in the normal flow.
// A plain "Delivered to <that peer>" is just "Delivered": who it went to is
// the chat itself (owner, 2026-12-20: less technical detail on every message).
const namedState = (text, peer) => typeof text === "string" && peer && text.trim() === "Delivered to " + peer ? "Delivered" : typeof text === "string" && peer && text.includes(peer) ? text.split(peer).join(whoText(peer)) : text;
function who(addr) {
  const w = whoParts(state.overview, addr);
  return el("span", { class: "who", title: addr }, w.name, (w.key || w.device) && el("span", { class: "who-agent" }, " · " + [w.key, w.device].filter(Boolean).join(" · ")));
}

function avatar(addr, cls) {
  const picture = avatarPicture(state.overview, addr);

  let h = 0;
  for (const c of addr.split("/")[0]) h = (h * 41 + c.charCodeAt(0)) >>> 0;
  return el("span", { class: "avatar av" + (h % 6) + (cls ? " " + cls : "") + (picture ? " profile-picture" : ""), "aria-hidden": "true" },
    addr.charAt(0).toUpperCase(), picture && el("img", { src: picture, alt: "", onerror: e => e.currentTarget.remove() }));
}

// ---- overview ---------------------------------------------------------------

async function loadOverview() {
  if (!alive) throw new Error("Classic was unmounted");
  const gen = state.gen;
  const o = await api("/api/overview");
  if (gen !== state.gen) return o; // answered for a workspace no longer shown: nothing of it is drawn
  state.overview = o;paintReminderChanges();updateChatsBadge();
  for (const id of ["new-btn", "conversation-details"]) $(id).disabled = false;
  if (!state.version) state.version = o.version;
  else if (o.version && o.version !== state.version) updated(o.version);
  $("demo").hidden = !o.demo;
  $("me").textContent = o.person ? o.person.label : "This device";
  $("me").title = "Key " + o.me.fingerprint;
  const m = machineLines(o);
  $("machine").textContent = collapsedText(m.summary);
  fill($("machine-detail"), ...m.details.filter(Boolean).map((t) => el("p", {}, t)));
  $("new-btn").hidden = !!(o.link && o.link.state === "pending"); // a device waiting for approval sends nothing
  renderOffline(o);
  $("release").hidden = !o.release;
  fill($("release"), o.release && ["Update available · " + o.release + ". ", el("a", {href: "https://github.com/misunders2d/agentnet/releases", target: "_blank", rel: "noopener noreferrer"}, "Release notes")]);
  $("settings-btn").classList.toggle("update-available", !!o.release);
  $("settings-btn").title = o.release ? "Settings · Update available" : "Settings";
  renderNotify(o.notify);
  renderProfile(o);
  renderReview(o.review);
  renderThreads(o.threads);
  void loadContactNames(o);
  renderQuarantine(o.quarantine);
  if (state.dm || state.data) setHubBack();
  else if (state.hub && !$("hub").hidden) renderHub();
  if (state.pendingOpen) retryOpen();
  if (o.reply_receivers) loadReceiverBindings();
  if (state.dm || state.data) renderReplyReceiver();
  refreshModelReports();
  if(state.dm || state.data)renderAgentTarget();
  return o;
}

// ---- files (MEL-489) ----------------------------------------------------------------------------
//
// A person adds files by choosing them, pasting an image or dropping them on
// the composer. They wait in that conversation's draft, with their name and
// size (a preview for a raster image), until Send: nothing leaves before.
// They are encrypted to the recipient before they leave this device (the
// browser device) or this computer's AgentNet (the daemon's page); the
// server only ever holds ciphertext. A file received is fetched, checked
// against what its sender signed and decrypted only when opened; only
// PNG, JPEG, GIF and WebP, by their bytes, are shown as pictures.

const rasterTypes = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const fileLimits = () => (state.overview && state.overview.files) || null; // {max_file, max_message, max_count}
const dmVisitor = (d = state.dmData) => !!d && d.role === "visitor";
const dmHumanGuest = (d = state.dmData) => d?.role === "human_guest";
// Accepted on this device or on another of this person's: they are the guest either way.
const ownGuest = g => !!g.host_here || !!g.host?.person && g.host.person === state.overview?.person?.person;
// guestVisit: how this person's guest visit to a chat stands, "" when they are no guest.
// The list names its state; an open chat has the visits themselves.
function guestVisit(d) {
  if (!dmHumanGuest(d)) return "";
  const own = Array.isArray(d.guests) ? d.guests.filter(ownGuest) : []; // a list row only counts guests
  const now = d.guest_state || (own.find(g => g.state === "active") || own.find(g => g.host_here) || own[0])?.state;
  return ["dismissed", "declined"].includes(now) ? "ended" : now === "invited" ? "invited" : "active";
}
const guestVisitText = d => ({ active: "You’re a guest here", invited: "You’re invited as a guest", ended: "Your guest visit ended" })[guestVisit(d)] || "";
const guestVisitLabel = d => { const text = guestVisitText(d); return text && el("span", { class: "conv-sub guest-visit" }, text); };
const guestAuthor = (d = state.dmData) => { const active = (d?.guests || []).filter(g => g.host_here && g.can_send); return active.length === 1 ? active[0] : null; };
// A guest's audience: both verified original people (members; older views:
// peer and inviters) and every other accepted guest it knows.
const guestOriginals = (d = state.dmData) => d?.members?.length ? d.members : [d?.peer, ...(d?.guests || []).map(g => g.inviter)];
const guestAudience = (d = state.dmData) => [...new Map([...guestOriginals(d), ...(d?.guests || []).filter(g => g.state === "active" && !g.host_here).map(g => g.host)].filter(p => p && p.person !== state.overview?.person?.person).map(p => [p.person, p])).values()];
const guestAudienceNames = (d = state.dmData) => guestAudience(d).map(p => p.label || p.address);
const joinedNames = names => names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0] || "conversation participants";
const humanGroup = (d = state.dmData) => d?.kind === "group";
let fileSeq = 0;

// filesAllowed: a DM open and sendable to its person or exact active agent,
// or a device conversation open, sendable, not answering (an
// answer goes without files).
const filesAllowed = () => !!(fileLimits() && (state.dm ? state.dmData && !state.dmData.frozen &&
  (!dmVisitor() || !!state.dmAgent) && (!dmHumanGuest() || !!guestAuthor()) && !askGone()
  : state.thread && state.data && !state.data.key.pending && !state.answering));
// noFilesWhy says why the open conversation takes no files now.
const noFilesWhy = () => (state.answering ? "An answer goes without files: send them in a message of their own."
  : dmVisitor() ? "This is invited agent context; you are not a member of this DM." : "Files cannot be sent here.");

const fileExt = (name) => ((name.includes(".") ? name.split(".").pop() : "") || "FILE").slice(0, 4).toUpperCase();
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);

// sniffImage is wire.sniffImage: a raster image type from the bytes only.
function sniffImage(b) {
  const at = (i, s) => [...s].every((c, j) => b[i + j] === c.charCodeAt(0));
  if (b.length >= 8 && b[0] === 0x89 && at(1, "PNG\r\n\x1a\n")) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && (at(0, "GIF87a") || at(0, "GIF89a"))) return "image/gif";
  if (b.length >= 12 && at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  return "";
}

// overLimit says why these files cannot go in one message ("" if they can).
function overLimit(files) {
  if (files.some(file => file.nativeReading)) return "Adding dropped files…";
  if (files.some(file => file.nativeError)) return "A dropped file could not be read. Remove it and drop it again.";
  if (files.some((f) => f.reattachRequired)) return "AgentNet restarted. Remove and reattach the marked files before sending; your draft stays here.";
  const lim = fileLimits();
  if (!lim) return "Files cannot be sent here.";
  if (files.length > lim.max_count) return "A message takes at most " + lim.max_count + " files.";
  const big = files.find((f) => f.size > lim.max_file);
  if (big) return big.name + " is larger than " + size(lim.max_file) + (state.overview.device ? ", this browser's limit: send it from a computer with AgentNet." : ".");
  if (lim.max_message && files.reduce((n, f) => n + f.size, 0) > lim.max_message) {
    return "Together these files are more than " + size(lim.max_message) + ", this browser's limit for one message: send fewer at a time.";
  }
  return "";
}

// Native browser File objects only; never read paths from dropped text.
function bindFileDrop(zone, allowed, add, report) {
  nativeDropZones.set(zone, drop => {
    if (drop.error) { report(drop.error); return true; }
    if (!allowed()) { drop.files.forEach(file => file.discard()); report("Files can’t be attached here right now."); return true; }
    const lim = fileLimits();
    if (lim && state.files.length + drop.files.length > lim.max_count) { drop.files.forEach(file => file.discard()); report("Remove files first: one message takes at most " + lim.max_count + " files."); return true; }
    const key = state.draftKey, owner = currentHost;
    const pending = drop.files.map(file => ({ key: ++fileSeq, name: file.name, size: 0, file: new File([], file.name), nativeReading: true }));
    state.files.push(...pending); keepDraft(); add([]);
    const current = () => state.draftKey === key;
    const files = () => current() ? state.files : state.drafts[key]?.files || [];
    const update = (id, patch) => {
      if (!alive || owner !== currentHost || !files().some(file => file.key === id)) return false;
      const next = files().map(file => file.key === id ? { ...file, ...patch } : file);
      if (current()) { state.files = next; keepDraft(); renderPending(); syncComposer(); if (zone.isConnected && zone.getClientRects().length) add([]); }
      else if (state.drafts[key]) state.drafts[key] = { ...state.drafts[key], files: next };
      return true;
    };
    void (async () => {
      for (let i = 0; i < drop.files.length; i++) {
        const selected = drop.files[i], id = pending[i].key;
        if (!alive || owner !== currentHost || !files().some(file => file.key === id)) { selected.discard(); continue; }
        try {
          const file = await selected.read();
          if (!file.size) throw Error("Empty files can’t be attached.");
          const url = rasterTypes.includes(file.type) ? URL.createObjectURL(file) : "";
          if (!update(id, { file, size: file.size, nativeReading: false, url }) && url) URL.revokeObjectURL(url);
        } catch (error) {
          if (update(id, { nativeReading: false, nativeError: error.message || String(error) }) && current()) report("Couldn’t attach " + selected.name + ": " + (error.message || String(error)));
        }
      }
    })();
    return true;
  });
  const carriesFiles = transfer => !!transfer && (transfer.files.length > 0 || [...(transfer.items || [])].some(item => item.kind === "file") || [...transfer.types].includes("Files"));
  zone.addEventListener("dragover", (e) => {
    if (!carriesFiles(e.dataTransfer) && ![...(e.dataTransfer?.types || [])].includes("text/uri-list")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = allowed() ? "copy" : "none";
  });
  zone.addEventListener("drop", (e) => {
    const transfer = e.dataTransfer;
    // A URL/path is never authority to read a local file.
    const urls = transfer?.getData("text/uri-list") || "";
    const localURL = urls.split(/\r?\n/).some(line => /^file:/i.test(line.trim()));
    const unreadableURI = !!transfer && [...transfer.types].includes("text/uri-list") && !urls;
    if (!carriesFiles(transfer) && !localURL && !unreadableURI) return;
    e.preventDefault();
    if (typeof host.onFileDrop === "function") return;
    if (!allowed()) { report("Files can’t be attached here right now."); return; }
    const files = transfer.files.length ? [...transfer.files] : [...(transfer.items || [])].filter(item => item.kind === "file").map(item => item.getAsFile()).filter(Boolean);
    if (!files.length) { report("This drop did not include readable files. Use Attach to choose them."); return; }
    add(files.filter(file => file.size > 0));
    if (files.some(file => !file.size)) report("Folders and empty files can’t be attached.");
  });
}

// pushFiles puts chosen, pasted or dropped files in the open DM's draft (a
// pasted picture gets a name of its own); addFiles does it from the composer.
function pushFiles(list, pasted) {
  for (const f of list) {
    if (!f.size) continue; // a folder or an empty file
    const name = pasted && (!f.name || /^image\.(png|jpe?g|gif|webp)$/i.test(f.name))
      ? "pasted-image-" + stamp() + "." + ((f.type.split("/")[1] || "png").replace("jpeg", "jpg")) : f.name || "file";
    state.files.push({ key: ++fileSeq, file: f, name, size: f.size, url: rasterTypes.includes(f.type) ? URL.createObjectURL(f) : "" });
  }
}

function addFiles(list, pasted) {
  if (!filesAllowed()) { $("compose-error").textContent = noFilesWhy(); return; }
  pushFiles(list, pasted);
  $("compose-error").textContent = overLimit(state.files);
  renderPending();
  syncComposer();
}

// Capture the open draft before the native clipboard read can yield.
function pastedFiles(e, add, files = true) {
  const field=e.target, key=state.draftKey, host=currentHost, gen=state.gen;
  const here=()=>alive && field.isConnected && key===state.draftKey && host===currentHost && gen===state.gen;
  const pastedInto=field.value, from=field.selectionStart, to=field.selectionEnd;
  void pastePictures(e,files=>{if(here())add(files);},{
    clipboardImage:host.clipboardImage?()=>host.clipboardImage():undefined,
    clipboardText:host.clipboardText?()=>host.clipboardText():undefined,
    // Where the person pasted: an edit made while a native read resolves
    // cancels the paste with a notice instead of replacing other text.
    insertText:text=>{if(!here())return;if(field.value!==pastedInto){$("compose-error").textContent="The text changed while pasting. Paste again.";return;}field.setRangeText(text,from,to,"end");field.dispatchEvent(new Event("input",{bubbles:true}));},
    error:text=>{if(here())$("compose-error").textContent=text;},
    files
  });
}

function removeFile(key) {
  const f = state.files.find((x) => x.key === key);
  if (f && f.url) URL.revokeObjectURL(f.url);
  if (f && f.staged) discardStaged([f]);
  state.files = state.files.filter((x) => x.key !== key);
  $("compose-error").textContent = state.files.length ? overLimit(state.files) : "";
  renderPending();
  keepDraft();
  syncComposer();
}

// dropFiles removes the files a send took (others added meanwhile stay).
function dropFiles(sent) {
  for (const f of sent) if (f.url) URL.revokeObjectURL(f.url);
  state.files = state.files.filter((x) => !sent.includes(x));
  renderPending();
}

// pendingChips shows the draft's files in ul, each with its remove button.
function pendingChips(ul, removed) {
  ul.hidden = !state.files.length;
  fill(ul, ...state.files.map((f) => el("li", { class: "attach-chip" },
    f.url ? draftPicture(el, f.url) : el("span", { class: "file-icon", "aria-hidden": "true" }, fileExt(f.name)),
    el("span", { class: "file-text" }, el("span", { class: "file-name" }, f.name), el("span", { class: "file-size" }, (f.nativeReading ? "Adding…" : f.nativeError ? "Couldn’t attach · remove and drop again" : size(f.size)) + (f.reattachRequired ? " · Reattach after restart" : ""))),
    el("button", { type: "button", class: "icon-btn remove-file", "aria-label": "Remove " + f.name, title: "Remove",
      onclick: () => { removeFile(f.key); if (removed) removed(); } }, "×"))));
}

function renderPending() { pendingChips($("attach-list")); }

// preparedFiles hands the files to whatever sends them: the browser
// device's engine encrypts them itself; this computer's page first gives
// the bytes to its own AgentNet (never to the server), one at a time. Each
// file keeps the id it was handed over under (f.staged) until a send names
// it or it is removed, so a retry after a failure hands over only the rest.
async function preparedFiles(files, host) {
  host = host || currentHost;
  if (!files.length) return [];
  if (files.some((f) => f.reattachRequired)) throw new Error(overLimit(files));
  for (const [i, f] of files.entries()) {
    if (f.staged) continue;
    if (alive) $("compose-hint").textContent = "Handing " + (i + 1) + " of " + files.length + " files to AgentNet on this computer…";
    f.staged = await host.stage(f.file);
  }
  return files.map((f) => f.staged);
}

// sentStaged: a send took the files it named, sent or refused; if it is
// tried again, they are handed over again.
function sentStaged(files) { for (const f of files) f.staged = ""; }

// discardStaged tells this computer's AgentNet to drop files handed over
// and no longer sent (removed from a draft). If that fails, it drops them
// itself within the hour, or when it starts again.
function discardStaged(files, host = currentHost) {
  const ids = files.map((f) => f.staged).filter((x) => typeof x === "string" && x);
  sentStaged(files);
  if (ids.length) api("/api/upload/discard", { ids }, host).catch(() => {});
}

// fileChips are a message's files: name and size, and Open for one that
// came to this device (received, from another device of yours, or as
// history once it is here). A history file not here yet is asked for from
// the device it came from.
// fileFetchSlot is a big received file's Download control (file-fetch.mjs),
// bound to the host and message it was drawn for.
function fileFetchSlot(m,f,idx){const host=currentHost,node=el('span',{class:'file-fetch'});mountFileFetch({root:node,file:f,ref:{id:m.id,index:idx,dir:m.dir},host,api:(path,body)=>api(path,body,host),size});return node;}

function fileChips(m, files) {
  if (!files || !files.length) return null;
  const sentHere = m.dir === "out" && !m.via && !m.synced_from;
  const from = m.synced_from ? m.synced_from.split("/")[1] : "";
  return el("div", { class: "files" }, files.map((f, i) => {
    const idx = f.index === undefined ? i : f.index;
    if(waitsForTap(f))return el("span",{class:"file"},el("span",{class:"file-icon","aria-hidden":"true"},fileExt(f.name)),el("span",{class:"file-text"},el("span",{class:"file-name"},f.name),el("span",{class:"file-size"},size(f.size))),messageFileSlot(el, () => fileFetchSlot(m,f,idx)));
    if(videoFileName(f.name)&&(!sentHere||f.openable===true)&&f.openable!==false&&!['requestable','requested','unavailable'].includes(f.availability))return messageFileSlot(el, () => mediaFileSlot(m,f,idx,true));
    // An opened file keeps its Download link when the view is drawn again.
    const rev = Number(m.revision || 0), revKey = revisionKeyOf(m);
    for (const viewer of root.querySelectorAll(".file-viewer")) {
      if (viewer.dataset.fileOpen === m.id + ":" + idx && viewer.dataset.fileDir === m.dir &&
          ((viewer.dataset.fileRev || "0") !== String(rev) || (viewer.dataset.fileRevKey || "") !== revKey)) {
        viewer.close();
        viewer.remove();
      }
    }
    const savedDownload = state.downloads[fileCacheKey(m.dir, m.id, idx, rev, revKey)];
    const slot = el("span", { class: "file-open" }, savedDownload && el("a", { href: savedDownload.url, download: f.name, class: "text-btn file-download" }, "Download " + f.name));
    const open = el("button", { type: "button", class: "text-btn", "data-file-open": m.id + ":" + idx, "data-file-dir": m.dir, "data-file-rev": String(rev), ...(revKey ? { "data-file-rev-key": revKey } : {}), hidden: !!savedDownload, onclick: (e) => openFile(m.id, idx, f.name, e.currentTarget, slot, m.dir, rev, revKey) }, "Open");
    // A file sent from here opens only when the backend says a kept copy
    // is openable; without that word it is with the recipient only. A
    // received one opens unless the backend says it is not openable.
    const action = sentHere ? (f.openable === true ? open : el("span", { class: "file-state" }, f.openable === false ? "Not kept on this device" : "Sent"))
      : f.availability === "requestable" ? el("button", { type: "button", class: "text-btn", onclick: (e) => requestFile(m, idx, from, e.currentTarget) }, "Get it from " + from)
        : f.availability === "requested" ? el("span", { class: "file-state" }, "Asked " + from + " for it")
          : f.availability === "unavailable" || f.openable === false ? el("span", { class: "file-state" }, "Not available")
            : open;
    const toDrive = state.dm && state.dmData && state.dmData.peer.person && (sentHere ? f.openable === true : f.availability !== "unavailable" && f.openable !== false)
      && el("button", { type: "button", class: "text-btn file-drive", title: "Copy this file to the DM's Google Drive space (outside encryption)", onclick: () => saveToDrive(m, idx, f.name) }, "To project space…");
    const card = el("span", { class: "file" }, el("span", { class: "file-icon", "aria-hidden": "true" }, fileExt(f.name)),
      el("span", { class: "file-text" }, el("span", { class: "file-name" }, f.name),
        el("span", { class: "file-size" }, f.saved ? "Saved: " + f.saved : size(f.size)),
        f.note && el("span", { class: "file-note" }, f.note)),
      action, toDrive, slot);
    // No speculative requests for unavailable history, big or cleared files.
    if (action === open && f.openable === true && f.size > 0 && f.size <= 3 * 1024 * 1024 && /\.(?:gif|webp)$/i.test(f.name)) {
      return el("span",{class:"file-with-motion"},messageFileSlot(el, () => mediaFileSlot(m,f,idx,false)),card);
    }
    return card;
  }));
}

// requestFile asks the device of yours a history message came from for
// one of its files; it opens once that device sends it.
async function requestFile(m, i, from, button) {
  button.disabled = true;
  const host = currentHost, gen = state.gen;
  try {
    await api("/api/file/request", { id: m.id, index: i }, host);
    announce("Asked " + from + " for it: it opens here once that device sends it (it has to be online).");
    if (gen !== state.gen) return;
    await loadDM();
  } catch (e) {
    button.disabled = false;
    announce(e.message);
  }
}

// fetchFile gets a file checked and decrypted: by the browser device
// itself, or by this computer's AgentNet. dir is the message's own
// direction: a received id is the sender's choice and can equal a sent
// one here, so only dir makes the reference exact.
async function fetchFile(id, i, dir, host = currentHost) {
  const f = await host.file(id, i, dir);
  return { bytes: f.bytes, image: f.image || sniffImage(f.bytes) };
}

// openFile shows a received picture in place, or saves any other file
// under its safe name; its object URL lives until the conversation changes.
async function openFile(id, i, name, button, slot, dir, rev = 0, revKey = "") {
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  announce("Opening " + name + "…");
  const host = currentHost, gen = state.gen; // the membership this file is in
  const matchOpener = b => b.dataset.fileOpen === id + ":" + i && b.dataset.fileDir === dir && (b.dataset.fileRev || "0") === String(rev) && (b.dataset.fileRevKey || "") === revKey;
  try {
    const { bytes, image } = await fetchFile(id, i, dir, host);
    if (gen !== state.gen || !isCurrentFileRevision(id, dir, rev, revKey)) return; // workspace or revision changed
    const url = URL.createObjectURL(new Blob([bytes], { type: image || "application/octet-stream" }));
    if (image) {
      const picture = el("img", { src: url, alt: name, class: "file-preview" });
      await picture.decode();
      if (!alive || gen !== state.gen || !isCurrentFileRevision(id, dir, rev, revKey)) { URL.revokeObjectURL(url); return; }
      state.opened.push(url);
      const viewer = el("dialog", { class: "file-viewer", "aria-label": name, "data-file-open": id + ":" + i, "data-file-dir": dir, "data-file-rev": String(rev), ...(revKey ? { "data-file-rev-key": revKey } : {}) },
        isAnimatedImageBytes(bytes) ? motionButton(el, picture, name, "file-motion", 1024) : picture,
        el("div", { class: "file-viewer-actions" },
          el("a", { href: url, download: name, class: "text-btn" }, "Save " + name),
          state.overview?.person && el("button", { type: "button", class: "btn", onclick: () => editProfilePicture("", url) }, "Use as my picture"),
          el("button", { type: "button", class: "btn", onclick: () => viewer.close() }, "Close preview")));
      root.append(viewer);
      viewer.addEventListener("close", () => {
        viewer.remove();
        const opener = button.isConnected ? button : [...root.querySelectorAll("[data-file-open]")].find(matchOpener);
        if (alive && opener) opener.focus({preventScroll: true});
      }, {once: true});
      viewer.showModal();
    } else {
      // Not a picture: a link the person clicks to save it, where their
      // browser puts downloads. Nothing is claimed about where it went.
      state.opened.push(url);
      const a = el("a", { href: url, download: name, class: "text-btn file-download" }, "Download " + name);
      state.downloads[fileCacheKey(dir, id, i, rev, revKey)] = {url};
      // A pushed view can replace the original opener while decryption awaits.
      const currentButton = button.isConnected ? button : [...root.querySelectorAll("[data-file-open]")].find(matchOpener);
      const currentSlot = currentButton?.closest(".file")?.querySelector(".file-open");
      if (currentSlot) { fill(currentSlot, a); currentButton.hidden = true; a.focus(); }
    }
  } catch (e) {
    button.textContent = "Open";
    announce("Could not open " + name + ": " + e.message);
  } finally {
    button.removeAttribute("aria-busy");
    button.disabled = false;
  }
}

// releaseOpened frees the pictures and files opened in the conversation left.
function releaseOpened() {
  retireViewMedia();
  for (const viewer of root.querySelectorAll(".file-viewer")) { viewer.close(); viewer.remove(); }
  state.opened.forEach((u) => URL.revokeObjectURL(u));
  state.opened = [];
  state.downloads = {};
}

// ---- reminders ("remind me later") ---------------------------------------------------------
//
// Personal and local: a reminder only asks for the person's attention at a
// time they chose. It changes nothing about the message and nobody else
// sees it. A reply to that message ends it; so do Done and Cancel.

const canRemind = () => !!(state.overview && state.overview.remind);

function dueText(iso) {
  const d = new Date(iso), now = new Date();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return "today " + time;
  if (d.toDateString() === new Date(+now + 864e5).toDateString()) return "tomorrow " + time;
  return d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) + " " + time;
}

// localInput is d as a datetime-local input's value (this computer's time).
const localInput = (d) => new Date(+d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);

// Local presentation is separate from the synchronized reminder generation.
// Flights stay scoped to their exact host; a newer generation wins projection.
const reminderIntents = new WeakMap();
const reminderFlights = () => { let rows=reminderIntents.get(currentHost);if(!rows){rows=new Map();reminderIntents.set(currentHost,rows);}return rows; };
const sameReminder = (a,b) => !a&&!b || !!a&&!!b&&a.revision===b.revision&&a.writer===b.writer&&a.due===b.due;
const canonicalReminder = id => (state.overview?.reminders||[]).find(r=>r.message===id);
function projectedReminders() {
 const rows=new Map((state.overview?.reminders||[]).map(r=>[r.message,r]));
 for(const [id,flight]of reminderFlights())if((flight.phase!=='failed'||flight.committed)&&sameReminder(rows.get(id),flight.base)){
  if(flight.due===undefined)rows.delete(id);
  else rows.set(id,{...flight.base,message:id,conv:flight.conv,title:flight.title,due:new Date(flight.due*1000).toISOString(),overdue:false});
 }
 return [...rows.values()];
}
function reminderOf(id) {
 const current=canonicalReminder(id),flight=reminderFlights().get(id);
 if(!flight||flight.phase==='failed'&&!flight.committed||!sameReminder(current,flight.base))return current;
 return flight.due===undefined?undefined:{...flight.base,message:id,conv:flight.conv,title:flight.title,due:new Date(flight.due*1000).toISOString(),overdue:false};
}
function paintReminderChanges() {
 if(!alive)return;
 for(const node of root.querySelectorAll('[data-reminder-message]')){
  const focused=root.getRootNode().activeElement,owned=!!focused&&node.contains(focused);
  const label=owned&&focused.tagName==='BUTTON'?focused.textContent:null;
  const next=reminderLine(node.reminderMessage);
  if(!next){node.remove();continue;}
  node.replaceWith(next);
  // Background projection must keep keyboard ownership of this exact row.
  // If an action disappeared, its current row remains an Escape/Tab target.
  if(owned){
   const control=label&&[...next.querySelectorAll('button')].find(button=>!button.disabled&&button.textContent===label);
   if(control)control.focus({preventScroll:true});
   else{next.tabIndex=-1;next.focus({preventScroll:true});}
  }
 }
 updateOutboxBadge();scheduleUI?.update();
}
function reminderStatus(id) {
 const flight=reminderFlights().get(id);if(!flight)return null;
 const box=el('span',{class:'hint',role:'status'},flight.phase==='failed'?flight.error:flight.phase==='confirming'?'Reminder saved; confirming current state…':flight.due!==undefined?'Saving reminder…':flight.path.endsWith('/done')?'Completing reminder…':'Canceling reminder…');
 if(flight.phase==='failed'){
  const same=sameReminder(canonicalReminder(id),flight.base);
  if(flight.committed||same)box.append(el('button',{type:'button',class:'text-btn',onclick:()=>void retryReminder(id).catch(e=>announce(e.message))},flight.committed?'Check current state':'Retry'));
  else box.append(el('span',{},' A newer reminder is shown.'));
  box.append(el('button',{type:'button',class:'text-btn',onclick:()=>{reminderFlights().delete(id);paintReminderChanges();}},'Dismiss error'));
 }
 return box;
}
function reminderLine(m) {
 if(!canRemind()||m.event)return null;
 const r=reminderOf(m.id),flight=reminderFlights().get(m.id),box=el('span',{'data-reminder-message':m.id});box.reminderMessage=m;
 if(!r)box.append(el('button',{type:'button',class:'text-btn routine',disabled:!!flight,onclick:()=>remindDialog(m)},'Remind me…'));
 else {
  const act=path=>()=>void remindAct(path,m.id).catch(e=>announce(e.message));
  box.append(el('span',{class:'reminder'+(r.overdue?' overdue':'')},(r.overdue?'Reminder due since ':'Reminder ')+dueText(r.due)+' · ',
   el('button',{type:'button',class:'text-btn',disabled:!!flight,onclick:()=>remindDialog(m,r)},'Change…'),' · ',
   el('button',{type:'button',class:'text-btn',disabled:!!flight,onclick:act('/api/remind/done')},'Done'),' · ',
   el('button',{type:'button',class:'text-btn',disabled:!!flight,onclick:act('/api/remind/cancel')},'Cancel')));
 }
 const status=reminderStatus(m.id);if(status)box.append(status);return box;
}
function remindAct(path,id,due,message) {
 const flights=reminderFlights(),existing=flights.get(id);if(existing)return existing.promise;
 const base=canonicalReminder(id),host=currentHost,gen=state.gen;
 const flight={path,id,due,base,host,gen,conv:base?.conv||state.dm||undefined,title:base?.title||firstLine(message?.body||'',90),phase:'pending',committed:false};
 flights.set(id,flight);paintReminderChanges();
 flight.promise=runReminder(flight,flights);return flight.promise;
}
function retryReminder(id) {
 const flights=reminderFlights(),flight=flights.get(id);if(!flight||flight.phase!=='failed')return flight?.promise;
 if(!flight.committed&&!sameReminder(canonicalReminder(id),flight.base))return Promise.resolve();
 flight.phase=flight.committed?'confirming':'pending';paintReminderChanges();flight.promise=runReminder(flight,flights);return flight.promise;
}
async function runReminder(flight,flights) {
 const current=()=>alive&&currentHost===flight.host&&state.gen===flight.gen;
 try {
  if(!flight.committed){
   const expected=flight.base?Number.isSafeInteger(flight.base.revision)?{revision:flight.base.revision,...(flight.base.writer?{writer:flight.base.writer}:{})}:undefined:{revision:0};
   await api(flight.path,{id:flight.id,...(flight.due===undefined?{}:{due:flight.due}),...(expected?{expected}:{})},flight.host);
   flight.committed=true;flight.phase='confirming';if(current())paintReminderChanges();
  }
  if(!current())return;
  await loadOverview();if(!current())return;
  if(sameReminder(canonicalReminder(flight.id),flight.base))throw Error('The saved reminder is not visible yet.');
  flights.delete(flight.id);paintReminderChanges();
 }catch(e){
  flight.phase='failed';flight.error=flight.committed?'Reminder saved, but current state could not be read. Check current state.':e.message||'Reminder could not be saved.';
  // A late failure belongs to the workspace that started this intent.
  if(!current())return;
  paintReminderChanges();
  throw e;
 }finally{if(!current())flights.delete(flight.id);}
}

// remindDialog sets or moves a reminder: a few times, or one chosen.
function remindDialog(m, r) {
  const now = new Date();
  const presets = [["In 30 minutes", new Date(+now + 30 * 60e3)], ["In 2 hours", new Date(+now + 2 * 3600e3)],
    ["Tomorrow at 9:00", new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0)]];
  const choices = presets.map(([label, d], i) => choice("radio", "remind-when", String(i), label + " (" + dueText(d.toISOString()) + ")"));
  const custom = choice("radio", "remind-when", "custom", "At a time I choose:");
  const at = el("input", { type: "datetime-local", id: "remind-at" });
  at.value = localInput(new Date(+now + 3600e3));
  at.addEventListener("input", () => { custom.input.checked = true; });
  dialog({
    title: r ? "Move the reminder" : "Remind me later",
    body: [el("p", {}, "About: " + firstLine(m.body, 90)),
      r && el("p", { class: "hint" }, "Now " + (r.overdue ? "due since " : "at ") + dueText(r.due) + "."),
      el("fieldset", { class: "choices" }, el("legend", {}, "When"), choices.map((c) => c.row), custom.row, at),
      el("p", { class: "hint" }, "It only reminds you, on this computer: nothing is sent, and the message stays as it is. It ends when you reply to this message, or mark it done.")],
    ok: r ? "Move" : "Remind me",
    run: async () => {
      const pick = [...choices, custom].find((c) => c.input.checked);
      if (!pick) throw new Error("Choose when.");
      const due = pick === custom ? new Date(at.value) : presets[Number(pick.input.value)][1];
      if (isNaN(+due) || +due <= Date.now()) throw new Error("Choose a time in the future.");
      $("dialog").close();
      void remindAct("/api/remind", m.id, Math.floor(+due / 1000), m).catch(e=>announce(e.message));
    },
  });
}

// Only an already listed person chat can be a recovered destination.
function listedOutboxDM(view) {
 // Browser host omits kind for an ordinary person conversation.
 return !view.frozen&&view.kind!=='group'&&/^[a-f0-9]{64}$/.test(view.id)&&
  state.overview?.dms?.some(d=>!d.frozen&&d.kind!=='group'&&d.id===view.id&&d.peer?.person&&d.peer.person===view.peer?.person);
}

// A reminder already has an exact stored ID. Verify that target before
// changing panes, even when a sync, a different tab or Escape wins the race.
async function openReminder(r,current) {
 const ref={id:r.message,conv:r.conv};
 const view=await api((r.conv?'/api/dm?id=':'/api/thread?id=')+encodeURIComponent(r.conv||r.message),undefined,currentHost);
 if(!current())return;
 if(view.frozen||(!r.conv&&view.id!==ref.id&&view.topic?.id!==view.id))throw Error('Conversation unavailable.');
 const target=messageTarget(view.messages||[],ref);
 const moved=r.conv&&view.id!==r.conv;
 if(moved&&view.kind==='group')throw Error('Conversation unavailable.');
 if(target?.deleted)return {deleted:true};
 if(moved){
  if(!listedOutboxDM(view)||!target)return {unavailable:true};
  ref.conv=view.id;
 }
 if(!target)throw Error('Original unavailable.');
 if(r.conv)return openDMMessage(ref.conv,ref,true,view);
 return openThread(view.id,target.id,view,true,true);
}

// Outbox adapts only this skin's existing drafts, reminder actions and host.
function outboxChatText(conv) {
 const d=(state.overview?.dms||[]).find(d=>d.id===conv);
 const label=t=>t?.kind==='group'?(t.title||t.peer?.label):(t?.peer?.label||t?.title);
 return label(d)||label(state.dmData?.id===conv?state.dmData:null)||'Chat unavailable';
}
// Only the verified conversation family proves that an earlier id belongs
// to the listed person. The browser omits kind for ordinary DMs.
function earlierDM(id, draft, view, navigationOnly = false) {
 const listed = state.overview?.dms?.find(d => d.id === view?.id);
 const person = view?.peer?.person;
 const dm = d => d && (d.kind === undefined || d.kind === "dm") && !d.frozen && (!d.role || d.role === "member");
 // Viewing a listed destination never authorizes moving a still-listed draft.
 return (navigationOnly || !state.overview?.dms?.some(d => d.id === id)) &&
   dm(view) && dm(listed) && view.id !== id && listedOutboxDM(view) &&
   (!draft.origin?.person || draft.origin.person === person) &&
   Array.isArray(view.scope) && view.scope.includes("c:" + id) && view.scope.includes("c:" + view.id);
}

async function earlierLabel(id, draft) {
 const host = currentHost, gen = state.gen;
 const view = await api("/api/dm?id=" + id, undefined, host);
 if (!alive || gen !== state.gen || host !== currentHost || state.drafts["dm:" + id] !== draft || !earlierDM(id, draft, view)) return;
 return { id: view.id, person: view.peer.person, title: view.peer.label || outboxChatText(view.id) };
}

function deleteOutboxDraft(key, draft) {
 if (state.drafts[key] !== draft || state.sending || draft.files?.some(f => f.nativeReading)) return false;
 if (state.draftKey === key) {
  if (mediaDraft.value() !== draft.text || state.files !== draft.files) return false;
  delete state.drafts[key];
  restoreDraft(key, state.dmData || state.data);
  syncComposer();
 } else delete state.drafts[key];
 for (const file of draft.files || []) if (file.url) URL.revokeObjectURL(file.url);
 discardStaged(draft.files || []);
 return true;
}

function draftFitsDM(draft, view, topic) {
 if (topic === undefined || (topic && !view.topics?.some(t => t.id === topic)) || draft.answering ||
     draft.files?.some(f => f.nativeReading || f.nativeError || !f.file?.size)) return false;
 const matches = draft.reply && view.messages.filter(m => m.id === draft.reply.id && !m.deleted && !m.event &&
   !m.excerpt_pid && (m.topic || "") === topic);
 if (draft.reply && (matches.length !== 1 || draft.newTopic)) return false;
 const q = draft.reply?.fragment;
 if (q && (![matches[0].id, matches[0].lid].includes(q.to) || !quoteMatches(q, quoteLeaves(shownText(matches[0]), parseCollective)))) return false;
 const refs = validMentions(draft.mentions, draft.text);
 if (refs.length !== (draft.mentions || []).length) return false;
 const agents = new Set([...refs.flatMap(mentionAgentPIDs), ...(draft.agent ? [draft.agent] : [])]);
 // A new live reply can derive an agent from its ancestry. A recovered
 // draft must never acquire an agent the saved draft did not address.
 if (draft.reply && !draft.plain_reply && !agents.size &&
     replyFollowupAgent(view, topic, state.overview.me, draft.reply.id)) return false;
 for (const pid of agents) {
  const found = (view.agents || []).filter(a => a.pid === pid);
  if (found.length !== 1 || !found[0].can_ask ||
      (found[0].topic != null && (draft.newTopic || found[0].topic !== topic))) return false;
 }
 if (draft.reply && agents.size && !q && !composerReplyFollowup(view, draft.agent, topic, state.overview.me, draft.reply.id)) return false;
 if (draft.reply_receiver_host) {
  try { receiverHostProof(draft.reply_receiver_host, receiverCapture()); } catch { return false; }
 }
 return true;
}

function outboxDrafts() {
 return Object.entries(state.drafts).filter(([,d])=>d.text?.trim()||(d.files||[]).some(f=>f.file||f.bytes)).map(([key,d])=>{
  const dm=key.startsWith('dm:'),id=dm?key.slice(3):key,summary=(state.overview?.threads||[]).find(t=>t.id===id),origin=d.origin;
  const title=dm?outboxChatText(id):(summary?.title||firstLine(summary?.last||summary?.first||'',60)||summary?.peer||'Original conversation');
  const topic=d.topic??(Object.hasOwn(topicSelections,id)?topicSelections[id]:undefined);
  const missing = dm && /^[a-f0-9]{64}$/.test(id) && !state.overview?.dms?.some(row => row.id === id);
  return {key,record:d,title,resolve:missing ? () => earlierLabel(id, d) : null,text:d.text||'',files:(d.files||[]).filter(f=>f.file||f.bytes),detail:dm?(d.newTopic?'New topic':topic?(state.dmData?.id===id?state.dmData.topics?.find(t=>t.id===topic)?.title:'')||'Named topic':topic===''?'Main flow':'Original topic unavailable'):(origin?.binding?.id||d.agent_id?namedAgentLabel(origin?.binding?.id||d.agent_id,origin?.binding?.host||summary?.agent_host||summary?.peer||''):'Original thread')};
 });
}
async function resumeOutboxDraft(key,draft,current,expected) {
 const host=currentHost,gen=state.gen,dm=key.startsWith('dm:'),id=dm?key.slice(3):key;
 if(!(/^[0-9a-f]{64}$/.test(id)&&dm||/^[0-9a-f]{32}$/.test(id)&&!dm)||state.drafts[key]!==draft)throw Error('The original draft changed.');
 const view=await api((dm?'/api/dm?id=':'/api/thread?id=')+encodeURIComponent(id),undefined,host);
 if(!current())return;
 if(!alive||host!==currentHost||gen!==state.gen||state.drafts[key]!==draft)throw Error('The original destination changed.');
 if (dm && (view.id !== id || expected)) {
  const listed = () => earlierDM(id, draft, view, true) &&
    (!expected || expected.id === view.id && expected.person === view.peer.person);
  const verify = async (isCurrent, navigationOnly = false) => {
   const next = await api("/api/dm?id=" + encodeURIComponent(view.id), undefined, host);
   if (!isCurrent()) return;
   if (!alive || host !== currentHost || gen !== state.gen || state.drafts[key] !== draft ||
       !listed() || !earlierDM(id, draft, next, navigationOnly) || next.id !== view.id || next.peer.person !== view.peer.person)
    throw Error("The destination changed.");
   return next;
  };
  const open = async isCurrent => {
   const next = await verify(isCurrent, true);
   if (next) await openDM(next.id, next, true, true);
  };
  if (!listed() || !earlierDM(id,draft,view)) return { listed, open };
  const next = await verify(current);
  if (!next) return;
  const dest = "dm:" + next.id;
  const topic = draft.topic ?? topicSelections[id];
  if (state.draftKey === dest && !state.drafts[dest]) keepDraft();
  if (state.drafts[dest]) return { listed, open, conflict: true };
  if (state.sending || !draftFitsDM(draft, next, topic)) return { draftError: "The original topic, reply, agent or file is unavailable. Your draft stays here, unsent." };
  // Open before transferring. Navigation may itself save the source or a
  // newer draft, and the live host can replace the conversation meanwhile.
  const priorTopic = topicSelections[next.id], priorFresh = topicFresh[next.id];
  topicSelections[next.id] = topic;
  topicFresh[next.id] = !!draft.newTopic;
  // Changing the read visit retires Outbox itself. After this point the
  // exact visit and destination, not the closed dialog, own the handoff.
  scheduleUI?.close();
  const navigation = openDM(next.id, next, true, true);
  const source = state.drafts[key], visit = state.readVisit;
  const rollback = () => {
   if (!alive || host !== currentHost || gen !== state.gen || state.readVisit !== visit ||
       topicSelections[next.id] !== topic || topicFresh[next.id] !== !!draft.newTopic ||
       state.drafts[dest] || mediaDraft.hasContent() || state.files.length) return;
   if (priorTopic === undefined) delete topicSelections[next.id]; else topicSelections[next.id] = priorTopic;
   if (priorFresh === undefined) delete topicFresh[next.id]; else topicFresh[next.id] = priorFresh;
   if (state.dmData === next) { selectReadTopic(); renderDMBody(false); }
  };
  try { await navigation; } catch { rollback(); announce("Could not open the chat. Your draft stays in Drafts."); return; }
  if (!alive || host !== currentHost || gen !== state.gen || state.readVisit !== visit || state.dmData !== next ||
      topicSelections[next.id] !== topic || topicFresh[next.id] !== !!draft.newTopic ||
      state.draftKey !== dest || state.drafts[key] !== source || state.drafts[dest] || mediaDraft.value() ||
      state.files.length || !listed() || !earlierDM(id, draft, next) || !draftFitsDM(draft, next, topic)) {
   rollback();
   return announce("The conversation changed. Your draft stays in Drafts.");
  }
  const moved = { ...draft, origin: {kind:"dm",id:next.id,person:next.peer.person}, topic,
    files: (draft.files || []).map(({staged, ...file}) => file),
    typedFor: draft.typedFor && { key: dest, to: draft.typedFor.to === key ? dest : draft.typedFor.to } };
  state.drafts[dest] = moved;
  try {
   restoreDraft(dest, next);
   syncComposer();
   if (mediaDraft.value() !== draft.text || draft.reply?.id !== state.dmReply?.id ||
       !samePickedQuote(draft.reply?.fragment,state.dmReply?.fragment) || (draft.agent || null) !== (state.dmAgent || null)) throw Error("Draft context changed.");
  } catch {
   delete state.drafts[dest]; restoreDraft(dest, next); rollback(); syncComposer();
   return announce("Could not restore the full draft. Your draft stays in Drafts.");
  }
  delete state.drafts[key];
  $("body").focus();
  return;
 }
 if(view.id!==id)throw Error('The original destination changed.');
 if(dm){
  const topic=draft.topic??(Object.hasOwn(topicSelections,id)?topicSelections[id]:undefined);
  if(topic===undefined||topic&&!(view.topics||[]).some(t=>t.id===topic))return {draftError:'The original topic is unavailable.'};
  topicSelections[id]=topic;topicFresh[id]=!!draft.newTopic;
  scheduleUI?.close();await openDM(id,view,true,true);
 }else{
  const binding=directBinding(view),original=draft.origin?.binding;
  if(original&&(binding.host!==original.host||binding.key!==original.key||binding.id!==original.id)||draft.agent_id&&binding.id&&draft.agent_id!==binding.id)return {draftError:'The original agent binding changed.'};
  scheduleUI?.close();await openThread(id,undefined,view,true,true);
 }
 if(!alive||host!==currentHost||gen!==state.gen||(dm?state.dm!==id:state.thread!==id))return;
 // Navigation already saved the chat being left; never clear or re-create files.
 restoreDraft(key,view);state.draftKey=key;syncComposer();$('body').focus();
}
function reminderLink(r) {
 return {id:r.message,title:collapsedText(r.title)||'View original message',chat:r.conv?outboxChatText(r.conv):whoText(r.from),open:current=>openReminder(r,current)};
}
function outboxReminderHistory() {
 if(!canRemind())return [];
 return (state.overview.reminder_history||[]).filter(r=>r.state==='done'||r.state==='cancelled').map(r=>({
  ...reminderLink(r),state:r.state,deleted:r.deleted===true,when:dueText(r.ended||r.updated)
 }));
}
function outboxReminders() {
 return [...(canRemind()?projectedReminders():[])].sort((a,b)=>(Number(b.overdue)-Number(a.overdue))||a.due.localeCompare(b.due)).map(r=>({...reminderLink(r),when:dueText(r.due),detail:'From '+whoText(r.from),overdue:r.overdue,change:()=>remindDialog({id:r.message,body:r.title||''},r),done:()=>remindAct('/api/remind/done',r.message),cancel:()=>remindAct('/api/remind/cancel',r.message)}));
}
function outboxChanged(open) {
 const nav=outboxFilter;if(nav){nav.classList.toggle('selected',open);nav.setAttribute('aria-current',open?'page':'false');nav.setAttribute('aria-pressed',String(open));}
 if(!alive)return;
 if(open){if(typeof retireViewMedia==='function')retireViewMedia();else releaseVideos();}
 if(typeof visibleRead!=='undefined')visibleRead?.watcher.evaluate();
 state.readVisit?.watcher?.evaluate();
 if(!open&&state.dm)void markDMRead();
}
async function openOriginalSave(conv,current) {
 const view=await api('/api/dm?id='+encodeURIComponent(conv),undefined,currentHost);
 if(!current())return;
 if(view.id!==conv)throw Error('Original chat unavailable.');
 await openDM(conv,view,true,true);
 if(!current()||state.dm!==conv)return;
 syncScheduleControls();
 await scheduleUI?.openCreate();
}
function outboxOptions() {
 return {outboxRoot:root,onOutboxChange:outboxChanged,chatText:outboxChatText,getDrafts:outboxDrafts,resumeDraft:resumeOutboxDraft,deleteDraft:deleteOutboxDraft,
  getReminders:outboxReminders,getReminderHistory:outboxReminderHistory,getReminderStatus:()=>[...reminderFlights().keys()].map(reminderStatus),openOriginalSave};
}
function updateOutboxBadge() {
 const button=outboxFilter,badge=button?.querySelector('#outbox-due');if(!button||!badge)return;
 const count=projectedReminders().filter(r=>r.overdue).length;badge.hidden=!count;badge.textContent=String(count);button.setAttribute('aria-label','Outbox'+(count?', '+count+' reminders due':''));
}
function updateChatsBadge() {
 // MEL-889: the app badge's totals on Chats: the unmuted count, a dot when only muted chats are unread, nothing while unknown.
 const button=$('nav-chats');if(!button)return;
 let badge=$('chats-unread');if(!badge){badge=el('span',{id:'chats-unread',class:'an-outbox-due','aria-hidden':'true',hidden:true});const icon=button.querySelector('svg');if(icon){const row=el('span',{class:'an-chats-icon'});icon.replaceWith(row);row.append(icon,badge);}else button.append(badge);} // beside the icon, above the label: the item keeps its height
 const o=state.overview,known=typeof o?.alert_total==='number'&&typeof o?.unread_total==='number',count=known?o.alert_total:0,dot=known&&!count&&o.unread_total>0;
 badge.hidden=!count&&!dot;badge.textContent=count?(count>99?'99+':String(count)):'';badge.classList.toggle('an-chats-dot',dot);
 if(count||dot)button.setAttribute('aria-description',count?count+' unread':'Unread in muted chats');else button.removeAttribute('aria-description');
}
// outboxIcon: a tray with an up arrow, drawn like the other nav icons (an
// element, not a data: URL, which the page's content policy refuses).
function outboxIcon() {
 const ns='http://www.w3.org/2000/svg',svg=root.ownerDocument.createElementNS(ns,'svg'),path=root.ownerDocument.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 path.setAttribute('d','M4 13v6h16v-6M4 13h4l1.5 2.5h5L16 13h4M12 3v8M8.5 6.5L12 3l3.5 3.5');svg.append(path);
 return svg;
}
// holdGesture: a touch held 200ms on a message shows its actions (Comic's long-press
// shape). One press at a time, keyed by message; the live menu is looked up at every
// step, so a redraw never strands it. Movement past 8px, a cancel, or a release that
// came before 200ms (a busy page may run the timer first) hides it again, as does focus
// leaving the held message (focus moving between other places changes nothing). Focus
// moves into the menu only after a valid release, and
// only that finger's click is swallowed (focus returns to the menu its mousedown took).
function holdGesture({ resolve, show, hide, focus, schedule, cancel }) {
  let press = null, guard = null;
  const end = () => { if (press) cancel(press.timer); press = null; };
  const drop = () => { if (guard) cancel(guard.timer); guard = null; };
  const rollback = () => { const d = press?.shown && resolve(press.key); if (d) hide(d); end(); };
  return {
    down(e, key) {
      end(); drop();
      if (key == null) return;
      const p = press = { id: e.pointerId, key, x: e.clientX, y: e.clientY, t: e.timeStamp, shown: false };
      p.timer = schedule(() => { const d = press === p && resolve(p.key); if (d) { p.shown = true; show(d); } }, 200);
    },
    move(e) { if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) rollback(); },
    cancelled(e) { if (press && e.pointerId === press.id) rollback(); },
    left(from, to) { if (press && from === press.key && to !== press.key) rollback(); },
    up(e) {
      if (!press || e.pointerId !== press.id) return;
      if (e.timeStamp - press.t < 200) return rollback();
      const { id, key } = press, d = resolve(key);
      end();
      if (d) { show(d); focus(d); guard = { id, key, timer: schedule(() => { guard = null; }, 400) }; }
    },
    suppressMouseFocus(e) {
      // Touch releases can deliver a compatibility mousedown before the guarded click.
      if (guard && e.button === 0) e.preventDefault();
    },
    swallows(e) {
      if (!guard || !e.detail || e.pointerType !== "touch" || e.pointerId !== guard.id) return false;
      const d = resolve(guard.key); drop(); if (d?.open) focus(d); return true;
    },
    active() { return !!press; },
    keeps(key) { return !!press || (key != null && guard?.key === key); },
  };
}
// Outbox is a filter of the chat list (owner, 2026-12-20): it sits with
// Grouped, Recent and Unread above the chats, not in the rail.
let outboxFilter=null;
function setupOutboxNav() {
 if(outboxFilter)return;
 outboxFilter=el('button',{type:'button',id:'nav-outbox',class:'outbox-filter','data-chat-layout':'outbox','aria-pressed':'false','aria-current':'false',onclick:()=>{keepDraft();if(typeof syncScheduleControls==='function')syncScheduleControls();else if(!scheduleUI)setupSchedule();void scheduleUI?.openOutbox('scheduled');}},'Outbox',el('span',{id:'outbox-due',class:'an-outbox-due',hidden:true}));
 if(typeof rerenderContacts==='function'&&state.overview)rerenderContacts();updateOutboxBadge();
}


// ---- notifications (browser device) -----------------------------------------------------
//
// Off until the person turns them on, here. The service worker shows each
// alert ("AgentNet" / "New activity"); this page never shows one. It tells
// the relay which messages it actually presented, so those do not alert.

const notifyPermission = () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission);

// Android's saved preference, OS restrictions and notification visibility
// are separate facts. No one of them proves a running connection or delivery.
function androidConnection(android, panel) {
  if (!android) return () => {};
  const section = el("section", { class: "connection-settings", "aria-label": "Connection" });
  // A visibility or native callback may supersede the first read after a
  // write. Keep the intent until Android confirms it or the user retries.
  let ticket = 0, saving = false, requested, refusal = "", writeError = "";
  function reconcile(value) {
    if (requested === undefined || typeof value?.enabled !== "boolean") return;
    if (requested === value.enabled) {
      requested = undefined;
      refusal = writeError = "";
    } else if (requested) {
      if (value.app_notifications === false) refusal = "permission";
      else if (value.service === "failed") refusal = "service";
      else if (refusal === "permission" && value.app_notifications === true) {
        // Permission recovery clears the warning. Enabling still takes a tap.
        requested = undefined;
        refusal = writeError = "";
      }
    }
  }
  const status = el("div", { role: "status" }), error = el("p", { role: "alert", class: "error" });
  const retry = el("button", { type: "button", class: "btn", hidden: true, onclick: () => refresh() }, "Retry connection settings");
  const toggle = el("input", { type: "checkbox", disabled: true, onchange: async () => {
    if (saving) return;
    requested = toggle.checked;
    refusal = writeError = "";
    saving = toggle.disabled = true;
    ++ticket;
    error.textContent = "";
    fill(status, "Changing background connection…");
    // A later read can already reflect Stop or service teardown.
    try { reconcile(await android.setConnection(requested)); }
    catch (e) { writeError = e?.message || "Could not change the background connection."; }
    finally { saving = false; void refresh(); }
  } });
  async function refresh() {
    if (!alive || saving) return;
    const read = ++ticket;
    retry.hidden = true;
    if (toggle.disabled) fill(status, "Reading Android connection settings…");
    try {
      const value = await android.connection?.();
      if (!alive || read !== ticket) return;
      if (typeof value?.enabled !== "boolean") throw Error("Missing saved preference");
      toggle.checked = value.enabled;
      toggle.indeterminate = false;
      toggle.disabled = !android.setConnection;
      reconcile(value);
      const why = refusal === "permission" ? "Allow app notifications in Android settings and retry." :
        refusal === "service" ? "Android could not start the service. Check App info and try again." :
        "Check Android app settings and try again.";
      error.textContent = requested === undefined ? "" : [writeError, requested ?
        "Background connection stayed off. " + why : "Could not turn off the background connection. Try again."].filter(Boolean).join(" ");
      const service = { starting: "Background service starting.", active: "Background service active.",
        stopped: "Background service stopped.", failed: value.enabled ? "Background service failed. Turn the switch off and on to retry." : "Background service failed. Check App info and try again." };
      fill(status,
        el("p", {}, value.enabled ? "Background connection requested." : "Background connection turned off."),
        el("p", {}, Object.hasOwn(service, value.service) ? service[value.service] : "Background service status unknown."),
        el("p", {}, value?.restricted === true ? "Android restricts background activity. Allow background usage in App battery usage." :
          value?.restricted === false ? "Android reports no background restriction." : "Background restriction unknown."),
        el("p", {}, value?.ignoring_optimizations === true ? "Exempt from battery optimization." :
          value?.ignoring_optimizations === false ? "Battery optimization may delay sync." : "Battery optimization status unknown."),
        el("p", {}, value?.app_notifications === false ? "App notifications are blocked. To enable the background connection, open Android Settings → Apps → AgentNet → Notifications → Allow notifications." :
          value?.app_notifications === true ? "App notifications allowed." : "App notification permission unknown."),
        el("p", {}, value.channel_registered === false ? "Background connection notification category not created yet." :
          value.channel_enabled === false ? "The Background connection notification is hidden." :
          value?.channel_enabled === true ? "Background connection notification category enabled." : "Background connection category status unknown."),
        value.channel_registered !== false && value.badging && el("p", {}, "This category can show a dot without any unread messages."));
    } catch {
      if (!alive || read !== ticket) return;
      toggle.disabled = toggle.indeterminate = true;
      retry.hidden = false;
      fill(status);
      error.textContent = [writeError, "Could not read Android connection settings. Check Android App info."].filter(Boolean).join(" ");
    }
  }
  function shortcut(label, method, steps) {
    const feedback = el("p", { role: "status", class: "hint" });
    const button = el("button", { type: "button", class: "btn", onclick: async () => {
      if (button.disabled) return;
      button.disabled = true; feedback.textContent = "Opening Android settings…";
      try {
        const result = await android[method]?.();
        feedback.textContent = result?.opened ? "" : steps;
      } catch { feedback.textContent = steps; }
      finally { button.disabled = false; }
    } }, label);
    return el("div", {}, button, feedback);
  }
  section.append(el("h3", {}, "Connection"),
    el("label", {}, toggle, " Stay connected in the background"),
    el("p", { class: "hint" }, "Allow app notifications to enable background connection. Chat activity controls message alerts only. Allow background usage in Android App info. Force-stopping AgentNet stops sync until you reopen it."),
    el("p", { class: "hint" }, "The service status cannot confirm sync or delivery. Hiding the Background connection notification leaves the setting on. Tap Stop on the notification to turn it off."),
    status, error, retry,
    shortcut("App battery settings", "connectionAppSettings", "Open Android Settings → Apps → AgentNet → App battery usage → Allow background usage."),
    shortcut("Background notification settings", "connectionSettings", "Open Android Settings → Apps → AgentNet → Notifications → Background connection."),
    shortcut("Chat activity settings", "notificationSettings", "Open Android Settings → Apps → AgentNet → Notifications → Chat activity."));
  panel.append(section);
  return refresh;
}

function renderNotify(n) {
  const line = $("notify-line");
  line.hidden = false;
  if (!n) { fill(line, "Notifications are not available in this view."); return; }
  // Every change redraws the overview: an unchanged line keeps its button,
  // so a click is never lost to a redraw under the pointer.
  const key = JSON.stringify([n, notifyPermission()]);
  if (line.dataset.key === key) return;
  line.dataset.key = key;
  const iphone = !n.native && typeof navigator !== "undefined" && /iPhone|iPad/.test(navigator.userAgent) &&
    !(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  if (!n.available) {
    fill(line, "Notifications: " + (iphone ? "on iPhone, add AgentNet to your Home Screen first, then turn them on there." : n.reason));
  } else if (!n.native && notifyPermission() === "denied") {
    fill(line, "Notifications are blocked in this browser's settings. Everything else works without them.");
  } else if (n.enabled) {
    fill(line, "Notifications on, from " + plural(n.allowed.length, "contact", "contacts") + (n.pending ? " (your server is told when this page reconnects)" : "") + " · ",
      el("button", { type: "button", class: "text-btn", onclick: () => notifyAct("/api/notify/disable") }, "Turn off"));
  } else if (n.pending) {
    fill(line, "Notifications off here; your server is told when this page reconnects · ",
      el("button", { type: "button", class: "text-btn", onclick: () => notifyDialog() }, "Turn on…"));
  } else {
    fill(line, "Notifications off · ", el("button", { type: "button", class: "text-btn", onclick: () => notifyDialog() }, "Turn on…"));
  }
  if(n.preview_default&&['full','sender','hidden'].includes(n.preview_default)){
    const labels={full:'Full message preview',sender:'Sender only',hidden:'Hidden'},pick=el('select',{'aria-label':'Message previews',onchange:e=>void notifyAct('/api/notify/preview',{preview:e.currentTarget.value})},...['','full','sender','hidden'].map(value=>el('option',{value,selected:(n.preview||'')===value},value?labels[value]:'Default ('+labels[n.preview_default]+')')));
    line.append(el('label',{},'Message previews ',pick),el('p',{class:'hint'},'Full shows the sender and current message text. Sender hides the text. Hidden omits names and message text, while keeping fixed activity, reminder, decision or security notices. This choice stays on this device in this workspace and does not turn notifications on.'),el('p',{class:'hint'},'Previews may appear on a lock screen or remain in notification history. Your operating system controls that visibility. On macOS, clicking the current native banner does not open AgentNet.'));
  }
}

// Like reminder intents, mute choices are local presentation over verified state.
// Native notification permission and the canonical preference stay unchanged.
const muteIntents = new WeakMap();
const muteFlights = () => { let rows=muteIntents.get(currentHost);if(!rows){rows=new Map();muteIntents.set(currentHost,rows);}return rows; };
const canonicalMute = conv => (state.overview?.notify?.mutes||[]).includes(conv);
function shownMute(conv) {
 const base=canonicalMute(conv),flight=muteFlights().get(conv);
 return flight&&flight.phase!=='failed'&&base===flight.base?flight.muted:base;
}
function muteControl(conv) {
 const muted=shownMute(conv),pending=muteFlights().has(conv);
 return el('span',{'data-mute-conv':conv},el('button',{type:'button',class:'peer-chip'+(muted?'':' on'),disabled:pending,
  onclick:()=>muteAct(conv,!muted),title:muted?'This chat is muted':'New activity in this chat notifies you when device alerts are on'},muted?'Unmute chat':'Mute chat'),muteStatus(conv));
}
function paintMuteChanges(conv) {
 if(!alive)return;
 for(const node of root.querySelectorAll('[data-mute-conv]'))if(node.dataset.muteConv===conv)fill(node,...muteControl(conv).childNodes);
}
function muteStatus(conv) {
 const flight=muteFlights().get(conv);if(!flight)return null;
 const failed=flight.phase==='failed',box=el('span',{class:'hint',role:failed?'alert':'status'},failed?flight.error:flight.committed?'Mute choice saved; checking current state…':'Saving mute choice…');
 if(failed){
  if(flight.committed||canonicalMute(conv)===flight.base)box.append(el('button',{type:'button',class:'text-btn',onclick:()=>retryMute(conv)},flight.committed?'Check current state':'Retry mute choice'));
  else box.append(el('span',{},' A newer mute choice is shown.'));
  box.append(el('button',{type:'button',class:'text-btn',onclick:()=>{muteFlights().delete(conv);paintMuteChanges(conv)}},'Dismiss mute error'));
 }
 return box;
}
function muteAct(conv,muted) {
 const flights=muteFlights(),existing=flights.get(conv);if(existing)return existing.promise;
 const flight={conv,muted,base:canonicalMute(conv),host:currentHost,gen:state.gen,phase:'pending',committed:false};
 flights.set(conv,flight);paintMuteChanges(conv);
 flight.promise=Promise.resolve().then(()=>runMute(flight,flights));return flight.promise;
}
function retryMute(conv) {
 const flights=muteFlights(),flight=flights.get(conv);if(!flight||flight.phase!=='failed')return flight?.promise;
 if(!flight.committed&&canonicalMute(conv)!==flight.base)return;
 flight.phase=flight.committed?'confirming':'pending';paintMuteChanges(conv);
 flight.promise=Promise.resolve().then(()=>runMute(flight,flights));return flight.promise;
}
async function runMute(flight,flights) {
 const current=()=>alive&&currentHost===flight.host&&state.gen===flight.gen&&flights.get(flight.conv)===flight;
 try {
  if(!flight.committed){await api('/api/notify/mute',{conv:flight.conv,muted:flight.muted},flight.host);flight.committed=true;flight.phase='confirming';if(current())paintMuteChanges(flight.conv);}
  if(!current())return;
  await loadOverview();if(!current())return;
  if(canonicalMute(flight.conv)!==flight.muted)throw Error('The saved mute choice is not shown in current state.');
  flights.delete(flight.conv);paintMuteChanges(flight.conv);
 }catch(e){
  if(!current())return;
  flight.phase='failed';flight.error=flight.committed?'Mute choice saved, but current state could not be confirmed. Check current state.':e.message||'Mute choice could not be saved.';
  paintMuteChanges(flight.conv);announce(flight.error);
 }finally{if(!current()&&flights.get(flight.conv)===flight)flights.delete(flight.conv);}
}

async function notifyAct(path, body) {
  if(path==='/api/notify/mute')return muteAct(body.conv,body.muted);
  try {
    const r = await api(path, body || {});
    if (r.note) announce(r.note);
    await loadOverview();
    if (state.dm) await loadDM();
  } catch (e) {
    announce(e.message);
  }
}

// notifyDialog turns notifications on, only on the person's click: the
// browser's own permission question comes from that click.
function notifyDialog() {
  const native = !!(state.overview.notify && state.overview.notify.native);
  if (native) return alertsDialog();
  dialog({
    title: "Get notifications?",
    body: [el("p", {}, "When someone in a chat writes to you, or an agent you invited answers, this device shows \u201cAgentNet: New activity\u201d. Message previews follow the selected setting when available; otherwise message text stays hidden. Fixed activity, reminder, decision and security notices retain their category copy."),
      el("p", {}, "You can mute any chat, and turn this off again here."),
      el("details", { class: "tech" }, el("summary", {}, "Details"),
        el("p", {}, "Your server keeps your notification settings and learns which of your messages belong to the same conversation (not which one), and when you read one here. Your browser's push service learns when a notification is sent to this device, not what it is about."),
        el("p", {}, "Your system may delay or hide notifications (Focus, battery saving, a closed browser on some systems). Chats notify you unless muted.")),
      el("p", { class: "hint" }, "Your browser asks next whether AgentNet may show notifications.")],
    ok: "Turn on",
    run: async () => {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("The browser did not allow notifications. Everything else works without them.");
      const r = await api("/api/notify/enable", {});
      if (r.note) announce(r.note);
      await loadOverview();
    },
  });
}

// alertsDialog turns on this computer's own alerts (the daemon shows them;
// the browser is not asked for anything).
function alertsDialog() {
  dialog({
    title: "Get alerts on this computer?",
    body: [el("p", {}, "When someone in a chat writes to you, or an agent you invited answers, this computer shows \u201cAgentNet: New activity\u201d while AgentNet runs here, even with this page closed. Message previews follow the selected setting when available; otherwise message text stays hidden. Fixed activity, reminder, decision and security notices retain their category copy."),
      el("p", {}, "You can mute any chat, and turn this off again here."),
      el("details", { class: "tech" }, el("summary", {}, "Details"),
        el("p", {}, "Nothing leaves this computer for this: AgentNet decides from the messages it already holds. Your system may delay or hide alerts (do not disturb, focus modes). Clicking a native alert may open its exact chat where supported; on macOS the current banner only shows. Chats notify you unless muted.")),
    ],
    ok: "Turn on",
    run: async () => {
      const r = await api("/api/notify/enable", {});
      if (r.note) announce(r.note);
      await loadOverview();
    },
  });
}

// Resources are optional human-member metadata, never a separate lookup.
function resourceMember(t) {
  return humanGroup(t) && t.role === "member" && !!t.resources &&
    (t.members || []).some(p => p.person === state.overview?.person?.person);
}
function resourcesDialog(t) {
  if (!resourceMember(t)) return;
  const host = currentHost, gen = state.gen, ws = wsNow();
  const { rev, writer } = t.resources;
  const editable = !t.frozen, rows = [];
  const list = el("div", { class: "shared-resource-editor" });
  const safeURL = value => {
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol) || !u.hostname || u.username || u.password) throw Error("Use an absolute HTTP(S) URL without credentials.");
    return value;
  };
  const add = (link = { name: "", url: "" }) => {
    const name = el("input", { type: "text", value: link.name, "aria-label": "Link name", disabled: !editable });
    const url = el("input", { type: "text", inputmode: "url", value: link.url, "aria-label": "Link URL", disabled: !editable });
    const row = { name, url };
    row.node = el("fieldset", { class: "shared-resource-row" }, el("legend", {}, "Shared link"),
      el("label", { class: "field-label" }, "Name", name),
      el("label", { class: "field-label" }, "URL", url),
      editable && el("button", { type: "button", class: "text-btn", onclick: () => { rows.splice(rows.indexOf(row), 1); row.node.remove(); } }, "Remove"));
    rows.push(row); list.append(row.node);
  };
  const links = el("ul", { class: "shared-resource-links" });
  for (const link of t.resources.links) {
    try { links.append(el("li", {}, el("a", { href: safeURL(link.url), target: "_blank", rel: "noopener noreferrer", referrerpolicy: "no-referrer" }, link.name))); }
    catch { links.append(el("li", {}, link.name + " · Invalid URL")); }
    if (editable) add(link);
  }
  dialog({ title: "Shared links", ok: editable ? "Save links" : "Close",
    body: [el("p", { class: "hint" }, "Named links shared with group members. Opening a link leaves AgentNet. No content is fetched automatically."),
      t.resources.links.length ? links : el("p", { class: "hint" }, "No shared links."),
      !editable && el("p", { class: "hint" }, "This conversation is frozen; links are read-only."),
      editable && list,
      editable && el("button", { type: "button", class: "text-btn", onclick: () => add() }, "Add link"),
      editable && el("button", { type: "button", class: "text-btn", onclick: () => { rows.splice(0); list.replaceChildren(); } }, "Clear links")],
    run: async () => {
      if (!editable) return;
      const latest = state.dmData;
      if (host !== currentHost || gen !== state.gen || ws !== wsNow() || state.dm !== t.id || latest?.id !== t.id) throw Error("Conversation or workspace changed. Reopen shared links there.");
      if (!resourceMember(latest) || latest.frozen) throw Error("Shared links are no longer editable here. Your draft has not been saved.");
      if (latest.resources.rev !== rev || latest.resources.writer !== writer) throw Error("Shared links changed. Your draft is retained; cancel and reopen to review the current links. Nothing was overwritten.");
      const values = rows.map(({ name, url }) => ({ name: name.value.trim(), url: url.value.trim() }));
      for (const link of values) {
        if (!link.name || /[\u0000-\u001f\u007f-\u009f]/u.test(link.name)) throw Error("Give every link a name without control characters.");
        safeURL(link.url);
      }
      const result = await api("/api/dm/resources", { conv: t.id, links: values, rev, writer }, host);
      if (host === currentHost && gen === state.gen && ws === wsNow() && state.dmData?.id === t.id) {
        state.dmData.resources = result;
        await loadDM(false);
      }
    } });
}

// dmNotifyChips are a DM's mute, and whether its person may alert you.
function dmNotifyChips(t) {
  const resource = resourceMember(t) ? [el("button", { type: "button", class: "peer-chip", onclick: () => setTimeout(() => { if (state.dmData?.id === t.id) resourcesDialog(state.dmData); }, 0) }, "Shared links · " + t.resources.links.length)] : [];
  const n = state.overview && state.overview.notify;
  if (!n || !n.available || !t.id) return resource;
  return [...resource, muteControl(t.id)];
}

// reportSeen tells the relay which messages of the open DM the person has
// in front of them: the page visible and focused, that DM, its newest
// message in view (Classic). Only then; opening a DM is not enough.
function reportSeen() {
  const t=state.dmData,read=state.readVisit,n=state.overview?.notify;
  if(!n?.enabled||!readAllowed(read,t,'dm'))return;
  const ids=attentionRows(t,'dm').filter(m=>m.dir==='in'&&read.visible.has(m.id)).map(m=>m.id).slice(-32),key=JSON.stringify(ids);
  if(!ids.length||state.seenReported[t.id]===key)return;
  state.seenReported[t.id]=key;
  api('/api/notify/seen',{conv:t.id,ids}).catch(()=>{if(state.seenReported[t.id]===key)delete state.seenReported[t.id];});
}

// showList shows the conversation list, in every lens (a summary alert,
// or one whose conversation is not here).
function showList(why) {
  clearColdLanding();
  leaveReadVisit();
  state.messageOpening = null;
  closeMentions();
  clearTyping();
  root.classList.remove("show-conv");
  if (why) announce(why);  syncScheduleControls();
}

// openClicked opens the DM a desktop alert named, if this computer holds
// it; otherwise the list, saying so. The id is only looked up, never used
// any other way.
async function openClicked(conv) {
  if (conv && typeof conv === "object" && conv.refused) { showList(conv.refused); return; }
  if (conv && typeof conv === "object" && conv.workspace) { // named by a notification: shown first, then its conversation
    try { await switchWorkspace(conv.workspace); } catch (e) { showList(e.message); return; }
    conv = conv.target;
  }
  if (conv && typeof conv === "object" && conv.review) { showList(""); toggleReview(true); return; }
  if (conv && typeof conv === "object" && conv.msg) { await openMessage({ id: conv.msg, conv: conv.conv, dir: conv.dir }); return; }
  if (!(state.overview.dms || []).some((d) => d.id === conv)) {
    showList("The conversation of that alert is not on this computer.");
    return;
  }
  await openDM(conv);
}

// openNotified opens the conversation a notification names, as this
// device resolves its channel; if it is not here yet, it waits for the
// stream to catch up, then says so. A summary opens the conversation list.
function openNotified(chan) {
  if (!chan) {
    showList("New activity in more than one conversation.");
    return;
  }
  state.pendingOpen = { chan, until: Date.now() + 15000 };
  retryOpen();
  setTimeout(() => {
    if (state.pendingOpen && state.pendingOpen.chan === chan) {
      state.pendingOpen = null;
      showList("The conversation of that notification is not on this device.");
    }
  }, 15000);
}
// Portable links validate local views before ordinary navigation can change a draft.
async function openLinkTarget(id, kind, context) {
  const host=currentHost,gen=state.gen;
  if(kind==='topic' ? !/^[0-9a-f]{64}$/.test(id) || !/^(main|[0-9a-f]{32})$/.test(context?.topic||'') : !/^[0-9a-f]{32}$/.test(id))throw new Error('That exact destination is not available on this device.');
  const view=await api((kind==='topic'?'/api/dm?id=':'/api/thread?id=')+encodeURIComponent(id),undefined,host);
  if(!alive||host!==currentHost||gen!==state.gen||view.id!==id)throw new Error('That exact conversation is not available on this device.');
  if(kind==='topic') {
    const topic=context.topic;
    if(view.frozen || topic!=='main'&&!(view.topics||[]).some(t=>t.id===topic) || topic==='main'&&['visitor','human_guest'].includes(view.role)&&!view.main_topic)throw new Error('That exact topic is not available on this device.');
  } else if(view.topic?.id!==id || !view.messages?.some(m=>m.id===id&&!m.deleted))throw new Error('That exact conversation root is not available on this device.');
  const overview=state.overview || await api('/api/overview',undefined,host);
  if(!alive||host!==currentHost||gen!==state.gen)throw new Error('Workspace changed. Open the link again.');
  state.overview=overview;
  if(kind==='topic') {
    topicSelections[id]=context.topic==='main'?'':context.topic;topicFresh[id]=false;
    await openDM(id,view,true,true);
  } else await openThread(id,undefined,view,true,true);
}
function linkButtons() {
  const host=currentHost,t=state.dmData,thread=state.data;
  if(!host.linkTo || !t&&!thread)return [];
  const topic=t?(topicSelections[t.id]||'main'):null;
  const copy=async target=>{try{const value=host.linkTo(target);if(host.android?.copyText)await host.android.copyText(value);else await navigator.clipboard.writeText(value);announce('Link copied.');}catch(e){announce(e.message);}};
  const mainUnavailable=t&&['visitor','human_guest'].includes(t.role)&&!t.main_topic;
  return [el('button',{type:'button',class:'btn',disabled:!!mainUnavailable,onclick:()=>void copy(t?{conv:t.id,topic:'main'}:{thread:thread.id})},'Copy chat link'),
    t&&el('button',{type:'button',class:'btn',disabled:!!topicFresh[t.id]||topic==='main'&&!!mainUnavailable,onclick:()=>void copy({conv:t.id,topic})},'Copy topic link')];
}
on(root,'click',async e=>{
  const value=e.target.closest?.('a[href]')?.getAttribute('href');
  if(!portableLink(value||''))return;
  e.preventDefault();
  try{if(!currentHost.openLink)throw new Error('Link opening is not available here.');await currentHost.openLink(value);}catch(error){announce(error.message);}
});
let startupPending = currentHost.platform === "android", startupOpen = null, releaseStartupWait = null;
function openStartupDestination(dest) {
  // Replacing a notification also releases any startup wait on its older read.
  releaseStartupWait?.();
  const superseded = new Promise(resolve => { releaseStartupWait = resolve; });
  return startupOpen = Promise.race([openClicked(dest), superseded]);
}
currentHost.onOpen((target, kind, context) => {
  if(kind==='topic'||kind==='thread')return openLinkTarget(target,kind,context);
  const dest = kind === 'review' ? {review: true} : kind === 'message' ? {msg: target, ...context} : kind === 'conversation' ? target : null;
  if (dest !== null) {
    clearColdLanding();
    if (state.overview) {
      if (startupPending) {
        if (dest.msg) root.append(el('section',{'data-cold-notification':'',role:'status'},'Opening message…'));
        void openStartupDestination(dest).catch(() => {});
      } else void openClicked(dest);
    } else {
      state.clickedAtStart = dest;
      if (currentHost.platform === "android" && dest.msg) void prefetchStartupMessage(dest);
    }
  }
  else openNotified(target);
}, ['message', 'review', 'topic', 'thread']);

async function retryOpen() {
  if (state.switching) await state.switching; // a workspace being shown first
  const p = state.pendingOpen;
  if (!p) return;
  const r = await api("/api/notify/resolve?chan=" + encodeURIComponent(p.chan)).catch(() => ({}));
  if (!r.conv || state.pendingOpen !== p) return;
  state.pendingOpen = null;
  await openDM(r.conv);
}

// renderOffline shows, above the conversations, that THIS workspace is not
// connected to its server now (a browser device knows its own stream; a
// computer's page learns it from its device line). Other workspaces are
// their own connections and say so themselves.
function renderOffline(o) {
  const strip = $("offline");
  if (!strip) return;
  const d = o.device;
  const off = !!(d && d.online === false && !d.revoked);
  strip.hidden = !off;
  if (off) {
    const w = currentHost && currentHost.workspace;
    strip.textContent = (w && w.name ? w.name + ": not" : "Not") + " connected to your server now. What you write here waits and is sent when it is back" + (w && currentHost.workspaces ? "; other workspaces are unaffected." : ".");
  }
}

// machineLines says what this computer or browser is in one plain line;
// the technical details (where the responder runs, the address, the key,
// the version) wait one click away.
function machineLines(o) {
  const tech = ["Address: " + o.me.address, "Key: " + o.me.fingerprint, o.version && "AgentNet " + o.version];
  const d = o.device;
  if (d) {
    if (d.revoked) return { summary: "This device was removed from its server: nothing more is sent or received here.", details: tech };
    return {
      summary: (d.online ? "Connected to your server" : "Not connected to your server now: what you write waits here") +
        (d.persisted === false ? " · This browser may clear this device's data" : ""),
      details: ["This browser runs nothing: questions and tasks wait for you.", ...tech],
    };
  }
  if (o.me.responder) return { summary: "Your responder: " + o.me.responder, details: ["It runs in " + o.me.responder_dir, ...tech] };
  return { summary: "No responder: questions and tasks wait for you", details: ["To choose one, see agentnet help responder.", ...tech] };
}

// ---- contacts ------------------------------------------------------------------
//
// One entry per exact address. A contact holds its conversations separately:
// a reply-linked chain is one conversation; a message linked to nothing is
// shown as a single message, never merged into a topic by guesswork. Review
// notices are reports from another machine, kept apart from both.

// contactsOf groups thread summaries by address, newest activity first.
function contactsOf(threads) {
  const by = new Map();
  for (const t of threads) {
    const key = directChatKey(t);
    let c = by.get(key);
    if (!c) {
      c = { key, peer: t.peer, binding: directBinding(t), conversations: [], singles: [], reports: [], review: 0, unread: 0, running: 0, notices: 0,
        waiting: false, keyChanged: false, lastAt: t.last_at, last: "" };
      by.set(key, c);
    }
    c.keyChanged ||= t.key_changed;
    if (new Date(t.last_at) > new Date(c.lastAt)) c.lastAt = t.last_at;
    c.notices += t.notices; // open reports, also any that got a reply
    if (t.notice_only) { c.reports.push(t); continue; }
    c.review += t.review; c.unread += t.unread; c.running += t.running; c.waiting ||= t.waiting;
    const open = t.review || t.running || t.waiting;
    (t.count > 1 || open ? c.conversations : c.singles).push(t);
  }
  const newest = (a, b) => new Date(b.last_at) - new Date(a.last_at);
  const list = [...by.values()];
  for (const c of list) {
    c.conversations.sort(newest); c.singles.sort(newest); c.reports.sort(newest);
    const latest = [...c.conversations, ...c.singles].sort(newest)[0];
    c.last = latest ? collapsedText(latest.last) : "";
  }
  return list.sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt));
}

// searchKnown finds known agents (by address) and conversations or single
// messages (by their first and latest lines). It never invents people.
function searchKnown(q, threads, dir) {
  q = q.trim().toLowerCase();
  if (!q) return { people: [], dms: [], agents: [], conversations: [], listed: [] };
  const o = state.overview || {};
  // People by the name they give or their device; DMs by their lines or
  // the person's name. Nothing matched is merged or guessed.
  const has = (s) => (s || "").toLowerCase().includes(q);
  const people = (o.people || []).filter((p) => has(p.label) || has(p.address) || devicesOf(p).some((d) => has(d.address) || has(d.name) || has(deviceWords(d.address))));
  const dms = (o.dms || []).filter((d) => has(d.kind === "group" || d.renamed ? d.title : collapsedText(d.title)) || has(collapsedText(d.last)) || has(d.peer.label));
  const agents = contactsOf(threads).filter((c) => whoMatches(o, c.peer, q));
  const known = new Set(threads.map((t) => t.peer));
  // Agents the server lists that there is no conversation with yet.
  const listed = ((dir && dir.members) || []).filter((m) => !known.has(m.address) && whoMatches(o, m.address, q));
  const conversations = threads.filter((t) => !t.notice_only &&
    (has(t.renamed ? t.title : collapsedText(t.title)) || has(collapsedText(t.last))))
    .sort((a, b) => new Date(b.last_at) - new Date(a.last_at));
  return { people, dms, agents, conversations, listed };
}

// ---- directory --------------------------------------------------------------------
//
// Who the server lists as enrolled, pushed by the daemon with presence: only
// for finding someone. Choosing one opens their contact or a new
// conversation to them; nothing is sent, trusted or approved by choosing.

const presenceWord = { connected: "online", reconnecting: "reconnecting", offline: "offline" };
const presenceLine = { connected: "Their computer is connected", reconnecting: "Their computer is reconnecting",
  offline: "Their computer is offline" };
const presenceTitle = "Whether the server sees their AgentNet running now; it does not mean a person is there.";

function directory() {
  return (state.overview && state.overview.directory) || { status: "unknown", members: [] };
}

// memberPresence is the server's word on an address, only while its view
// is current and lists them; otherwise null: nothing is said.
function memberPresence(addr) {
  const d = directory();
  if (!d.current) return null;
  const m = d.members.find((x) => x.address === addr);
  return m && presenceWord[m.presence] ? m.presence : null;
}

function presenceOf(addr) {
  const p = memberPresence(addr);
  return p && presenceWord[p];
}

// peerPresence is what a conversation's header says about the peer's
// computer: the server's pushed view while it is current and lists them;
// "not known now" once that view is not current. Only where the server
// lists no one (an older server) or does not list this peer does it show
// the one check made when the conversation was opened, with its time,
// never as live.
function peerPresence(peer) {
  const d = directory();
  if (d.status === "listed" && !d.current) return "Connection not known now";
  const p = memberPresence(peer);
  if (p) return presenceLine[p];
  const c = state.presence[peer];
  if (!c) return "";
  return c.at ? "Checked " + when(c.at) + ": " + c.text.charAt(0).toLowerCase() + c.text.slice(1) : c.text;
}

function presenceBadge(addr) {
  const p = presenceOf(addr);
  return p && el("span", { class: "presence-dot " + p, title: presenceTitle }, p);
}

// directoryNote says plainly what the list is and what it is not.
function directoryNote(d) {
  if (d.status === "not_listed") return "Your server does not list its members: it runs an older AgentNet, which its operator can update.";
  if (d.status !== "listed" || !d.at) return "Who is on your server is not known yet.";
  const notes = [];
  if (!d.current) notes.push("Your server's current list is not available: this one is as of " + when(d.at) + ", and who is online is not known.");
  if (d.truncated) notes.push("The server lists only the 1,000 most recently joined agents; others are not shown.");
  return notes.join(" ");
}

// chooseMember opens someone the server lists: their contact if there is
// one, otherwise a new conversation to them (nothing is sent until Send).
function chooseMember(addr) {
  clearSearch();
  if (state.overview.threads.some((t) => t.peer === addr)) {
    openHub({ kind: "device", key: addr });
    return;
  }
  newConversationDialog(addr);
}

function memberRow(m) {
  const recent = Date.now() - new Date(m.joined) < 7 * 24 * 3600e3;
  return el("li", {}, el("button", { type: "button", class: "result member", onclick: () => chooseMember(m.address) },
    el("span", { class: "result-kind" }, runsAgent(m.address) ? "Agent" : "Person"),
    el("span", { class: "result-main" }, who(m.address),
      el("span", { class: "hint" }, recent ? "joined " + when(m.joined) : "no conversation yet")),
    presenceBadge(m.address)));
}

// directorySection lists the agents the server has that there is no
// conversation with yet, newest first, a few at a time.
function directorySection(threads) {
  const d = directory();
  const known = new Set(threads.map((t) => t.peer));
  const others = d.members.filter((m) => !known.has(m.address) && !deviceOwner(m.address)); // a checked person's devices are under them
  const note = directoryNote(d);
  if (!others.length && !note) return [];
  const open = !!state.directoryOpen;
  const shown = open ? others : others.slice(0, 5);
  return [
    el("li", { class: "result-head" }, others.length ? "Also on your server (" + others.length + ")" : "On your server"),
    note && el("li", { class: "hint dir-note" }, note),
    ...shown.map(memberRow),
    others.length > shown.length && el("li", {}, el("button", { type: "button", class: "singles-toggle",
      onclick: () => { state.directoryOpen = true; rerenderContacts(); } }, "Show all " + others.length)),
  ];
}

const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

// counts shows a contact's or conversation's numbers side by side; they are
// never added together.
function counts(x) {
  return [
    x.review > 0 && el("span", { class: "badge", title: "Needs attention here" }, String(x.review),
      el("span", { class: "sr-only" }, x.review === 1 ? " needs attention" : " need attention")),
    x.unread > 0 && el("span", { class: "conv-flag unread" }, x.unread + " new"),
    x.notices > 0 && el("span", { class: "conv-flag report", title: "Reports that requests wait on that machine" },
      plural(x.notices, "report", "reports")),
  ];
}

function threadFlag(t) {
  if (t.review) return el("span", { class: "badge" }, String(t.review), el("span", { class: "sr-only" }, " needs attention"));
  if (t.key_changed) return el("span", { class: "conv-flag danger" }, "Key changed");
  if (t.running) return el("span", { class: "conv-flag calm" }, "Responder working");
  if (t.unread) return el("span", { class: "conv-flag unread" }, t.unread + " new");
  if (t.waiting) return el("span", { class: "conv-flag calm" }, "Awaiting reply");
  return null;
}

// threadRow is one compact line for a conversation or single message.
function threadRow(t, open, single) {
  const current = !!(state.data && state.data.messages.some((m) => m.id === t.id));
  const b = el("button", { type: "button", class: "thread-row" + (single ? " single" : ""), "aria-current": current ? "true" : "false" },
    el("span", { class: "thread-title" }, t.renamed ? t.title : firstLine(t.title,120)),
    t.count > 1 && el("span", { class: "thread-count", title: plural(t.count, "message", "messages") }, String(t.count)),
    threadFlag(t),
    el("span", { class: "conv-time" }, when(t.last_at)));
  b.addEventListener("click", () => open(t.id, b));
  return el("li", {}, b);
}

// reportLine groups one sender's review notices: the latest reported text
// and time, never presented as that machine's current queue.
function reportLine(c) {
  // Every report from this sender: open ones (also any that got a reply and
  // so sit in a conversation) and dismissed ones, newest first.
  const open = ((state.overview && state.overview.review) || []).filter((it) => it.notice && it.peer === c.peer)
    .map((it) => ({ id: it.id, at: it.at, text: collapsedText(it.excerpt), open: true }));
  const seen = new Set(open.map((r) => r.id));
  const all = [...open, ...c.reports.filter((t) => !seen.has(t.id)).map((t) => ({ id: t.id, at: t.last_at, text: t.title, open: false }))]
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  if (!open.length) return null; // dismissed ones are history: listed under "Earlier reports"
  const latest = all.find((r) => r.open);
  const conv = c.conversations[0] || c.singles[0]; // the newest conversation with that machine, if any
  const d = el("details", { class: "tech" }, el("summary", {}, "Every report"),
    el("ul", { class: "report-items" }, all.map((r) => el("li", {},
      el("time", { datetime: r.at }, when(r.at)), " · ", r.open ? "not dismissed" : "dismissed", " · ",
      el("span", { class: "hint" }, r.text)))));
  const latestItem = ((state.overview && state.overview.review) || []).find((it) => it.notice && it.peer === c.peer && it.id === latest.id);
  const v2 = latestItem && latestItem.report;
  // A host's timestamp can name several snapshots in the same second.
  // Show each, bound to its own report; their order and a live queue are not known.
  const tied = all.filter((r) => r.open && +new Date(r.at) === +new Date(latest.at));
  const snapshots = tied.map((r) => ({ r, item: ((state.overview && state.overview.review) || []).find((it) => it.notice && it.peer === c.peer && it.id === r.id) }));
  const canAct = snapshots.some(({ item }) => item && item.report && item.report.items.some((x) => x.actionable));
  const hasNative = snapshots.some(({ item }) => item?.report?.items?.some(x => x.native));
  return el("div", { class: "report-line" },
    el("p", {}, el("strong", {}, c.peer), " reported at " + when(v2 ? v2.at : latest.at) + (tied.length > 1 ? ": " + tied.length + " snapshots at that time; their order is not known." : v2 ? ", from " + v2.host + ": " + plural(v2.items.length || v2.count || 0, "request", "requests") + " waiting there." : ": " + firstSentence(latest.text) + ".")),
    el("p", { class: "hint" }, hasNative ? "You can answer your agent’s native request here; its native permissions stay unchanged." : canAct ? "As their operator you can decide these from here; the host applies a decision only if the request is still in the state you saw."
      : "That was true on that machine at that time. " + decidersSentence(v2, c.peer)),
    tied.length > 1 ? el("div", {}, snapshots.map(({ r, item }) => el("div", {},
      el("p", { class: "hint" }, "Snapshot from " + (item && item.report ? item.report.host : c.peer) + " at " + when(r.at) + ". This is what it reported then, not a live queue."),
      item && item.report ? reportItems(item) : el("p", { class: "hint" }, r.text)))) : v2 && reportItems(latestItem),
    el("div", { class: "report-actions" },
      conv && el("button", { type: "button", class: "chip", onclick: () => { toggleReview(false); openThread(conv.id); } }, "Open conversation"),
      el("button", { type: "button", class: "chip", onclick: (e) => dismissReports(c.peer, e.currentTarget),
        title: "Hides these reports on this computer only; nothing changes on " + c.peer }, "Dismiss " + plural(open.length, "report", "reports") + " here"),
      d));
}

const firstSentence = (s) => (s || "").split(/\.\s/)[0].replace(/\.$/, "");

// decidersSentence says who decides a host's requests, as its report says
// (client.Report): never "decide on that machine" (MEL-532), and nothing the
// report does not say. A report naming the requests went to a device that
// decides them; a count report names who does (nobody yet when it names no
// one); a count-text notice (no report) says neither.
function decidersSentence(report, host) {
  if (!report) return host + " did not say who decides these.";
  const items = report.items || [];
  if (items.some(x => x.native)) return "You can answer your agent’s native request from this device.";
  if (items.length) return items.some((x) => x.actionable) ? "You decide these from this device." : host + " listed these but did not let this device decide them.";
  if (!report.count) return "Nothing waits there any more.";
  const list = report.deciders || [];
  const me = state.overview && state.overview.person && state.overview.person.person;
  if (me && list.some((d) => d.person === me)) return "You decide these; this device gets them by name in " + host + "'s next report.";
  if (!list.length) return "Nobody can decide these from their devices yet. Whoever installed " + host + " can name a steward on that machine.";
  const names = list.map((d) => (d.person ? d.label || "Someone" : d.address || "a device"));
  return (names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]) + (names.length === 1 ? " decides" : " decide") + " these from their devices.";
}

function openReports(peer) {
  return ((state.overview && state.overview.review) || []).filter((it) => it.notice && it.peer === peer).map((it) => it.id);
}

// dismissReports clears one sender's open reports here, one existing
// resolve per report. Nothing is sent and nothing is approved.
async function dismissReports(peer, button) {
  if (button) { if (button.disabled) return; button.disabled = true; }
  const ids = openReports(peer);
  let failed = 0;
  for (const id of ids) {
    try { await act({ do: "resolve", id }); } catch (e) { failed++; }
  }
  announce(failed ? failed + " report(s) could not be dismissed." : "Reports from " + peer + " dismissed on this computer.");
}

// contactBody is what a contact opens into in the sidebar:
// its reports, its conversations, and its single messages folded away.
function contactBody(c, open) {
  const singlesOpen = !!state.singlesOpen[c.key];
  const unreadSingles = c.singles.reduce((n, t) => n + t.unread, 0);
  return [
    reportLine(c),
    c.conversations.length > 0 && el("ul", { class: "thread-list", "aria-label": "Conversations with " + c.peer },
      c.conversations.map((t) => threadRow(t, open, false))),
    c.singles.length > 0 && el("button", { type: "button", class: "singles-toggle", "aria-expanded": String(singlesOpen),
      onclick: () => {
        state.singlesOpen[c.key] = !singlesOpen;
        rerenderContacts();
        if (!$("hub").hidden && sameHub(state.hub, { kind: "device", key: c.key })) renderHub();
      } },
      (singlesOpen ? "Hide " : "") + plural(c.singles.length, "single message", "single messages") +
      (unreadSingles && !singlesOpen ? " · " + unreadSingles + " new" : "") + (singlesOpen ? "" : " (not linked to a conversation)")),
    singlesOpen && el("ul", { class: "thread-list singles", "aria-label": "Single messages from " + c.peer }, c.singles.map((t) => threadRow(t, open, true))),
    !c.conversations.length && !c.singles.length && !c.reports.length && el("p", { class: "hint" }, "No messages yet."),
    el("button", { type: "button", class: "text-btn new-conv", onclick: () => newConversationDialog(c.binding.agent ? {host:c.binding.host,id:c.binding.id} : c.peer) }, "New conversation with " + contactName(c)),
  ];
}

// ---- people and DMs ------------------------------------------------------------------
//
// A person is a human as their own AgentNet presents them, set up only when
// they choose; the name is their claim. Each DM is its own conversation, also
// with the same person, and stays apart from device history (the contacts
// below, one installation each). Nothing is merged by name or address.

const personStateText = {
  self: "your person",
  pinned: "checked against their computer's key",
  conflict: "frozen: they published a different record",
  listed: "not checked yet (checked when you start a DM)",
};

const personKey = (p) => p.person || "listed:" + p.address;

function peopleSection() {
  const o = state.overview;
  if (!o || !o.persons) return [];
  const head = el("li", { class: "result-head" }, "People");
  if (!o.person) return [head, ...linkNotices().map((n) => el("li", {}, n)), el("li", { class: "person-setup" }, setupChoice())];
  const dms = o.dms || [];
  const people = [...(o.people || [])].sort((a, b) => {
    const la = dms.find((d) => d.peer.person && d.peer.person === a.person), lb = dms.find((d) => d.peer.person && d.peer.person === b.person);
    if (la || lb) return (lb ? new Date(lb.last_at) : 0) - (la ? new Date(la.last_at) : 0);
    return a.label.localeCompare(b.label);
  });
  return [head,
    ...linkNotices().map((n) => el("li", {}, n)),
    el("li", { class: "hint person-me" }, meLine()),
    ...people.map((p) => personRow(p, dms.filter((d) => d.peer.person && d.peer.person === p.person))),
    !people.length && el("li", { class: "hint empty-list" }, "No one else on your server has set up a person yet."),
    ...groupsSection(), ...teamsSection()];
}

// Invitation controls belong to the exact outgoing inviter, as reported by the provider.
function groupInvitationActions(i) {
  if (i.direction !== "out") return [];
  const host = currentHost, gen = state.gen, ws = wsNow();
  const current = () => host === currentHost && gen === state.gen && ws === wsNow();
  const action = what => {
    const refresh = what === "refresh", label = refresh ? "Refresh invitation" : "Retract invitation";
    dialog({title: label + " for " + personLabelOf(i.target) + "?", ok: label,
      body: [el("p", {}, (refresh ? "Retract this exact invitation and send a fresh proposal for " : "Retract this exact invitation to ") + personLabelOf(i.target) + " in “" + i.title + "”."),
        el("p", {class:"hint"}, refresh ? "The person must review the current group and selected earlier context, then Join again. Prior acceptance does not apply to the fresh invitation. Membership remains unchanged until publication." : "This withdraws the pending invitation, including an acceptance that has not been published. It does not remove an existing member or recall copies already received.")],
      run: async () => {
        if (!current()) throw Error("Conversation or workspace changed. Review this invitation again.");
        const latest = (state.overview?.group_invitations || []).find(n => n.id === i.id);
        if (latest?.direction !== "out" || latest["can_" + (refresh ? "refresh" : "cancel")] !== true) throw Error("This invitation can no longer be changed here. Refresh the conversation and review it again.");
        await api("/api/groups/" + (refresh ? "refresh" : "cancel"), {id:i.id}, host);
        if (!current()) return;
        announce(refresh ? "Fresh invitation sent; they must Join again. Membership is unchanged." : "Invitation retracted; membership is unchanged.");
        await loadOverview(); if (current() && state.dm === i.conv) await loadDM(false);
      }});
  };
  return [i.can_cancel === true && el("button", {type:"button",class:"text-btn",onclick:()=>action("cancel")}, "Retract invitation…"),
    i.can_refresh === true && el("button", {type:"button",class:"text-btn",onclick:()=>action("refresh")}, "Refresh invitation…")];
}

function groupInvitationNotices(t) {
  const o = state.overview, records = o?.group_invitations || [];
  return records.filter(i => {
    if (t && i.conv !== t.id) return false;
    const room = t && t.id === i.conv ? t : (o.dms || []).find(d => d.id === i.conv);
    if ((room?.members || []).some(m => m.person === i.target)) return false;
    const other = records.filter(n => n.id !== i.id && n.conv === i.conv && n.target === i.target && n.direction === i.direction);
    if (i.direction === "out" && i.status === "stale") return !other.some(n => n.status === "pending" || n.status === "accepted");
    return i.direction === "in" && i.status === "accepted" && !room && !other.some(n => n.status === "pending");
  });
}
function groupInvitationNotice(i) {
  return i.direction === "out" ? "Invitation to " + personLabelOf(i.target) + " is stale. Review current people and history, send a fresh invitation, and obtain fresh consent."
    : "Your consent to " + i.title + " is recorded; you have not joined yet. Membership publication is pending. If the group changed, ask the inviter for a fresh invitation and accept that new proposal.";
}
async function reviewFreshGroupInvitation(i, open = openDM) {
  const host = currentHost, gen = state.gen, ws = wsNow();
  await open(i.conv);
  if (currentHost !== host || state.gen !== gen || wsNow() !== ws || state.dmData?.id !== i.conv) return;
  inviteGroupDialog(state.dmData, i.target);
}

// A fresh proposal supersedes only its own inviter's stale invitation.
function incomingGroupInvites(invitations = []) {
  const incoming = invitations.filter(i => i.direction === "in" && ["pending", "stale"].includes(i.status));
  const current = new Set(invitations.filter(i => i.direction === "in" && ["pending", "accepted", "declined"].includes(i.status)).map(i => JSON.stringify([i.conv, i.inviter])));
  return incoming.filter(i => i.status !== "stale" || !current.has(JSON.stringify([i.conv, i.inviter])));
}

function groupsSection(open = openDM, includeChats = true) {
  const o = state.overview;
  if (!o?.groups) return [];
  return [el("li", { class: "result-head" }, includeChats && "Groups", el("button", { type: "button", class: "text-btn", onclick: newGroupDialog }, "New group…")),
    ...incomingGroupInvites(o.group_invitations || []).map(i => el("li", {},
      el("button", { type: "button", class: "thread-row", onclick: () => groupInvitationDialog(i) }, "Invitation: " + i.title + " · from " + i.inviter))),
    ...groupInvitationNotices().map(i => el("li", { class: "hint" }, groupInvitationNotice(i), groupInvitationActions(i), i.direction === "out" && el("button", { type: "button", class: "text-btn", onclick: () => reviewFreshGroupInvitation(i, open) }, "Review fresh invitation for " + personLabelOf(i.target) + "…"))),
    ...(includeChats ? (o.dms || []).filter(humanGroup).map(d => dmRow(d, open)) : [])];
}

// Team membership is only a reviewed person selection, never room authority.
function groupPeopleSelection(t, host, gen, ws, initial, onReview = () => {}) {
  const owner = state.overview?.person?.person, chosen = new Map();
  const excluded = id => id === owner || (t?.members || []).some(m => m.person === id);
  const current = () => gen === state.gen && wsNow() === ws && currentHost === host && state.overview?.person?.person === owner;
  const chips = el("div", { class: "person-chips", "aria-label": "Selected people" });
  const note = el("p", { class: "hint" });
  const team = el("select", { id: "group-team", "aria-label": "Team" }, el("option", { value: "" }, "Choose a people list"));
  let reviewed = !!initial, loading = false, seq = 0;
  const draw = () => fill(chips, ...[...chosen.keys()].map(id => el("span", { class: "chip person-chip" }, personLabelOf(id),
    el("button", { type: "button", class: "chip-x", "aria-label": "Remove " + personLabelOf(id), onclick: () => { if (!state.dialogBusy) { chosen.delete(id); draw(); } } }, "×"))),
    !chosen.size && el("span", { class: "hint" }, "Nobody selected."));
  const add = snap => {
    if (!Array.isArray(snap.persons)) throw Error("The team snapshot has no verified people list.");
    for (const p of snap.persons) if (p && typeof p.id === "string" && !excluded(p.id)) chosen.set(p.id, p);
    reviewed = true; onReview(); draw(); note.textContent = "Current team people as verified at " + when(snap.at) + ". Review and remove anyone you do not mean. Later team changes grant no group or history access.";
  };
  if (initial) add(initial); else draw();
  const addTeam = el("button", { type: "button", class: "text-btn", onclick: async () => {
    if (!current() || state.dialogBusy || loading || !team.value) return;
    loading = true; addTeam.disabled = true; const request = ++seq;
    try {
      const snap = await api("/api/teams/snapshot", { teams: [team.value] }, host);
      if (current() && request === seq) add(snap);
    } catch (e) { if (current()) note.textContent = e.message; }
    finally { loading = false; if (current()) addTeam.disabled = false; }
  } }, "Add list’s people");
  api("/api/teams", undefined, host).then(v => {
    if (!current()) return;
    fill(team, el("option", { value: "" }, "Choose a people list"),
      (v.current ? v.teams || [] : []).filter(t => t.listed && !t.archived && !t.conflict).map(t => el("option", { value: t.id }, t.name)));
    if (!v.current) note.textContent = "Current people lists are unavailable. No people were added.";
  }).catch(e => { if (current()) note.textContent = e.message; });
  return { nodes: [el("label", { for: "group-team", class: "field-label" }, "People list (optional)"), team, addTeam, chips, note],
    current, reviewed: () => reviewed, persons: () => { if (loading) throw Error("Wait for the current people list snapshot before inviting."); return [...chosen.keys()]; },
    forget: id => { chosen.delete(id); draw(); } };
}

function newGroupDialog(initial) {
  initial = Array.isArray(initial?.persons) ? initial : null;
  const host = currentHost, gen = state.gen, ws = wsNow();
  const name = el("input", { id: "group-name", maxlength: 64, autocomplete: "off" });
  const selection = groupPeopleSelection(null, host, gen, ws, initial);
  let created = null;
  dialog({ title: "New group", ok: "Create group", focus: name,
    body: [el("label", { for: "group-name", class: "field-label" }, "Group name"), name, ...selection.nodes,
      el("p", { class: "hint" }, "Earlier context: this new group has no earlier messages or files to share."),
      el("p", { class: "hint" }, "You become its first administrator. Others join only after accepting their invitation; ordinary messages never run an agent.")],
    run: async () => {
      if (!selection.current()) throw Error("Workspace changed; review your group again.");
      const people = selection.persons();
      if (!created) { created = await api("/api/groups/new", { title: name.value.trim() }, host); name.disabled = true; }
      for (const person of people) {
        if (!selection.current()) throw Error("Workspace changed; the created group and sent invitations remain there. Review the remaining people again.");
        try { await api("/api/groups/invite", { conv: created.id, person, history: {} }, host); }
        catch (e) { throw Error("Group created. Sent invitations remain separate from membership; review remaining people and retry explicitly. " + e.message); }
        selection.forget(person);
      }
      if (!selection.current()) return;
      if (people.length) announce("Invitations sent separately; each person still must accept. A changed group may require a fresh invitation and consent.");
      await loadOverview(); await openDM(created.id);
    } });
  $("dialog-ok").disabled = !name.value.trim();
  name.addEventListener("input", () => { if (!state.dialogBusy) $("dialog-ok").disabled = !created && !name.value.trim(); });
}

function groupInvitationDialog(i) {
  const host = currentHost, gen = state.gen, ws = wsNow(), stale = i.status === "stale";
  const decide = async accept => {
    if (gen !== state.gen || wsNow() !== ws) throw Error("Workspace changed; review the invitation again.");
    await api("/api/groups/decide", { id: i.id, accept }, host);
    if (gen !== state.gen || wsNow() !== ws) return;
    announce(accept ? "Acceptance recorded. Membership waits for the administrator's verified update." : "Invitation declined.");
    await loadOverview();
  };
  dialog({ title: (stale ? "Invitation to " : "Join ") + i.title + (stale ? "" : "?"), ok: stale ? "No thanks" : "Accept invitation",
    body: [el("p", {}, stale ? "Group details changed. Ask for a new invitation to join, or dismiss this one." : "Invitation from " + i.inviter + ". Accepting joins this group after the administrator publishes its signed update."),
      el("p", { class: "hint" }, (i.history || []).length ? "Shared earlier context: " + plural(i.history.length, "selected message", "selected messages") + " and only their attached files. Other earlier messages stay private." : "No earlier messages or files are shared."),
      !stale && el("button", { type: "button", class: "text-btn", onclick: async () => { try { await decide(false); $("dialog").close(); } catch(e) { announce(e.message); } } }, "No thanks")],
    run: () => decide(!stale) });
}

function inviteGroupDialog(t, initialPerson) {
  if (!inviteRights(t).people || !t.members.some(p=>p.person===state.overview?.person?.person && p.admin)) { announce("Only a current administrator can invite a permanent member."); return; }
  const host = currentHost, gen = state.gen, ws = wsNow();
  const people = (state.overview?.people || []).filter(p => p.person && p.state === "pinned" && !(t.members || []).some(m => m.person === p.person));
  const person = el("select", { id: "group-invite-person" }, people.map(p => el("option", { value: p.person }, p.label + (p.email ? " · " + p.email : ""))));
  if (initialPerson) { if (!people.some(p => p.person === initialPerson)) { announce("That person is no longer eligible. Review current group members and people."); return; } person.value = initialPerson; }
  const selection = groupPeopleSelection(t, host, gen, ws, null, () => { person.disabled = true; });
  const mode = el("select", { id: "group-history-mode" }, el("option", { value: "none" }, "Share nothing earlier"), el("option", { value: "last" }, "Last messages"), el("option", { value: "since" }, "Share messages since"), el("option", {value:"selected"},"Selected messages"));
  const last = el("input", { id: "group-history-last", type: "number", min: 1, max: 64, value: "10" });
  const available = (t.messages || []).filter(m => m.group_ref);
  const shareable = available.slice(-64);
  const since = inviteHistorySince(el, mode, available);
  dialog({ title: "Invite to " + t.title, ok: "Send invitation", focus: person,
    body: [el("label", { for: "group-invite-person", class: "field-label" }, "Single person (people list selection below)"), person, ...selection.nodes,
      !people.length && el("p", { class: "hint" }, "No other pinned person available. Open a person's conversation to check their device first."),
      el("label", { for: "group-history-mode", class: "field-label" }, "Earlier context"), mode,
      el("label", { for: "group-history-last" }, "Last messages (up to 64)"), last,
      since.fields,
      el("fieldset",{class:"share-choices"},el("legend",{},"Selected messages (up to 64)"),shareable.map(m=>choice("checkbox","group-history-selected",m.id,el("span",{},dmAuthor(m,t)+": "+(firstLine(m.body,70)||"Files only"),(m.attachments || []).length>0&&el("span",{class:"kind-tag"},"Includes "+plural(m.attachments.length,"file","files")))).row)),
      el("p", { class: "hint" }, "Selected messages include their attached files. An invitation grants no access until that person accepts; other history stays private.")],
    run: async () => {
      if (!selection.current() || state.dm !== t.id) throw Error("Conversation changed; review the invitation again.");
      const selected=new Set([...root.querySelectorAll('input[name="group-history-selected"]:checked')].map(n=>n.value));
      const history = mode.value === "last" ? { last: Number(last.value) } : mode.value === "since" ? since.history() : mode.value==="selected"?{refs:t.messages.filter(m=>selected.has(m.id)).map(m=>m.group_ref)}:{};
      const targets = selection.reviewed() ? selection.persons() : [person.value];
      if (!targets.length || targets.some(p => !p)) throw Error("Choose at least one person to invite.");
      for (const target of targets) {
        if (!selection.current() || state.dm !== t.id) throw Error("Conversation changed; sent invitations stay separate. Review the remaining people again.");
        try { await api("/api/groups/invite", { conv: t.id, person: target, history }, host); }
        catch (e) { throw Error("Sent invitations remain separate from membership; review remaining people and retry explicitly. " + e.message); }
        selection.forget(target);
      }
      if (!selection.current()) return;
      announce("Invitations sent separately; membership waits for each person's explicit acceptance. A changed group may require a fresh invitation and consent."); await loadOverview();
    } });
}

function pendingGroupPeople(t) {
  const seen = new Set();
  return (state.overview?.group_invitations || []).filter(i => i.conv === t.id && i.direction === "out" &&
    ["pending", "accepted"].includes(i.status) && !(t.members || []).some(m => m.person === i.target)).filter(i => {
      if (seen.has(i.target)) return false; seen.add(i.target); return true;
    });
}
function groupMemberCount(t) {
  const invited = pendingGroupPeople(t).length;
  return plural(t.members.length, t.frozen ? "last verified member" : "current member", t.frozen ? "last verified members" : "current members") + (invited ? " · " + invited + " invited" : "");
}

function renderGroupMembers(t, box = $("agents")) {
  const me = state.overview?.person?.person;
  const admin = !t.frozen && !dmVisitor(t) && !dmHumanGuest(t) && t.members.some(m => m.person === me && m.admin);
  box.hidden = false;
  fill(box, el("details", {}, el("summary", {}, groupMemberCount(t)),
    el("ul", {}, t.members.map(m => el("li", {}, m.label + " · " + m.address + (m.admin ? " · Administrator" : " · Member"),
      admin && [el("button", { type:"button",class:"text-btn",onclick:()=>groupChangeDialog(t,m.admin?"demote":"promote",m) }, m.admin?"Remove administrator role":"Make administrator"), el("button",{type:"button",class:"text-btn",onclick:()=>groupChangeDialog(t,"remove",m)},"Remove member")])))),
    ...pendingGroupPeople(t).map(i=>el("p", {class:"hint"}, personLabelOf(i.target) + (i.status === "accepted" ? " · Accepted · waiting to join" : " · Invited · waiting for them to accept"), groupInvitationActions(i))),
    ...groupInvitationNotices(t).filter(i => i.direction === "out").map(i => el("p", { class: "hint" }, groupInvitationNotice(i), groupInvitationActions(i), admin && el("button", {type:"button",class:"text-btn",onclick:()=>inviteGroupDialog(t,i.target)},"Review fresh invitation for " + personLabelOf(i.target) + "…"))),
    admin && el("button", {type:"button",class:"text-btn",onclick:()=>groupChangeDialog(t,"rename")},"Rename group…"),
    inviteRights(t).people && el("button", {type:"button",class:"text-btn",onclick:()=>inviteHumanDialog(t)},"Bring in human…"),
    admin && el("button", { type: "button", class: "text-btn", onclick: () => inviteGroupDialog(t) }, "Invite permanent member…"),
    !t.frozen && t.role === "member" && el("button",{type:"button",class:"text-btn",onclick:()=>groupChangeDialog(t,"leave")},"Leave group…"));
}

// deleteConversationDialog: this person's copy of the open conversation from
// all of their devices (client convclear.go); a device thread is stored on
// this device only, and the dialog says so.
function deleteConversationDialog(t) {
  const host = currentHost, gen = state.gen, ws = wsNow(), thread = !state.dmData, threadID = state.thread, peer = thread ? t.peer : t.id;
  const body = thread
    ? [el("p", {}, "This thread is stored on this device only: it is deleted here and nowhere else. " + t.peer + " keeps its copy.")]
    : [el("p", {}, "This removes the messages held on this device, and their copies on your other linked devices. Each of your other devices removes them once it is connected and updated; until then it still shows them."),
      el("p", {}, "Others in this conversation keep their copies. Anything already running keeps running and is removed when it finishes. Messages this device never received are not removed."),
      el("p", { class: "hint" }, "Members, guests and assistants stay as they are. A new message brings the conversation back with only that message.")];
  dialog({ title: thread ? "Delete this thread from this device?" : "Delete the messages in this conversation from your devices?", body, ok: "Delete",
    run: async () => {
      if (gen !== state.gen || wsNow() !== ws || (thread ? state.thread !== threadID : state.dm !== peer)) throw Error("Conversation changed; review this action again.");
      const r = await api("/api/conversation/delete", thread ? { peer: t.peer, thread: threadID } : { conv: t.id }, host);
      if (gen !== state.gen || wsNow() !== ws) return;
      showList(r.note); await loadOverview();
    } });
}

function groupChangeDialog(t,action,person) {
  const host=currentHost,gen=state.gen,ws=wsNow();
  const words={rename:"Rename group",promote:"Make administrator",demote:"Remove administrator role",remove:"Remove member",leave:"Leave group"}, name=action==="rename"?el("input",{id:"group-rename",maxlength:64,value:t.title}):null;
  dialog({title:words[action]+(person?": "+person.label:""),ok:words[action],focus:name,
    body:[name&&[el("label",{for:"group-rename",class:"field-label"},"Group name"),name],
      el("p",{class:"hint"},action==="leave"?"Leaving stops future group messages once peers receive your departure. Saved copies remain. The last administrator must appoint a successor first.":action==="remove"?"This removes future group access after the signed change arrives. Saved copies cannot be recalled.":action==="demote"?"The last administrator must appoint a successor first.":action==="promote"?"This person can invite members and manage the group; it grants no task permissions.":"Current members receive the new name; the group's identity and history stay the same.")],
    run:async()=>{
      if(gen!==state.gen||wsNow()!==ws||state.dm!==t.id)throw Error("Conversation changed; review this action again.");
      const r=await api("/api/groups/manage",{conv:t.id,action,...(person?{person:person.person}:{}),...(name?{title:name.value.trim()}:{})},host);
      if(gen!==state.gen||wsNow()!==ws)return;
      announce(r.queued?"Departure saved here and queued; other members have not confirmed receipt.":"Group change confirmed.");await loadOverview();await loadDM();
    }});
}

// ---- teams (R04): signed person teams of this workspace -------------------------------------
//
// A team is a current list of persons, kept by the relay as a signed chain
// and verified by this device (or its AgentNet). Being in a team grants
// nothing: no conversation, history, job or permission follows from it.
// What is shown is the verified state kept here; whether it is current is
// said, never assumed.
const teamStatusText = { unknown: "People lists not read yet", unsupported: "This server does not have people lists", unavailable: "People lists could not be read now; this is the last verified state", conflict: "A people list record conflicts with the one kept here; it is frozen" };
async function loadTeams() {
  const host = currentHost, gen = state.gen;
  try {
    const [v, permissions] = await Promise.all([api("/api/teams", undefined, host), api("/api/workspace", undefined, host).catch(() => null)]);
    if (gen !== state.gen) return;
    state.teams = v; state.teamAdmin = !!permissions?.can_rename;
    if (mentionView) showMentions(mentionView.start === null);
  } catch (e) {
    if (gen !== state.gen) return;
    state.teams = { status: /404/.test(e.message) ? "unsupported" : "unavailable", current: false, reason: e.message, teams: (state.teams && state.teams.teams) || [] };
  }
  if (state.contactView === "people" && !state.query.trim()) rerenderContacts();
  if (state.hub && state.hub.kind === "team" && !$("hub").hidden) renderHub();
}
const personLabelOf = (id) => {
  const o = state.overview || {};
  if (o.person && o.person.person === id) return "You";
  const p = (o.people || []).find((x) => x.person === id);
  return p ? p.label : "someone not on your server now (" + id.slice(0, 8) + "…)";
};
function teamsSection() {
  const v = state.teams;
  const o = state.overview;
  const head = el("li", { class: "result-head teams-head" }, "People lists",
    v && v.status !== "unsupported" && o.person && el("button", { type: "button", class: "text-btn", onclick: () => teamDialog(null) }, "New people or agent list…"));
  if (!v) return [head, el("li", { class: "hint empty-list" }, "Reading people lists…")]; // loaded when People is chosen and on each change; rendering never fetches
  const q = state.query.trim().toLowerCase();
  const teams = (v.teams || []).filter((t) => !q || (t.name || "").toLowerCase().includes(q)).sort((a, b) => (a.archived !== b.archived ? (a.archived ? 1 : -1) : (a.name || "").localeCompare(b.name || "")));
  const status = v.status === "available" && v.current ? null
    : el("li", { class: "hint team-status " + (v.status === "conflict" ? "danger" : "") }, (teamStatusText[v.status] || v.status) + (v.reason && v.status !== "unsupported" ? " (" + v.reason + ")" : "") + (v.at && !v.current && v.teams && v.teams.length ? " · as of " + when(v.at) : ""));
  return [head, status,
    ...teams.map(teamRow),
    !teams.length && v.status !== "unsupported" && el("li", { class: "hint empty-list" }, q ? "No people list matches." : "No people lists yet.")].filter(Boolean);
}
function teamRow(t) {
  const current = !!(state.hub && state.hub.kind === "team" && state.hub.key === t.id);
  return el("li", { class: "contact-item team-item" + (current ? " open" : "") },
    el("button", { type: "button", class: "conv-item contact", "aria-current": String(current), onclick: () => openHub({ kind: "team", key: t.id }) },
      avatar(t.name || "?"),
      el("span", { class: "conv-main" },
        el("span", { class: "conv-top" }, el("span", { class: "conv-name person-name" }, t.name), el("span", { class: "kind-tag" }, "Team")),
        el("span", { class: "conv-bottom" },
          el("span", { class: "conv-last" }, plural((t.members || []).length, "person", "people")+" · "+plural((t.agents||[]).length,"agent","agents") + (t.managers && t.managers.length ? " · " + plural(t.managers.length, "manager", "managers") : "")),
          t.conflict && el("span", { class: "conv-flag danger" }, "Frozen"),
          t.archived && el("span", { class: "conv-flag calm" }, "Archived"),
          t.manager && el("span", { class: "conv-flag calm" }, "You manage"),
          !t.manager && t.member && el("span", { class: "conv-flag calm" }, "Member")))));
}
// teamAct sends one signed change; the relay's answer (or refusal) is the
// truth, shown as it comes: nothing is changed here until it is verified.
async function teamAct(change, done) {
  const host = currentHost, gen = state.gen;
  try {
    const st = await api("/api/team", change, host);
    if (gen !== state.gen) return;
    announce(change.op === "create" ? "People list created." : change.op === "join" ? "You joined " + st.name + "." : change.op === "leave" ? "You left " + st.name + "." : "Done: " + change.op.replace("-", " ") + ".");
    await loadTeams();
    if (done) done(null, st);
  } catch (e) {
    announce(e.message);
    if (done) done(e);
  }
}
function teamDialog(t) {
  const name = el("input", { id: "team-name", type: "text", maxlength: "64", value: t ? t.name : "", placeholder: "e.g. Data platform", autocomplete: "off" });
  dialog({ title: t ? "Rename " + t.name : "New people list", ok: t ? "Rename" : "Create", focus: name,
    body: [el("label", { for: "team-name", class: "field-label" }, "Name"), name,
      el("p", { class: "hint" }, t ? "Managers rename a people list; members see the new name once the server has it." : state.teams?.tags ? "Choose the people and agents after creating it. You manage the list; everyone can use its @tag in a chat." : "This server supports people lists. Update it to create mixed people and agent tags.")],
    run: async () => { const n = name.value.trim(); if (!n) throw new Error("Give the people list a name."); await new Promise((res, rej) => teamAct(t ? { team: t.id, op: "rename", name: n } : { op: "create", v: state.teams?.tags?2:1, name: n }, (e) => (e ? rej(e) : res()))); } });
}
function teamTargetDialog(t, agent) {
  const host=currentHost,gen=state.gen,o=state.overview;
  const people=[...(o.person?[o.person]:[]),...(o.people||[])].filter(p=>p.person&&['self','pinned'].includes(p.state));
  const person=el('select',{'aria-label':'Person'},el('option',{value:''},'Choose a person'),people.filter(p=>!t.members.includes(p.person)).map(p=>el('option',{value:p.person},p.label)));
  const hosts=[...new Map(people.flatMap(p=>devicesOf(p).map(d=>[d.address,{address:d.address,name:p.label+' · '+(d.name||d.address)}]))).values()];
  const device=el('select',{'aria-label':'Agent device'},el('option',{value:''},'This device'),hosts.filter(h=>h.address!==o.me.address).map(h=>el('option',{value:h.address},h.name)));
  const choice=el('select',{'aria-label':'Agent'}),status=el('p',{class:'hint'});let records=[],request=0;
  const load=async()=>{const n=++request;records=[];fill(choice,el('option',{value:''},'Reading agents…'));try{const v=await api('/api/agents'+(device.value?'?host='+encodeURIComponent(device.value):''),undefined,host);if(n!==request||gen!==state.gen)return;records=(v.agents||[]).filter(a=>a.enabled).map(a=>a.record).filter(a=>!(t.agents||[]).some(x=>x.id===a.id&&x.host===a.host&&x.host_key===a.host_key));fill(choice,el('option',{value:''},'Choose an agent'),records.map(a=>el('option',{value:a.id},a.label)));status.textContent='';}catch(e){if(n===request)status.textContent=e.message;}};
  device.addEventListener('change',()=>void load());
  dialog({title:agent?'Add an agent to @'+t.name:'Add a person to @'+t.name,ok:'Add',body:[el('p',{},'Everyone can use this tag. Adding someone here does not invite them to chats.'),...(agent?[device,choice,status]:[person])],run:async()=>{
    if(gen!==state.gen)throw new Error('Workspace changed. Open the list again.');
    let c={team:t.id,op:'add',target:person.value};
    if(agent){const a=records.find(a=>a.id===choice.value);if(!a)throw new Error('Choose an agent.');c={team:t.id,op:'agent-add',agent:{id:a.id,host:a.host,host_key:a.host_key}};}else if(!person.value)throw new Error('Choose a person.');
    await new Promise((resolve,reject)=>teamAct(c,e=>e?reject(e):resolve()));
  }});if(agent)void load();
}
function teamPersonDialog(t, op, who) {
  const words = { remove: ["Remove " + who.label + " from " + t.name + "?", "Remove", t.version===2 ? "Removes this tag target. Their chat membership and permissions stay the same." : "They can join again themselves; nothing else changes for them."],
    "manager-add": ["Make " + who.label + " a manager of " + t.name + "?", "Make manager", "Managers rename, delete and manage members."],
    "manager-remove": ["Take the manager role from " + who.label + "?", "Take role", "The last manager cannot be removed: the server refuses that, so hand the role over first."] };
  const [title, ok, hint] = words[op];
  dialog({ title, ok, body: [el("p", { class: "hint" }, hint)], run: async () => { await new Promise((res, rej) => teamAct({ team: t.id, op, target: who.id }, (e) => (e ? rej(e) : res()))); } });
}
// Team members are a reviewed selection for independent group invitations.
function teamHub(t) {
  const o = state.overview, me = o.person && o.person.person;
  const v = state.teams || {};
  const members = (t.members || []).map((id) => ({ id, label: personLabelOf(id), manager: (t.managers || []).includes(id), you: id === me }));
  const canManage = t.manager && !t.archived && !t.conflict;
  const canLegacyAdd = t.version!==2 && v.current && v.legacy_add && canManage;
  const note = t.conflict ? "Frozen: a signed record conflicts with the one kept here. Nothing is changed until that is resolved on the server."
    : !v.current ? "Shown as last verified here" + (v.at ? " (" + when(v.at) + ")" : "") + "; the server could not be read now, so it may have changed."
      : "";
  const row = (m) => el("li", { class: "team-member" }, avatar(m.label), el("span", { class: "team-member-name" }, m.label), m.manager && el("span", { class: "kind-tag" }, "Manager"),
    canManage && (t.version===2 || !m.you) && el("span", { class: "team-member-acts" },
      el("button", { type: "button", class: "text-btn", onclick: () => teamPersonDialog(t, m.manager ? "manager-remove" : "manager-add", m) }, m.manager ? "Take manager role" : "Make manager"),
      el("button", { type: "button", class: "text-btn", onclick: () => teamPersonDialog(t, "remove", m) }, "Remove")));
  return [
    note && el("p", { class: "hint" }, note),
    t.version!==2 && t.manager && !v.legacy_add && el("p", { class: "hint" }, "Update the server to add people to this existing list."),
    canLegacyAdd && el("p", { class: "hint" }, "Adding a person keeps this list and its current roles. Older apps keep their last readable copy until they update. Chat membership and permissions stay the same."),
    t.version===2 && el("p",{class:"hint"},"Everyone can use @"+t.name+". Only selected people and agents already in the chat are addressed. Managed by "+(t.managers||[]).map(personLabelOf).join(", ")+"."),
    el("ul", { class: "team-members", "aria-label": "Members" }, members.map(row)),
    (t.agents||[]).map(a=>el("div",{class:"team-member"},el("span",{},(catalogRecords(a.host).find(r=>r.id===a.id&&r.host===a.host&&r.host_key===a.host_key)?.label||"Agent · name unavailable")+" · "+a.host),canManage&&el("button",{type:"button",class:"text-btn",onclick:()=>teamAct({team:t.id,op:"agent-remove",agent:a})},"Remove agent"))),
    !members.length && !(t.agents||[]).length && el("p", { class: "hint empty-list" }, "No people or agents selected."),
    el("div", { class: "detail-actions" },
      t.version!==2 && o.person && !t.archived && !t.conflict && (t.member
        ? el("button", { type: "button", class: "chip", onclick: () => teamAct({ team: t.id, op: "leave" }) }, "Leave")
        : el("button", { type: "button", class: "chip", onclick: () => teamAct({ team: t.id, op: "join" }) }, "Join")),
      (t.version===2 && canManage || canLegacyAdd) && el("button",{type:"button",class:"chip",onclick:()=>teamTargetDialog(t,false)},"Add person…"),
      t.version===2 && canManage && el("button",{type:"button",class:"chip",onclick:()=>teamTargetDialog(t,true)},"Add agent…"),
      canManage && el("button", { type: "button", class: "chip", onclick: () => teamDialog(t) }, "Rename…"),
      (t.manager || state.teamAdmin) && !t.conflict && el("button", { type: "button", class: "chip", onclick: () => dialog({
        title: "Delete this people list?", ok: "Delete list", body: [el("p", {}, "Only the list is deleted. Chats, messages and group membership stay as they are.")],
        run: async () => new Promise((resolve, reject) => teamAct({ team: t.id, op: "delete" }, e => e ? reject(e) : resolve()))
      }) }, "Delete list"),
      !t.archived && !t.conflict && members.length > 0 && el("button", { type: "button", class: "chip", onclick: () => teamSelection([t]) }, "Select for a conversation…")),
    t.version!==2 && t.member && t.manager && (t.managers || []).length === 1 && el("p", { class: "hint" }, "You are the only manager: the server refuses your leaving or losing the role until another manager exists."),
  ];
}
// Capture the current workspace before expanding teams into a new-group draft.
async function teamSelection(teams) {
  const host = currentHost, gen = state.gen, ws = wsNow();
  let snap;
  try { snap = await api("/api/teams/snapshot", { teams: teams.map(t => t.id) }, host); } catch (e) { if (gen === state.gen && wsNow() === ws && currentHost === host) announce(e.message); return; }
  if (gen !== state.gen || wsNow() !== ws || currentHost !== host) return;
  newGroupDialog(snap);
}

// personRow is one person in the sidebar: their DMs open in the main pane
// (the one DM directly, when there is just one).
function personRow(p, dms) {
  const key = personKey(p);
  const current = sameHub(state.hub, { kind: "person", key }) ||
    !!(state.hub && state.hub.kind === "device" && deviceOwner(state.hub.key) && personKey(deviceOwner(state.hub.key)) === key);
  const unread = dms.reduce((n, d) => n + d.unread, 0);
  const held = dms.reduce((n, d) => n + d.held, 0);
  const last = dms[0];
  const head = el("button", { type: "button", class: "conv-item contact", "aria-current": String(current),
    onclick: () => {if(!openPersonMain(p,dms))openHub({kind:"person",key});} },
    avatar(p.label || p.address),
    el("span", { class: "conv-main" },
      el("span", { class: "conv-top" }, el("span", { class: "conv-name person-name" }, p.label),
        last && el("span", { class: "conv-time" }, when(last.last_at))),
      p.email && el("span", { class: "person-email" }, p.email),
      el("span", { class: "conv-bottom" },
        el("span", { class: "conv-last" }, last ? collapsedText(last.last) || "No messages yet" : "No DM yet"),
        p.state === "conflict" && el("span", { class: "conv-flag danger" }, "Frozen"),
        held > 0 && el("span", { class: "conv-flag calm" }, held + " held"),
        unread > 0 && el("span", { class: "conv-flag unread" }, unread + " new")),
      last && guestVisitLabel(last),
      devicesOf(p).length > 1 && el("span", { class: "conv-sub" }, plural(devicesOf(p).length, "device", "devices")),
      (p.agents || []).map((a) => el("span", { class: "conv-sub agent-link" }, agentLinkText(a, p)))));
  return el("li", { class: "contact-item" + (current ? " open" : "") }, head);
}

// dmFlags shows a DM's numbers side by side.
function dmFlags(d) {
  return [d.waiting > 0 && el("span", { class: "conv-flag calm" }, d.waiting + " kept"),
    d.held > 0 && el("span", { class: "conv-flag calm" }, d.held + " held"),
    d.unread > 0 && el("span", { class: "conv-flag unread" }, d.unread + " new")];
}

// dmRow is one DM in a person's list.
function dmRow(d, open) {
  const b = el("button", { type: "button", class: "thread-row", "aria-current": String(state.dm === d.id) },
    el("span", { class: "thread-title" }, d.renamed ? d.title : firstLine(d.title || "No messages yet",120), guestVisitLabel(d)),
    d.count > 1 && el("span", { class: "thread-count", title: plural(d.count, "message", "messages") }, String(d.count)),
    dmFlags(d),
    el("span", { class: "conv-time", title: "Started " + new Date(d.created).toLocaleString() + (d.mine ? " by you" : " by them") }, when(d.last_at)));
  b.addEventListener("click", () => d.last_id ? void openMessage({id:d.last_id,conv:d.id}) : open(d.id, b));
  return el("li", {}, b);
}

// choosePerson opens a person found by search: their DMs, never a guess.
function choosePerson(p) {
  clearSearch();
  openHub({ kind: "person", key: personKey(p) });
}

// ---- a person's or a device's conversations (MEL-494) --------------------------------
//
// The sidebar lists people and device contacts, one row each. A row shows
// their conversations in the main pane (the only one directly, when there
// is just one), and an open conversation links back to them. It only
// groups: each conversation keeps its own id and nothing is merged.

// ownerOf is the person or device contact the open conversation belongs to.
function ownerOf() {
  if (humanGroup()) return null;
  if (state.dm) return state.dmData ? { kind: "person", key: personKey(state.dmData.peer) } : null;
  return state.data ? { kind: "device", key: directChatKey(state.data) } : null;
}

const sameHub = (a, b) => !!(a && b && a.kind === b.kind && a.key === b.key);

// hubOf is what a person's or device's view shows now: the person and
// their DMs, or the device contact with its conversations.
function hubOf(h) {
  const o = state.overview;
  if (!o || !h) return null;
  if (h.kind === "team") {
    const t = ((state.teams && state.teams.teams) || []).find((x) => x.id === h.key);
    return t ? { label: t.name, team: t, count: (t.members || []).length } : null;
  }
  if (h.kind === "person") {
    const dms = (o.dms || []).filter((d) => personKey(d.peer) === h.key);
    const p = (o.people || []).find((x) => personKey(x) === h.key) || (dms[0] && dms[0].peer);
    return p ? { label: p.label, person: p, dms, count: dms.length } : null;
  }
  const c = contactsOf(o.threads || []).find((x) => x.key === h.key);
  return c ? { label: contactName(c), contact: c, count: c.conversations.length + c.singles.length } : null;
}

// openHub shows a person's or device's conversations, leaving the open
// one (its draft stays with it).
const backPath = [];
let returning = false;
function rememberEntry() {
  if (returning) return;
  backPath.push(root.classList.contains("show-conv")
    ? state.dm ? {dm: state.dm} : state.thread ? {thread: state.thread} : {hub: state.hub}
    : {list: true, activity: !$("review").hidden});
}
function commitConversation() {
  // Called after the pane's data and DOM are ready, in the same paint.
  toggleReview(false);
  root.classList.add("show-conv");
}
function exactDeviceHub(h) {
 if(h.kind!=='device'||h.key.startsWith('['))return h;
 const contacts=contactsOf(state.overview?.threads||[]).filter(c=>c.peer===h.key);
 if(contacts.length===1)return {...h,key:contacts[0].key};
 if(!contacts.length){newConversationDialog(h.key);return null;}
 dialog({title:'Choose a conversation',body:contacts.map(c=>el('button',{type:'button',class:'btn',onclick:()=>{$('dialog').close();openHub({kind:'device',key:c.key});}},contactName(c))),ok:'Close',run:async()=>{}});return null;
}
function openHub(h) { h=exactDeviceHub(h);if(!h)return;
  if(h.kind==='person') {
   const p=(state.overview?.people||[]).find(p=>personKey(p)===h.key);
   const dms=(state.overview?.dms||[]).filter(d=>d.peer?.person===p?.person);
   if(p&&openPersonMain(p,dms))return;
  }
  rememberEntry();
  if (state.dm) beginDM(null);
  else if (state.data || state.thread) beginThread(null);
  state.hub = h;
  root.classList.add("show-conv");
  renderHub();
  rerenderContacts();
}

// showPane shows a person's or device's conversations ("hub") or the open
// conversation ("conv") in the main pane.
function showPane(which) {
  const hub = which === "hub";
  $("hub").hidden = !hub;
  $("timeline").hidden = hub;
  if (hub) {
    clearTyping();
    $("composer").hidden = true;
    $("agents").hidden = true; $("agents").classList.remove("group-agents");
    $("notice").hidden = true;
    $("hub-back").hidden = true;
    fill($("peer-chips"));
  }
}

function renderHub() {
  const x = hubOf(state.hub);
  showPane("hub");
  if (!x) {
    fill($("conv-name"), "Choose a conversation");
    $("conv-topic").textContent = "";
    $("conv-presence").textContent = "";
    fill($("hub"), el("p", { class: "hint empty-list" }, "This is not on this computer any more."));
    return;
  }
  $("conv-avatar").replaceWith(Object.assign(avatar(x.label), { id: "conv-avatar" }));
  if (x.team) {
    const t = x.team;
    fill($("conv-name"), t.name);
    $("conv-topic").textContent = "Team · " + plural((t.members || []).length, "member", "members") + (t.archived ? " · archived" : "") + " · grants nothing by itself";
    $("conv-presence").textContent = (state.teams && state.teams.current ? "Verified now" : "Last verified state") + " · id " + t.id.slice(0, 8) + "…";
    state.hubUp = null;
    $("hub-back").hidden = true;
    fill($("hub"), ...teamHub(t));
    return;
  }
  if (x.person) {
    const p = x.person;
    fill($("conv-name"), p.label);
    $("conv-topic").textContent = "Person · " + plural(x.dms.length, "DM", "DMs") + " · each DM is a separate conversation";
    $("conv-presence").textContent = "The name they give · " + devicesText(p) +
      " · " + (personStateText[p.state] || p.state);
    fill($("hub"),
      p.email && el("p", { class: "hint" }, p.email + " · verified by this workspace"),
      deviceDisclosure(p),
      (p.agents || []).map((a) => el("p", { class: "hint agent-link" }, agentLinkText(a, p))),
      x.dms.length ? el("ul", { class: "thread-list hub-list", "aria-label": "DMs with " + p.label }, x.dms.map((d) => dmRow(d, (id) => openDM(id))))
        : el("p", { class: "hint empty-list" }, "No DMs with " + p.label + " yet."),
      p.state === "conflict" ? el("p", { class: "hint" }, "Frozen: no new DM can start with this record.")
        : el("button", { type: "button", class: "chip new-conv", onclick: () => newDMDialog(p) }, "New DM with " + p.label));
    return;
  }
  const c = x.contact;
  const owner = deviceOwner(c.peer);
  fill($("conv-name"), contactName(c));
  // Back to the person whose device it is; yours has no page of its own
  // (you are no DM partner): back goes to the list.
  const up = owner && owner.state !== "self";
  state.hubUp = up ? { kind: "person", key: personKey(owner) } : null;
  $("hub-back").hidden = !up;
  if (up) $("hub-back").textContent = "\u2039 " + owner.label;
  $("conv-topic").textContent = (owner ? (owner.state === "self" ? "Your device" : owner.label + "'s device") : "Device") + (runsAgent(c.peer) ? " · runs an agent" : "") + " · " + [plural(c.conversations.length, "conversation", "conversations"),
    c.singles.length && plural(c.singles.length, "single message", "single messages")].filter(Boolean).join(" · ");
  $("conv-presence").textContent = peerPresence(c.peer) || "";
  fill($("hub"), contactBody(c, (id) => openThread(id)));
}

// Back returns to the view actually entered from, including Activity.
async function backOneLevel() {
  if(state.reviewReturn===state.readVisit&&state.reviewReturn){state.reviewReturn=null;showList();showUnreadChats();return;}
  const previous = backPath.pop();
  returning = true;
  try {
    if (previous?.dm) await openDM(previous.dm);
    else if (previous?.thread) await openThread(previous.thread);
    else if (previous?.hub) openHub(previous.hub);
    else { showList(); toggleReview(!!previous?.activity); }
  } finally { returning = false; }
}

// setHubBack links the open conversation back to its person or device.
function setHubBack() {
  state.hub = state.hubUp = ownerOf();
  const x = hubOf(state.hub);
  // The way back names the person or device: shown only when it holds more than this one chat.
  $("hub-back").hidden = !x || x.count <= 1 || !!(state.dmData && flatTopicScope(state.dmData));
  if (x) $("hub-back").textContent = "‹ " + x.label + (x.count > 1 ? " · " + plural(x.count, x.person ? "DM" : "conversation", x.person ? "DMs" : "conversations") : "");
}

// dmAuthor names who wrote a DM message, as the sending AgentNet says.
function dmAuthor(m, d) {
  if (humanGroup(d) && m.claimed_key && m.synced_from) return "Claimed " + m.from + " · forwarded history";
  if (m.excerpt_pid) return "Claimed " + (m.agent_id ? namedAuthor(m) : m.from || "author") + " · forwarded context";
  if(m.verified_agent && m.agent_author_pid) {const a=(d.agents||[]).find(a=>a.pid===m.agent_author_pid&&a.host.address===m.from);if(a)return agentName(a);}
  if (m.agent_id) return namedAuthor(m);
  if (m.dir === "out") return m.via ? "You, on your " + myDeviceName(m.via) : "You";
  if ((m.origin || "").startsWith("agent:")) { // its verified participant label; exact host stays in Details
    const a = m.pid && (d.agents || []).find(x => x.pid === m.pid && x.host?.address === m.from);
    return a ? agentName(a) : "An agent on " + m.from + ", as their AgentNet says";
  }
  const guest = (d.guests || []).find(g => g.host.address === m.from);
  if (guest) return guest.host.label + " · guest";
  if (dmHumanGuest(d)) return [...guestOriginals(d), ...(d.guests || []).map(g => g.host)].find(p => p && (p.address === m.from || (p.devices || []).some(x => x.address === m.from)))?.label || m.from || "Sender not supplied";
  if (dmVisitor(d)) return m.from || "Sender not supplied";
  if (humanGroup(d)) return (d.members || []).find(p => p.devices?.some(v => v.address === m.from) || p.address === m.from)?.label || m.from || "Sender not supplied";
  return d.peer.label;
}

// personDialog sets up this installation's person, only when asked.
function personDialog() {
  const name = el("input", { id: "person-name", type: "text", autocomplete: "off", maxlength: "64" });
  dialog({
    title: "Set up your person",
    body: [el("p", {}, "A person is you, the human, as others see you in DMs. You set it up once, on this computer; nothing sets it up for you."),
      el("p", {}, "The name is what you call yourself: others see it as your claim, not a checked identity. If you already use AgentNet on another device, use its Add a device link instead of creating a second person."),
      el("label", { for: "person-name", class: "field-label" }, "Your name"), name],
    ok: "Set up",
    focus: name,
    run: async () => {
      const r = await api("/api/person", { label: name.value });
      announce(r.note);
      await loadOverview();
    },
  });
  state.dialogRestore = { type: "person" };
}

// ---- one person, several devices (MEL-433) ---------------------------------------------
//
// A person's devices are listed under the person, never as other people.
// A new device joins with a one-use link made on a device the person
// already has, and becomes theirs only when approved there. A service or
// bot has no person. Plain words first; keys and addresses in Details.

const devicesHere = () => !!(state.overview && state.overview.role); // the provider knows roles and devices

// devicesOf is a person's devices as their record names them (one device
// until they have several).
function devicesOf(p) {
  if (p.devices && p.devices.length) return p.devices;
  return [{ address: p.address, name: p.address.split("/").pop(), fingerprint: p.fingerprint || "" }];
}

// deviceOwner is the checked person (you, or someone pinned here) whose
// record names the device at address, or null. Only a checked record
// groups a device under a person; a name never does.
function deviceOwner(address) {
  const o = state.overview;
  if (!o) return null;
  return [...(o.person ? [o.person] : []), ...(o.people || [])]
    .find((p) => (p.state === "pinned" || p.state === "self") && devicesOf(p).some((d) => d.address === address)) || null;
}

// deviceDisclosure is a person's devices behind one click ("Bob on 2
// devices"), closed until opened: the person stays one node.
function deviceDisclosure(p, open) {
  const n = devicesOf(p).length;
  return el("details", { class: "person-devices" },
    el("summary", {}, (p.state === "self" ? "You" : p.label) + " on " + plural(n, "device", "devices")), identityDetails(p), deviceList(p, open));
}

function identityDetails(p) {
  const status = p.state === "self" ? "Your signed person record."
    : p.state === "pinned" ? "This device has pinned this person's keys and checked the signed device record."
    : p.state === "conflict" ? "Conflicting identity records: this person is frozen here."
    : "First contact: keys come from your workspace directory and are not pinned here yet.";
  return el("div", { class: "identity-details" }, el("p", { class: "hint" }, status + " The display name is self-chosen, not proof of who owns the keys."),
    p.person && el("p", { class: "mono" }, "Person ID: " + p.person),
    el("p", { class: "hint" }, "Compare a device fingerprint with its owner through another channel before relying on their identity."),
    devicesOf(p).map((d) => el("p", { class: "mono" }, d.name + " · " + d.address + " · Key: " + (d.fingerprint || "not available"))));
}

function renamePersonDialog(p) {
  const host = currentHost, workspace = wsNow(), person = p.person;
  const input = el("input", { id: "person-label", type: "text", maxlength: "64", autocomplete: "off", value: p.label });
  dialog({ title: "Change your display name", ok: "Save name", focus: input,
    body: [el("p", {}, "Your person ID, devices, conversations and permissions stay the same. Routing addresses do not change."),
      el("label", { for: "person-label", class: "field-label" }, "Display name"), input,
      el("p", { class: "hint" }, "Names are self-chosen. Other people can use the same name; their identities stay separate.")],
    run: async () => {
      if (workspace !== wsNow() || state.overview?.person?.person !== person) throw new Error("Your workspace or identity changed. Reopen Profile before saving.");
      const label = input.value.trim();
      if (!label) throw new Error("Enter a display name.");
      await api("/api/person/label", { label }, host);
      if (workspace === wsNow()) { await loadOverview(); announce("Display name changed."); }
    },
  });
}

// deviceList shows a person's devices, each with its own device
// conversations one click away, or a first message to it (its agent, as
// that computer's owner allows); this device is marked.
function deviceList(p, open = (addr) => openHub({ kind: "device", key: addr })) {
  const contacts = contactsOf((state.overview && state.overview.threads) || []);
  const me = state.overview && state.overview.me.address;
  return el("ul", { class: "device-list" }, devicesOf(p).map((d) => {
    const c = contacts.find((x) => x.peer === d.address);
    const n = c ? c.conversations.length + c.singles.length : 0;
    return el("li", { class: "device-row" },
      el("span", {}, el("strong", {}, d.name), d.this ? " (this device)" : "", el("span", { class: "hint" }, " · " + d.address)),
      n > 0 ? el("button", { type: "button", class: "text-btn", onclick: () => open(d.address) }, plural(n, "device conversation", "device conversations"))
        : !d.this && d.address !== me && el("button", { type: "button", class: "text-btn", onclick: () => newConversationDialog(d.address) }, "Write to it…"));
  }));
}

// setupChoice asks who uses this computer, until a person or a service is chosen.
function setupChoice() {
  const o = state.overview;
  if (o.link && o.link.state === "pending") return []; // it joins as the person of the device that approves it
  if (o.role === "service") return [el("p", {}, "This computer is a service or bot: it has no person. DMs are between people; its device conversations are below.")];
  const choose = devicesHere() && !o.device; // a browser is always a person's device
  return [
    el("p", {}, choose ? "Who uses this computer?" : "You have no person yet. A person is you, the human, as others see you in DMs."),
    el("button", { type: "button", class: "chip", onclick: () => personDialog() }, choose ? "I do: set up my person…" : "Set up your person…"),
    choose && el("button", { type: "button", class: "chip", onclick: () => serviceDialog() }, "It is a service or bot…"),
    choose && el("p", {}, "Already use AgentNet as yourself on another device? Add this device from there instead (Your devices, Add a device), so you are one person everywhere."),
  ];
}

function serviceDialog() {
  dialog({
    title: "A service or bot",
    body: [el("p", {}, "This computer then has no person: nobody writes DMs as a human from here, and people are not asked to trust it as one."),
      el("p", { class: "hint" }, "It keeps its device conversations and its invitation. Choose this for a server, an automation or a bot, not for your own computer.")],
    ok: "It is a service",
    run: async () => {
      const r = await api("/api/device/service", {});
      if (r.note) announce(r.note);
      await loadOverview();
    },
  });
}

// meLine is "You: Alice · on laptop and phone · Your devices…".
function meLine() {
  const p = state.overview.person;
  const devs = p.devices || [];
  return [
    "You: ", el("strong", {}, p.label), " · ", p.published ? "others can start a DM with you" : "not on your server yet",
    devs.length > 1 && " · on " + devs.map((d) => d.name + (d.this ? " (this one)" : "")).join(", "),
    devicesHere() && [" · ", el("button", { type: "button", class: "text-btn", onclick: () => devicesDialog() }, "Your devices…")],
    // Your other devices' conversations, as each person's are: behind one click.
    devs.length > 1 && deviceDisclosure(p),
  ];
}

// linkNotices are what needs the person about devices: a new device
// asking to join (approved or refused here), or this device's own request.
function linkNotices() {
  const o = state.overview;
  const out = (o.links || []).filter((l) => l.state === "pending").map((l) => el("div", { class: "link-ask", role: "status" },
    el("p", {}, "A new device, ", el("strong", {}, l.name), ", asks to join as you."),
    el("button", { type: "button", class: "chip", onclick: () => linkDialog(l) }, "Check it…")));
  const own = o.link && ownLinkText[o.link.state];
  if (own) out.push(el("div", { class: "link-ask", role: "status" }, el("p", {}, own), o.link.detail && el("p", { class: "hint" }, o.link.detail)));
  return out;
}

const ownLinkText = {
  pending: "Waiting for your other device to approve this one. Open AgentNet there and answer it.",
  refused: "Your other device refused this one: it did not join as you.",
  expired: "That link expired before this device was approved. On your other device, choose Add a device and use the new link.",
  stale: "That link is out of date (your devices changed meanwhile). On your other device, choose Add a device and use the new link.",
  failed: "Joining as you did not work.",
};

// linkDialog asks the person whether a new device is theirs.
function linkDialog(l) {
  const refuse = el("button", { type: "button", class: "chip danger", onclick: async () => {
    try { const r = await api("/api/device/decide", { id: l.id, accept: false }); announce(r.note || "Refused."); $("dialog").close(); await loadOverview(); }
    catch (e) { $("dialog-error").textContent = e.message; }
  } }, "No, refuse it");
  dialog({
    title: "Is “" + l.name + "” your device?",
    body: [el("p", {}, "A new device, ", el("strong", {}, l.name), ", used your link and asks to join as you. Approve it only if you just opened your link on it yourself."),
      el("p", {}, "Once approved it is you: it sends and receives your DMs, and your chats are copied to it."),
      el("details", { class: "tech" }, el("summary", {}, "Details"),
        el("p", {}, "Device: " + l.address), el("p", {}, "Key: " + l.fingerprint),
        el("p", {}, "Asked " + new Date(l.requested_at).toLocaleString() + " · the request ends " + new Date(l.expires).toLocaleTimeString())),
      refuse],
    ok: "Yes, it is mine",
    run: async () => {
      const r = await api("/api/device/decide", { id: l.id, accept: true });
      if (r.note) announce(r.note);
      await loadOverview();
    },
  });
}

// historyLine says how far a new device has your chats.
function historyLine(h) {
  if (h.state === "ended") return "Copying your chats to " + h.name + " stopped: it is no longer one of your devices.";
  const parts=[];
  if(h.deferred)parts.push(h.deferred+" history items waiting for context");
  else if(h.state!=="done")parts.push(h.total?"Preparing history · "+h.done+" of "+h.total+" chats":"Preparing history on this device");
  if(h.blocked)parts.push(h.blocked+" history copies need attention");
  if(h.queued)parts.push(h.queued+" waiting to send");
  if(h.custody)parts.push(h.custody+" on the server, waiting for the device");
  if(h.retained)parts.push(h.retained+" history records stored on the device");
  if(parts.length)return parts.join(" · ");
  if(!h.delivery_known)return "History prepared here · delivery confirmation unavailable";
  return h.delivered?h.delivered+" history copies delivered · nothing waiting to send here":"No message history waiting to send from this device";
}

// devicesDialog lists the person's devices, adds one, removes one.
function devicesDialog() {
  const o = state.overview, p = o.person;
  const rows = (p.devices || []).map((d) => el("li", { class: "device-row" },
    el("span", {}, el("strong", {}, d.name), d.this ? " (this device)" : ""),
    el("details", { class: "tech" }, el("summary", {}, "Details"), el("p", {}, "Device: " + d.address), el("p", {}, "Key: " + d.fingerprint)),
    !d.this && (p.devices || []).length > 1 && el("button", { type: "button", class: "text-btn", onclick: async (e) => {
      e.currentTarget.disabled = true;
      try { const r = await api("/api/device/remove", { address: d.address }); announce(r.note); $("dialog").close(); await loadOverview(); }
      catch (err) { $("dialog-error").textContent = err.message; e.currentTarget.disabled = false; }
    } }, "Remove")));
  dialog({
    title: "Your devices",
    body: [el("p", {}, "You are one person on each of these. A new one joins with a link from here and becomes yours only when you approve it."),
      el("ul", { class: "device-list" }, rows),
      (o.history || []).map((h) => el("p", { class: "hint" }, historyLine(h)))],
    ok: "Add a device…",
    run: async () => { addDeviceDialog(); }, // opens once this one has closed
  });
}

// qrCode draws text as a QR code with the vendored encoder, loaded only
// when one is shown: dark on light with a four-module quiet zone, so a
// phone's camera reads it in either theme. null if it cannot be drawn
// (the link is shown as text anyway).
async function qrCode(text) {
  try {
    const { encodeQR } = await import("./qr.mjs");
    const m = encodeQR(text, "raw", { ecc: "low", border: 4 });
    const n = m.length, ns = "http://www.w3.org/2000/svg";
    let d = "";
    m.forEach((row, y) => row.forEach((on, x) => { if (on) d += "M" + x + " " + y + "h1v1h-1z"; }));
    const svg = document.createElementNS(ns, "svg");
    for (const [k, v] of [["viewBox", "0 0 " + n + " " + n], ["class", "qr"], ["role", "img"], ["aria-label", "QR code of the link"], ["shape-rendering", "crispEdges"]]) svg.setAttribute(k, v);
    const bg = document.createElementNS(ns, "rect"), dark = document.createElementNS(ns, "path");
    for (const [k, v] of [["width", n], ["height", n], ["fill", "#fff"]]) bg.setAttribute(k, v);
    dark.setAttribute("d", d);
    dark.setAttribute("fill", "#000");
    svg.append(bg, dark);
    return svg;
  } catch (e) {
    return null;
  }
}

// addDeviceDialog shows a one-use link for a new device of this person:
// a QR code to scan with its camera, and the link as text to paste.
async function addDeviceDialog() {
  let l;
  try { l = await api("/api/device/link", {}); } catch (e) { $("dialog-error").textContent = e.message; return; }
  const qr = await qrCode(l.url);
  const code = el("textarea", { id: "link-code", rows: "3", readonly: true, spellcheck: "false" });
  code.value = l.url;
  const copy = el("button", { type: "button", class: "chip", onclick: async () => {
    try { await navigator.clipboard.writeText(l.url); announce("Link copied."); } catch (e) { code.select(); $("dialog-error").textContent = "Copy it by hand: it is selected."; }
  } }, "Copy the link");
  dialog({
    title: "Add a device",
    body: [el("p", {}, qr ? "On your new device, scan this code with its camera, or open the link below in its browser (or give it to AgentNet there when it joins). It joins as you once you approve it here."
      : "On your new device, open this link: paste it into its browser, or give it to AgentNet there when it joins. It joins as you once you approve it here."),
      qr, code, copy,
      el("p", { class: "hint" }, "It works once, until " + new Date(l.expires).toLocaleTimeString() + ". Anyone with it can ask to be you, so give it only to your own device; you still approve it here.")],
    ok: "Done",
    run: async () => {},
  });
}

// newDMDialog starts a separate DM with a person; nothing is sent yet.
function newDMDialog(p) {
  dialog({
    title: "New DM with " + p.label,
    body: [el("p", {}, "A new conversation with ", el("strong", {}, p.label), " (the name they give) through " + p.address +
      ". It is separate from your other DMs with them."),
      p.state === "listed" && el("p", {}, "Their person record is checked against their computer's key now and kept here. If they later publish a different one, your DMs with them freeze."),
      el("p", { class: "hint" }, "Nothing is sent until you write.")],
    ok: "Start DM",
    run: async () => {
      const r = await api("/api/dm/new", { address: p.address });
      await loadOverview();
      await openDM(r.id);
    },
  });
}

// ---- a DM ---------------------------------------------------------------------------

function beginDM(id, readEntry = true) {
  clearColdLanding();
  clearNotificationStatus();
  enterReadVisit("dm",id,readEntry);
  // A pending jump to a message survives only the open it started itself:
  // opening the conversation again (by hand) cancels it, so the view never
  // moves to another topic later, under what the person is doing.
  const pending = state.messageOpening;
  if (pending?.conv === id && pending.own) pending.own = false; else state.messageOpening = null;
  const changed = state.dm !== id;
  if (changed) {
    clearTyping();
    keepDraft();
    state.files = [];
    renderPending();
    releaseOpened();
    state.thread = null;
    state.data = null;
    state.dmData = null;
    state.dmNames = {};
    closeMentions();
    state.draftKey = null;
    state.replyReceiver = null;
    state.replyReceiverHost = null;
    state.receiverCatalog = null;
    mediaDraft.restore("");
    grow();
    setKind("message");
    setAnswering(null);
    setDMReply(null);
    setDMAgent(null);
    closeDrivePanel();
  }
  state.dm = id;
  return changed;
}

// ---- the optional Google Drive space of a DM (MEL-490) ----------------------------------------
//
// One panel per open DM, mounted from the program's own module over a
// provider bound to the membership shown when it opened. Everything Google
// is explicit there; the panel says when the workspace has it off and
// points to Settings. Nothing here changes what AgentNet encrypts.
function driveProviderFor(host) {
  if (!host.drive) return Promise.reject(new Error('Project space unavailable on this host'));
  return Promise.resolve(host.drive);
}
function closeDrivePanel() {
  state.driveOpen = false;
  const panel = $("drive-panel");
  if (panel) { panel.hidden = true; fill(panel); delete panel.dataset.conv; } // reopening mounts it again
}
function renderDrive(t) {
  const chips = $("peer-chips");
  if (!chips || !t || !t.peer.person) return;
  const on = !!state.driveOpen;
  chips.append(el("button", { type: "button", class: "peer-chip" + (on ? " on" : ""), title: "This DM's shared Google Drive folder, if the workspace has Drive on; files there are outside AgentNet's encryption",
    onclick: () => toggleDrivePanel(t) }, "Project space"));
  if (on) renderDrivePanel(t);
}
async function toggleDrivePanel(t) {
  state.driveOpen = !state.driveOpen;
  if (!state.driveOpen) { closeDrivePanel(); await loadDM(false); return; }
  await renderDrivePanel(t);
  await loadDM(false);
}
async function renderDrivePanel(t) {
  const panel = $("drive-panel");
  if (!panel || !state.driveOpen) return;
  if (panel.dataset.conv === t.id) return; // mounted already for this DM
  fill(panel, el("p", { class: "hint" }, "Opening the project space…"));
  panel.hidden = false;
  panel.dataset.conv = t.id;
  const host = currentHost, gen = state.gen;
  try {
    const [m, provider] = await Promise.all([moduleOf("drivespace"), driveProviderFor(host)]);
    if (gen !== state.gen || state.dm !== t.id) return;
    fill(panel);
    m.mountDriveSpace(panel, { conv: t.id, provider, agents: (t.agents || []).filter((a) => a.state === "active" && a.host_here),
      openSettings: () => { showSettings(); settingsTab("storage"); } });
  } catch (e) {
    fill(panel, el("p", { class: "hint" }, "The project space is not available on this AgentNet" + (e && e.message ? ": " + e.message : ".")));
  }
}
// saveToDrive copies one received or sent attachment of this DM into its
// Google Drive space, after the person confirms it leaves AgentNet's
// encryption. The backend checks the file against what its sender signed.
function saveToDrive(m, idx, name) {
  const conv = state.dm, host = currentHost;
  dialog({ title: "Copy " + name + " to the project space?", ok: "Copy outside encryption",
    body: [el("p", {}, "The file is decrypted here and uploaded to this DM's Google Drive folder. There it is outside AgentNet's end-to-end encryption: Google and everyone the folder is shared with can read it."),
      el("p", { class: "hint" }, "The copy in AgentNet stays as it is. This needs the workspace's Drive on and your Google account connected in the project space.")],
    run: async () => {
      const [mod, provider] = await Promise.all([moduleOf("drivespace"), driveProviderFor(host)]);
      const r = await mod.saveAttachmentToDrive(provider, conv, m, idx, true);
      announce("Copied to the project space" + (r && r.file && r.file.name ? ": " + r.file.name : "") + ". " + (r && r.notice ? r.notice : ""));
    } });
}

async function openDM(id, localView, readEntry = true, freshEntryView = false) {
  rememberEntry();
  const changed = beginDM(id,readEntry), gen = state.gen;
  if(changed&&!localView){
    fill($("timeline"),el("li",{class:"hint",role:"status","data-entry-opening":""},"Opening conversation…"));
    showPane("conv");commitConversation();$("composer").hidden=true;
  }
  await loadDM(true,localView,freshEntryView);
  if (gen !== state.gen) return;
  if (!localView) {
    try { await loadOverview(); }
    catch (error) {
      // The DM already opened. A navigation may cancel its follow-up read.
      if (error?.name === "AbortError") return;
      throw error;
    }
  }
  if (changed&&!localView) api("/api/refresh", { id }).catch(() => {}); // once per open: receipts the server still holds
}

// Temporary verification pauses are renderer state, never successful membership DTOs.
const groupContextWait="Updating verified group details. Sending is paused until verification finishes.";
const dmLoadViews=new WeakMap();
let dmLoadRequest;
function groupContextWaiting(){return state.dmPending?.host===currentHost&&state.dmPending.id===state.dm;}
function showPendingGroup(opening){
  state.dmData=null;
  fill($("conv-name"),"Updating group details…");
  for(const id of ["conv-topic","conv-presence","conv-avatar","peer-chips","agents"])fill($(id));
  const notice=$("notice");notice.hidden=false;notice.setAttribute("role","status");
  fill(notice,el("p",{},groupContextWait));
  fill($("timeline"),el("p",{class:"hint"},"Waiting for verified group details."));
  const draft=state.draftKey===null&&state.drafts["dm:"+state.dm];
  if(draft){mediaDraft.restore(draft.text||"");state.files=draft.files||[];renderPending();grow();}
  showPane("conv");if(opening)commitConversation();setHubBack();syncComposer();
}

async function loadDM(scrollToEnd, localView, freshEntryView = false) {
  const id = state.dm, gen = state.gen, focusOpening = state.messageOpening, host = currentHost, workspace = wsNow();
  if (!id) return;
  const previous = dmLoadRequest, request = Symbol();
  dmLoadRequest = request;
  const visit=state.readVisit;if(visit){visit.loading++;if(scrollToEnd)visit.opening=true;}
  const current=()=>alive&&host===currentHost&&workspace===wsNow()&&gen===state.gen&&state.dm===id&&state.readVisit===visit&&request===dmLoadRequest&&(!focusOpening||state.messageOpening===focusOpening);
  let t=localView;
  try {
    if(!t)t = await api("/api/dm?id=" + encodeURIComponent(id),undefined,host);
  } catch (e) {
    if (!current()) {if(visit)visit.loading--;return;}
    // During beforeunload the host refuses new reads. A refused refresh
    // has no newer view to supersede this visit's still pending opening.
    if (e?.name === "AbortError" && !scrollToEnd && visit?.opening && visit.loading > 1) {
      dmLoadRequest = previous;
      visit.loading--;
      return;
    }
    if (e?.code !== "group_context_pending") {if(visit)visit.loading--;announce(e.message);return;}
    state.dmPending={id,host};
    if(visit)visit.fresh=null; // A verification wait never grants another read entry.
    const saved=state.dmData;
    if (!saved || saved.id!==id || dmLoadViews.get(saved)?.host!==host) {
      if(visit)visit.loading--;
      showPendingGroup(visit ? visit.opening : scrollToEnd);
      return;
    }
    t={...saved,frozen:saved.frozen||groupContextWait};
    dmLoadViews.set(t,{host,pending:true});
  }
  // Fetch starts on input; paint the selected pending pane before a long render.
  if(scrollToEnd&&!localView)await new Promise(resolve=>root.ownerDocument.defaultView.requestAnimationFrame(()=>setTimeout(resolve,0)));
  if (!current()) {if(visit)visit.loading--;return;} // another request, read visit, conversation or workspace won
  const pending=!!dmLoadViews.get(t)?.pending;
  if(pending&&dmLoadViews.get(t).host!==host){if(visit)visit.loading--;return;}
  state.dmPending=pending?{id,host}:null;
  if(pending&&visit)visit.fresh=null;
  dmLoadViews.set(t,{host,pending});
  // A participation record is shown as the sentence it stands for, in every view.
  t.messages = t.messages.map((m) => (m.excerpt_pid ? Object.assign({}, m, { actions: [], can: [] })
    : m.event ? Object.assign({}, m, { body: m.event }) : m));
  t.agents = t.agents || [];
  t.guests = t.guests || [];
  state.dmData = t;
  const arrivedFocus = !pending && resumeMessageFocus(t);
  fill($("conv-name"), humanGroup(t) ? t.title : t.peer.label);
  $("conv-topic").textContent = humanGroup(t) ? dmVisitor(t) ? "Invited agent context · visitor to this group" : dmHumanGuest(t) ? guestVisit(t) === "active" ? "Human guest in this group · no membership rights" : guestVisitText(t) : "Group conversation · " + groupMemberCount(t) : dmVisitor(t) ? "Invited agent context · you are not a member of this DM"
    : dmHumanGuest(t) ? guestVisit(t) === "active" ? "Temporary human participation · same private conversation" : guestVisitText(t) : "DM with a person · started " + when(t.created) + (t.mine ? " by you" : " by them");
  $("conv-avatar").replaceWith(Object.assign(avatar(humanGroup(t) ? t.title : t.peer.label || t.peer.address), { id: "conv-avatar" }));
  const online = presenceOf(t.peer.address); // the server's pushed view, only while current
  $("conv-presence").textContent = humanGroup(t) ? (pending ? "Updating verified group details…" : t.frozen ? "Last verified audience · access unavailable" : dmVisitor(t) ? "Selected assistant context only" : groupMemberCount(t))
    : (dmVisitor(t) ? "Selected assistant context only" : dmHumanGuest(t) ? guestVisitText(t) : online ? "Computer " + online : "Conversation with " + t.peer.label);

  fill($("peer-chips"), ...dmNotifyChips(t));
  const n = $("notice");
  if(pending)n.setAttribute("role","status");else n.removeAttribute("role");
  n.hidden = !t.frozen && !dmVisitor(t) && !dmHumanGuest(t) && !t.audience_pending;
  fill(n, pending ? el("p", {}, groupContextWait) : t.frozen ? el("p", {}, t.frozen) : dmVisitor(t) ? el("p", {}, "Only selected context and requests addressed to this agent are supplied. You cannot send ordinary room messages or change membership.") : [
    dmHumanGuest(t) && el("p", {}, guestAuthor(t) ? "You joined this conversation." : t.guests.some(g => g.host_here && g.state === "invited") ? "You’re invited. Join from your participant details." : t.guests.some(g => g.host_here && !["dismissed", "declined"].includes(g.state)) ? "Sending is unavailable here." : "You’re no longer in this conversation. Messages already received remain."),
    t.audience_pending && el("p", {}, "Audience updated here. Other devices may still be updating.")]);
  n.classList.toggle("guest-notice", dmHumanGuest(t));
  n.classList.toggle("audience-notice", !t.frozen && !!t.audience_pending);
  showPane("conv");
  $("composer").hidden = dmVisitor(t) && !selectedAgentPIDs().some(pid => agentOf(pid)?.can_ask);
  setHubBack();
  renderAgents(t);
  loadDMNames(t);
  renderDrive(t);
  if(topicSelections[t.id]&&!(t.topics||[]).some(x=>x.id===topicSelections[t.id])&&!pendingTopic(sends.merge("dm:"+t.id,t.messages),topicSelections[t.id]))topicSelections[t.id]="";
  topicUI.update({conv:t.id},t.topics,topicSelections[t.id],flatTopicScope(t),topicMetadata(t));
  commitReadView(visit,t,"dm",!pending&&(!localView||freshEntryView));
  renderDMBody(scrollToEnd);
  const key = "dm:" + id;
  if (state.draftKey === null) restoreDraft(key, t); // just switched here (beginDM)
  else if (state.dmReply && !t.messages.some((m) => m.id === state.dmReply.id || m.lid === state.dmReply.lid)) setDMReply(null);
  if (state.dmAgent && agentOf(state.dmAgent)) setDMAgent(agentOf(state.dmAgent)); // its state now; a dismissed one stays the target
  state.draftKey = key;
  syncComposer();
  // A pushed winning load completes this visit's still-current entry.
  if (visit ? visit.opening : scrollToEnd) { commitConversation();if(visit&&!pending)visit.opening=false; }
  if (arrivedFocus) flash(arrivedFocus);
  if(visit)visit.loading--;
  syncVisibleRead();
  markDMRead();
  await refreshTyping();
}

// Only the topic displayed by this skin is read; other fetched topics stay unread.
function markDMRead() {
  const t=state.dmData,id=state.dm;
  if (!alive || !t || t.id !== id || state.messageOpening?.conv === id || !$("timeline").getClientRects().length) return;
  syncVisibleRead();syncScheduleControls();
}

// Classic renders the open DM as a chat.
function renderDMBody(scrollToEnd) {
  const base = state.dmData;
  if (!base) return;
  const t = { ...base, messages: sends.merge("dm:" + base.id, base.messages) };
  const tl = $("timeline");
  const olderAnchor = olderHistory.anchor(tl, base);
  const atEnd = tl.scrollHeight - tl.scrollTop - tl.clientHeight < 60;
  if(topicSelections[t.id]&&!(t.topics||[]).some(x=>x.id===topicSelections[t.id])&&!pendingTopic(t.messages,topicSelections[t.id]))topicSelections[t.id]="";
  const shown=t.messages.filter(m=>(m.topic||'')===(topicSelections[t.id]||''));
  topicUI.update({conv:t.id},t.topics,topicSelections[t.id],flatTopicScope(t),topicMetadata(t));
  prepareMediaRender(base,"dm");
  fillTimeline(tl, "dm:"+t.id+":"+(topicSelections[t.id]||""), t, olderHistory.row(base, state.overview?.directory), shown.length ? withDays(groupedSends(shown), ({m, compact}, prev) => dmMsg(m, t, prev, compact), r => r.m)
    : el("li", { class: "hint empty-list" }, "No messages yet. What you write here goes to " + (humanGroup(t) ? "the current members of " + t.title : t.peer.label) + " only."));
  if (!olderHistory.restore(tl, olderAnchor, base) && (scrollToEnd || atEnd)) tl.scrollTop = tl.scrollHeight;
  syncVisibleRead();
  reportSeen();
}

// A named agent's report refers to its host's request copy. Other audience
// copies carry that same logical ID; resolve only in this conversation and
// exact participation/host/agent, never by a similar body or another grant.
function dmReplyParent(m, t, ref = m.quote) {
  if (!ref) return null;
  if (humanGroup(t)) { const found = t.messages.filter(x => x.id === ref || x.lid === ref); return found.length === 1 ? found[0] : null; }
  if (ref === m.quote || !(m.pid && m.agent_id && (m.kind === "answer" || m.kind === "result"))) {
    const exact = t.messages.find(x => x.id === ref); // a device's own copy id, as before
    if (exact) return exact;
    const logical = t.messages.filter(x => x.lid === ref); // a human-audience reply names the parent's LID
    return logical.length === 1 ? logical[0] : null;
  }
  const candidates = t.messages.filter(x => (x.id === ref || x.lid === ref) &&
    x.pid === m.pid && !x.event && !x.excerpt_pid && (x.kind === "question" || x.kind === "task") &&
    x.target && x.target.address === m.from && x.target.agent_id === m.agent_id);
  return candidates.length === 1 ? candidates[0] : null;
}


function sentWhen(m) {
  return msgStamp(m.sent_at || m.at);
}
function pickedQuote(m,t) {
 const fragment = parseQuote(shownText(m));
 if (!t || !fragment || !m.quote) return null;
 const parent = dmReplyParent(m,t);
 return parent && !parent.deleted && (fragment.to === parent.id || fragment.to === parent.lid) &&
   quoteMatches(fragment,quoteLeaves(shownText(parent),parseCollective)) ? fragment : null;
}
function messageReference(m,t) {
 const output=["answer","result"].includes(m.kind)||m.status==="progress"||m.verified_agent&&m.kind==="message",ref=m.quote||output&&m.reply_to;
 if(!ref)return null;const parent=dmReplyParent(m,t,ref),previous=(t.messages||[]).slice(0,(t.messages||[]).indexOf(m)).filter(x=>!x.event).at(-1);
 if(output&&!m.quote&&parent===previous)return null;
 const fragment=pickedQuote(m,t);
 const line=parent?parent.deleted?"Message deleted":firstLine(replyText(shownText(parent)),90):"a message not shown here";
 return el("button",{type:"button",class:"replyref",onclick:()=>parent&&flash(parent.id)},fragment ? formattedNodes(fragment.text) : (m.quote?"Reply to: ":m.kind==="message"?"↳ update on ":"↳ answer to ")+line);
}
function guestUpdateTargets(g,t) {
  const all = [g.host, t.peer, ...(t.members || []), state.overview.person].filter(Boolean);
  const people = [...new Map(all.map(p => [p.person || p.address, p])).values()];
  return people.filter(p => p.person !== state.overview.person?.person && p.state !== "self" && (g.needs_update || []).includes(p.label) && people.filter(x => x.label === p.label).length === 1);
}
function guestUpdateDraft(member) {
  return (member ? "Could you update AgentNet? Our chat needs it for a guest to join." : "Could you update AgentNet? I'd like to bring you into a chat.") + " Get AgentNet: https://github.com/misunders2d/agentnet/releases";
}
async function askGuestUpdate(p) {
  const member = state.dmData?.peer?.person === p.person || state.dmData?.peer?.address === p.address;
  const existing = (state.overview.dms || []).find(d => d.peer?.person === p.person || d.peer?.address === p.address);
  const id = existing?.id || (await api("/api/dm/new", {address: p.address})).id;
  $("dialog").close();
  await loadOverview(); await openDM(id);
  mediaDraft.restore(guestUpdateDraft(member));
  grow(); keepDraft(); $("body").focus();
}

// dmMsg is one DM message. Who wrote it is what the sending AgentNet says,
// shown as that: a person's name is their claim, an agent is marked.
function dmMsg(m, t, prev, compact = false) {
  if (m._local) return el("li", {id:"m-"+m.id,class:"msg out"}, el("div", {class:"col"}, el("div", {class:"bubble"}, m.pid && el("p", {"data-agent-recipient":"",title:m.pid}, "To @"+(agentOf(m.pid)?agentName(agentOf(m.pid)):"agent")), !compact && pendingBody(m), (m.attachments || m.files || []).length > 0 && el("p",{class:"hint"},(m.attachments || m.files || []).map(f=>f.name).join(", "))), el("div", {class:"foot",role:"status"}, m.state_text, m._failed && el("button", {type:"button",class:"text-btn",onclick:m._retry}, "Retry"))));
  if (m.event) {
    return el("li", { id: "m-" + m.id, class: "event-line" }, el("span", {}, m.event), el("time", { datetime: m.sent_at || m.at, title: fullStamp(m.sent_at || m.at) }, sentWhen(m)));
  }
  const mine = m.dir === "out";
  const agent = !!m.agent_id || (m.origin || "").startsWith("agent:");
  const author = dmAuthor(m, t);
  const to = m.target && m.target.agent_id ? namedAgentLabel(m.target.agent_id, m.target.address, undefined, whoseAgent(m.pid && agentOf(m.pid))) : m.to && (agentOf(m.pid) ? agentName(agentOf(m.pid)) : "an agent");
  const sharedWith = t.agents.filter((a) => (a.state === "invited" || a.state === "active") && a.shared.includes(m.id));
  const cont = prev && !prev.event && prev.dir === m.dir && prev.from === m.from && prev.origin === m.origin && prev.agent_id === m.agent_id && !kindTag[m.kind] && !kindTag[prev.kind] &&
    !to && !prev.to && new Date(m.at) - new Date(prev.at) < 10 * 60e3;
  const dismissed = dismissedApproval(m);
  const held = !dismissed && m.state === "conv_held";
  const acts = dismissed ? [] : m.actions || []; // Ignore obsolete approval actions on a terminal job.
  const agentDetail = m.job_detail || (state.overview.needs_you || []).find(c => c.conv === t.id && c.id === m.id && c.reason === "agent_needs_human")?.why || "";
  const meta = !cont && el("div", { class: "meta" }, el("span", { class: "who", ...(m.agent_id ? { title: namedProvenance(m) } : {}) }, author),
    agent && el("span", { class: "tag" }, "Agent"),
    to && el("span", { class: "tag", "data-agent-recipient":"", title:m.pid }, "To " + to.charAt(0).toLowerCase() + to.slice(1)),
    kindTag[m.kind] && el("span", { class: "tag" }, kindTag[m.kind]),
    m.unread && el("span", { class: "tag unread" }, "New"),
    el("time", { datetime: m.sent_at || m.at, title: fullStamp(m.sent_at || m.at) }, sentWhen(m)));
  const bubble = el("div", { class: "bubble", tabindex: "-1" });
  if (canDo(m, "edit")) bubble.editSource = editSourceOf(m);
  return el("li", { id: "m-" + m.id, class: "msg " + m.dir + (cont ? " cont" : "") + (held || acts.length ? " needs" : "") },
    !mine && (cont ? el("span", { class: "avatar sm", "aria-hidden": "true" }) : avatar(humanGroup(t) || (dmHumanGuest(t) && !m.excerpt_pid) || (t.guests || []).some(g => g.host.address === m.from) ? author : t.peer.label || m.from, "sm")),
    el("div", { class: "col" }, meta,
      fill(bubble,
        !compact && messageReference(m,t),
        !compact && (m.deleted || shownText(m) || m.edited) && bodyOf(m),
        !m.deleted && fileChips(humanGroup(t) && (m.synced_from || m.via) ? {...m,dir:"in"} : m, m.attachments)),
      reactionsRow(m, t.id),
      held && el("div", { class: "decide" }, el("p", { class: "decide-why" }, m.state_text)),
      agentDetail && (acts.includes("resolve") || m.exec?.state === "needs_human") && agentNeedsYouTurn(m,t,agentDetail),
      acts.length > 0 && el("div", { class: "decide" }, el("p", { class: "decide-why" }, m.state_text),
        proposalCard(m.proposal),
        m.job_detail && !acts.includes("resolve") && m.exec?.state !== "needs_human" && (acts.includes("cancel") && nativeActivity(m.job_detail) || el("p", {class:"hint"}, m.job_detail)),
        el("div", { class: "acts" }, acts.map((a, i) => actionButton(a, m, t, i === 0)))),
      !dismissed && m.exec?.state === "not_run" && m.job_detail && m.job_detail !== dismissalReason && el("p", {class:"hint"}, m.job_detail),
      sharedWith.length > 0 && el("p", { class: "shared-note" }, "Shared with " + sharedWith.map((a) => agentName(a).replace(/^Your/, "your")).join(" and ")),
      el("div", { class: "foot" }, execLine(m, t, dismissed), !dismissed && !held && !acts.length && m.exec?.state !== "not_run" && (m.delivery||m.state_text) && el("span", {}, m.dir==="out"&&m.delivery?(deliveryText(m)):namedState(m.state_text,t.peer)),
        !t.frozen && !dmVisitor(t) && !m.excerpt_pid && !m.deleted && el("button", { type: "button", class: "text-btn routine", onclick: () => { replyTo(m); $("body").focus(); } }, "Reply"),
        reminderLine(m),
        storageSendActions(m, t.id),
        dmDetails(m),
        messageMenu(m, t.id, bubble))));
}

function dmDetails(m) {
  const by = m.dir === "out" ? "This installation" : m.from;
  const origin = m.excerpt_pid ? "Forwarded context: " + (m.from || "the original author") + " is claimed by the forwarding host; authorship is not verified here. This snapshot never runs."
    : m.origin === "ui" ? by + " says a person wrote it. That is its claim, not proof."
    : (m.origin || "").startsWith("agent:") ? by + " says an agent (" + m.origin.slice(6) + ") wrote it. That is its claim."
      : by + " did not say who wrote it.";
  return el("details", { class: "tech" }, el("summary", {}, "Details"),
    el("dl", {},
      el("dt", {}, "Written by"), el("dd", {}, origin),
      m.excerpt_pid && [el("dt", {}, "Context grant"), el("dd", { class: "mono" }, m.excerpt_pid)],
      m.claimed_key && [el("dt", {}, "Claimed author key"), el("dd", { class: "mono" }, m.claimed_key)],
      m.excerpt_pid && m.synced_from && [el("dt", {}, "Forwarded by"), el("dd", {}, m.synced_from)],
      namedDetails(m),
      el("dt", {}, "Sent"), el("dd", {}, new Date(m.sent_at || m.at).toLocaleString()),
      el("dt", {}, "Device"), el("dd", {}, m.from),
      el("dt", {}, "Message id"), el("dd", { class: "mono" }, m.id),
      el("dt", {}, "Kind"), el("dd", {}, m.kind),
      m.delivery && !storageFailureText(m) && [el("dt", {}, "Delivery"),el("dd",{},deliveryText(m))],
      m.delivery === "waiting" && m.detail && !storageFailure({detail:m.detail}) && [el("dt", {}, "Waiting for"), el("dd", { class: "mono" }, m.detail.replace(/^peer_update:\s*/, ""))],
      m.delivery !== "waiting" && m.detail && !storageFailure({detail:m.detail}) && [el("dt", {}, "Send detail"), el("dd", { class: "mono" }, m.detail)],
      m.delivery_uncertain && [el("dt", {}, "Delivery"), el("dd", {}, "Unconfirmed; local retries stopped. Cancellation cannot be confirmed.")],
      m.sent_at && Date.parse(m.at)-Date.parse(m.sent_at)>=60000 && [el("dt",{},"Arrived here"),el("dd",{},new Date(m.at).toLocaleString())],
      m.state && [el("dt", {}, "Stored state"), el("dd", { class: "mono" }, m.state)],
      m.via && [el("dt", {}, "Sent from"), el("dd", {}, "your " + myDeviceName(m.via) + " (" + m.via + ")")],
      !m.excerpt_pid && m.synced_from && [el("dt", {}, "Copied here"), el("dd", {}, "from your " + myDeviceName(m.synced_from) + " when this device was added. Who wrote it is that device's word, not checked here; nothing runs it.")],
      (m.copies || []).length > 1 && [el("dt", {}, "Copies"), el("dd", {}, el("ul", { class: "copy-list" }, m.copies.map((c) =>
        el("li", {}, (c.own?"your ":(c.person||"Someone")+"’s ") + (c.to.split("/")[1]||"device") + ": " + (c.delivery_uncertain ? "delivery unconfirmed" : c.send_stopped && ["failed","not_delivered"].includes(c.state) ? "not sent; local sending stopped" : copyWord[c.state] || c.state)))))],
      m.replica && [el("dt", {}, "Copy"), el("dd", {}, "A copy kept for history: nothing runs it")],
      controlDetails(m)));
}

// myDeviceName is the name of one of your devices, by its address.
function myDeviceName(address) {
  const p = state.overview && state.overview.person;
  const d = p && (p.devices || []).find((x) => x.address === address);
  return d ? d.name : address;
}

// Classify only explicit producer codes; prose and chat roles grant no action.
const storageRetries = new Set();
function storageFailure(m) {
  const details = [m.detail, ...(m.copies || []).filter(c => c.state === "failed").map(c => c.detail)];
  const causes = {
    relay_quota: "The workspace attachment quota is full.",
    file_too_large: "This file exceeds the server's file-size limit.",
    relay_disk_full: "The server is out of disk space.",
    local_disk_full: "This device is out of storage.",
    network_unavailable: "The server cannot be reached."
  };
  for (const detail of details) {
    const match = /^send_error:([a-z_]+):\s*[\s\S]*$/.exec(detail || "");
    if (match && Object.hasOwn(causes, match[1])) return {code:match[1], reason:causes[match[1]]};
  }
  return null;
}
function storageAdmin() {
  return state.overview?.role === "admin" || state.storageAccess?.host === currentHost && state.storageAccess.canChangeQuota;
}
function storageFailureText(m) {
  const failure = storageFailure(m);
  if (!failure || m.dir !== "out" || m.delivery_uncertain || m.send_stopped || !["failed","queued","waiting"].includes(m.delivery || m.state)) return "";
  const code = failure.code, admin = storageAdmin();
  const action = code === "relay_quota" ? admin ? "Open Storage to review the quota, then retry this message." : "Ask a workspace admin to review the attachment quota, then retry this message."
    : code === "file_too_large" ? "Choose a smaller file for a new message. Your original is kept."
      : code === "relay_disk_full" ? admin ? "Free disk space on the server, then retry this message." : "Ask a workspace admin to free disk space on the server, then retry this message."
        : code === "local_disk_full" ? "Free space on this device, then retry this message."
          : "Your message and files are kept here. Retry when the connection returns.";
  return failure.reason + " " + action;
}
function storageRetryAllowed(m) {
  return m.dir === "out" && !m._local && !m.replica && !m.history && !m.synced_from && !m.via && !m.excerpt_pid && !m.deleted && !m.send_stopped && !m.delivery_cancelled && !m.delivery_uncertain
    && (m.delivery || m.state) === "failed" && ["relay_quota", "relay_disk_full"].includes(storageFailure(m)?.code);
}
function storageSendActions(m, conv) {
  const failure = storageFailure(m);
  if (!storageFailureText(m) || m.deleted || m._local || m.replica || m.history || m.synced_from || m.via || m.excerpt_pid) return null;
  const host = currentHost, ws = wsNow(), gen = state.gen, viewID = conv || state.thread, id = m.lid || m.id;
  const current = () => alive && host === currentHost && ws === wsNow() && gen === state.gen && (conv ? state.dm === conv : !state.dm && state.thread === viewID);
  const key = JSON.stringify([ws,conv,id]);
  const retry = storageRetryAllowed(m) && el("button", {type:"button",class:"text-btn","data-storage-retry":key,disabled:storageRetries.has(key),onclick:async () => {
    const view = conv ? state.dmData : state.data;
    const latest = view?.messages?.find(row => (row.lid || row.id) === id);
    if (!current() || storageRetries.has(key) || !latest || !storageRetryAllowed(latest)) return;
    storageRetries.add(key);
    for (const button of root.querySelectorAll("[data-storage-retry]")) if (button.dataset.storageRetry === key) button.disabled = true;
    try {
      const result = await api("/api/storage/retry_send", {conv,id}, host);
      if (!current()) return;
      announce(result.retried > 0 ? "Queued for sending. Delivery is not yet confirmed." : "No eligible stored copy can be retried. Nothing was queued.");
      if (conv) await loadDM(false); else await loadThread(false);
    } catch {
      if (current()) announce("This stored message could not be retried now. Open Storage or try again.");
    } finally {
      storageRetries.delete(key); retry.disabled = false;
      if (current()) for (const button of root.querySelectorAll("[data-storage-retry]")) if (button.dataset.storageRetry === key) button.disabled = false;
    }
  }}, "Retry message");
  const storage = (failure.code === "local_disk_full" || failure.code === "relay_quota" && storageAdmin()) && el("button", {type:"button",class:"text-btn",onclick:() => {
    if (current()) { showSettings(); settingsTab("storage"); }
  }}, "Open Storage");
  return retry || storage ? [retry, storage] : null;
}
function deviceSendText(m) {
  return storageFailureText(m) || (m.delivery_uncertain ? "Delivery unconfirmed; local retries stopped" : m.send_stopped && ["failed","not_delivered"].includes(m.state) ? "Not sent; local sending stopped" : m.dir === "out" && m.state === "delivered" ? "Delivered" : m.state_text);
}

function deliveryText(m) {
  if (m.delivery_uncertain) return "Delivery unconfirmed; local retries stopped";
  if (m.send_stopped && ["failed","not_delivered"].includes(m.state)) return "Not sent; local sending stopped";
  if (storageFailureText(m)) return storageFailureText(m);
  return ["waiting","quarantined","expired","failed"].includes(m.delivery) && m.state_text ? m.state_text : copyWord[m.delivery] || m.delivery;
}
const copyWord = { delivered: "delivered", custody: "on your server", queued: "Sending…", waiting: "kept here, not sent yet", failed: "not sent", quarantined: "they could not verify it", expired: "not delivered: that session ended first" };

// agentLinkText says which agent a person's device runs, and where it is
// in DMs here. The link is the invitation's host: that person and device.
function agentLinkText(a, p) {
  const active = a.dms.filter((d) => d.state === "active").length;
  return (a.agent_id ? namedAgentOn(a.agent_id, a.address, isMe(p) ? "Your" : p && p.label ? p.label + "'s" : "") : "Earlier default on " + deviceWords(a.address)) + " · " + plural(a.dms.length, "DM", "DMs") +
    (active ? " (" + active + " active)" : "");
}

// ---- agents in a DM ------------------------------------------------------------------

const agentOf = (pid) => state.dmData && (state.dmData.agents || []).find((a) => a.pid === pid);
// askGone: the composer asks an agent that cannot be asked now (dismissed,
// or not active). Its draft keeps that target: nothing meant for the agent
// goes to the person unless they remove the target themselves.
const askGone = () => selectedAgentPIDs().length > 0 && !selectedAgentPIDs().some(pid => agentOf(pid)?.can_ask);
// agentName names an agent by the person whose installation runs it.
// Labels come only from records already read for this exact host and ID.
const catalogRecords = host => state.dmNames?.[host] || (state.targetCatalog && state.targetCatalog.host === host ? state.targetCatalog.agents || [] : []);
// A named agent's own name is only its verified catalog record's, read here
// for that exact host and ID; without it, the text says whose assistant it
// is and that its name is unavailable. IDs stay in titles and details, never
// in the text people read; two agents with one name stay two (by their keys).
const catalogName = (id, host, records = catalogRecords(host)) => {const record=records.find(a=>a.host===host&&a.id===id);return record?concreteAgentLabel(record,records):"";};
function contactName(c) {return c.binding?.agent ? c.binding.id ? namedAgentOn(c.binding.id,c.binding.host) : "Earlier default on "+deviceWords(c.binding.host) : whoText(c.peer);}
async function loadContactNames(o) {
 state.dmNames ||= {};const gen=state.gen,host=currentHost;
 for(const address of new Set((o.threads||[]).filter(t=>directBinding(t).agent).map(t=>directBinding(t).host))){
  if(state.dmNames[address])continue;state.dmNames[address]=[];
  readAgentCatalog(address,host).then(records=>{if(!alive||gen!==state.gen||host!==currentHost)return;state.dmNames[address]=records;renderThreads(state.overview.threads);if(state.data)renderBody(false);}).catch(()=>{});
 }
}
const unnamedAgent = (whose, host) => (whose ? whose + " assistant" : "Assistant on " + host) + " · name unavailable";
function namedAgentLabel(id, host, records = catalogRecords(host), whose = "") {
  const name = catalogName(id, host, records);
  return name ? (whose ? whose + " " : "") + name : unnamedAgent(whose, host);
}
// namedAgentOn is namedAgentLabel with its host device, said once.
const namedAgentOn = (id, host, whose = "") => {
  const name = catalogName(id, host);
  return name ? name + " on " + host : (whose ? whose + " assistant on " : "Assistant on ") + host + " · name unavailable";
};
// Resolve current work only when sending; typing adds no request scans or controls.
const requestPIDs=()=>state.dm?(typeof selectedAgentPIDs==='function'?selectedAgentPIDs():state.dmAgent?[state.dmAgent]:[]):[];
function selectedComposerFollowup(pid){
 if(topicFresh[state.dm])return;
 return currentComposerFollowup(state.dmData,pid,topicSelections[state.dm]||'',state.overview?.me,state.dmReply?.id);
}
async function validateCapturedFollowup(followup,t,host,me){
 const fresh=await api('/api/dm?id='+encodeURIComponent(t.id),undefined,host),source=fresh.messages?.find(m=>m.id===followup.source);
 if(!sameFollowup(followup,composerFollowup(source,followup.pid,followup.topic,fresh,me,followup.attempt===0)))throw Error('This exact request or agent changed. Nothing sent; the original follow-up and files remain available for review.');
}

// whoseAgent: a participation's host as the owner of its agent ("Your", "Bob's").
const whoseAgent = (a) => !a ? "" : (a.host_here || isMe(a.host)) ? "Your" : a.host && a.host.label ? a.host.label + "'s" : "";
const agentName = (a) => a.agent_id ? namedAgentLabel(a.agent_id, a.host.address, undefined, whoseAgent(a)) : "Earlier default on " + deviceWords(a.host.address);
const namedAuthor = (m, records=catalogRecords(m.from)) => {
 const record=records.find(a=>a.id===m.agent_id),name=m.author?.label||record?.label||'Agent '+m.agent_id.slice(0,8);
 return name+(records.some(a=>a.id!==m.agent_id&&a.label===name)?' · '+m.agent_id.slice(0,8):'');
};

// A historical request keeps its original target/key. Current programs and
// the default setting do not identify the executor of an older run.
function historicalTargetLabel(target) {
  const address=target?.address;
  const records=catalogRecords(address).filter(a=>a.host===address&&(!target.fingerprint||a.host_key===target.fingerprint));
  const name=target?.agent_id?namedAuthor({from:address,agent_id:target.agent_id},records):"Earlier default · identity unknown";
  return name+(address?" on "+deviceWords(address):"");
}
function agentNeedsYouHeading(target, interrupted=false) {
  return historicalTargetLabel(target)+(interrupted?" was interrupted — run it again if needed":" couldn’t finish — it needs your attention");
}
function agentNeedsYouTurn(m, t, detail) {
  return el("div", {class:"agent-turn",role:"region",tabindex:"-1","aria-label":historicalTargetLabel(m.target)+" says"},
    el("strong",{},agentNeedsYouHeading(m.target,(m.exec?.state||m.state)==="interrupted")),el("p",{class:"agent-detail"},detail),
    !(m.actions||[]).length&&m.target&&el("p",{class:"hint"},"Open it on "+deviceWords(m.target.address)));
}


// catalogLabel names a record in a picker: the same catalog name, plus a short
// ID only where one host offers two agents of one name (to choose between).
function catalogLabel(a, records) {return concreteAgentLabel(a,records)+" · "+deviceWords(a.host);}

const namedProvenance = (m) => "Agent " + m.agent_id + " on " + m.from + " (host assertion)";
function namedDetails(m) {
  return [m.agent_id && [el("dt", {}, "Agent author"), el("dd", {}, namedProvenance(m))],
    m.target && [el("dt", {}, "Target"), el("dd", {}, m.target.address + (m.target.agent_id ? " · agent " + m.target.agent_id : ""))]];
}

// Public records are verified by the captured provider; never consume remote executors.
async function readAgentCatalog(address, host) {
  const view = await api("/api/agents?host=" + encodeURIComponent(address), undefined, host);
  if (view.host !== address || !Array.isArray(view.agents) || view.agents.some(a => !a.record || a.record.host !== address || !/^[0-9a-f]{32}$/.test(a.record.id))) throw new Error("Agent list does not match the selected computer.");
  return view.agents.filter(a => a.enabled !== false).map(a => a.record);
}
const isMe = (p) => !!p && p.state === "self";
// taskFree says whether your tasks run without its owner accepting each one
// (the invitation names your key). Anyone in the DM may still give it a
// task: the owner then accepts it, unless they already allow your key.
const taskFree = (a) => a.host_here || a.tasks_from.some(isMe);

// renderAgents shows the agents invited into the open DM: whose each is,
// what it may be shown, who may give it tasks, and what you can do now.
// Catalog names are display only; mentions always retain the participation ID.
async function loadDMNames(t) {
  state.dmNames ||= {};
  const gen = state.gen, host = currentHost, conv = t.id;
  for (const address of new Set(t.agents.map(a => a.host.address))) {
    if (state.dmNames[address]) continue;
    state.dmNames[address] = [];
    readAgentCatalog(address, host).then(records => {
      if (gen !== state.gen || host !== currentHost || conv !== state.dm) return;
      state.dmNames[address] = records;
      renderAgents(state.dmData); renderTarget();
      renderDMBody(false); // Authors, requested targets and reactions use the verified catalog names.
    }).catch(() => {}); // exact ID remains visible when a catalog is unavailable
  }
}
// inviteRights: whether you may invite assistants and people into t (the
// participants list and @ both offer only these existing consent paths).
function inviteRights(t) {
  const open = !!t && !t.frozen && !dmVisitor(t) && !dmHumanGuest(t) && (!humanGroup(t) || t.role === "member" && t.members.some(p=>p.person===state.overview?.person?.person));
  const parent = dmHumanGuest(t) && !t.frozen && guestAuthor(t);
  const guest = parent && parent.state === "active" && !!parent.topic && parent.topic === topicSelections[t.id] && !topicFresh[t.id];
  return { assistants: !!(open || guest) && !!(state.overview?.agents && state.overview?.person),
    people: open && (humanGroup(t) ? t.role === "member" && t.members.some(p => p.person === state.overview?.person?.person) : !!state.overview?.person) };
}
function renderAgents(t) {
  const box = $("agents");
  const { assistants: canInvite, people: canInvitePeople } = inviteRights(t);
  const people = humanGroup(t) ? t.members : [...new Map((dmHumanGuest(t) ? guestOriginals(t) : [state.overview?.person, t.peer]).filter(Boolean).map(p => [p.person, p])).values()];
  box.hidden = false;
  fill(box, el("div", { class: "participant-list" },
    humanGroup(t) && t.frozen && el("span", {class: "hint"}, groupMemberCount(t)),
    people.map(p => el("span", { class: "participant" }, avatar(p.label || p.address, "sm"), p.state === "self" ? "You" : p.label)),
    humanGroup(t) && pendingGroupPeople(t).map(i => el("span", { class: "participant invited-person", "aria-label": "Invited person" },
      avatar(personLabelOf(i.target), "sm"), personLabelOf(i.target), el("span", { class: "tag" }, i.status === "accepted" ? "Accepted · waiting to join" : "Invited · waiting for them to accept"), groupInvitationActions(i))),
    (t.guests || []).filter(g => !["dismissed", "declined"].includes(g.state)).map(g => el("button", { type: "button", class: "participant human-participant", title: g.host.address + " · participation " + g.pid, onclick: () => dialog({ title: g.host.label + " · human participation", body: [guestCard(g, t)], ok: "Close", run: async () => {} }) }, avatar(g.host.label || "Someone", "sm"), ownGuest(g) ? "You" : g.host.label, el("span", { class: "tag" }, g.state === "active" ? "Guest" : g.state === "dismissed" ? "Ended here" : g.state))),
    t.agents.filter(a => !["dismissed", "declined"].includes(a.state)).map(a => el("button", {
      type: "button", class: "participant assistant-participant", title: (a.agent_id || a.pid) + " · " + a.host.address + " · participation " + a.pid,
      onclick: () => dialog({title: agentName(a), body: [agentCard(a, t)], ok: "Close", run: async () => {}})
    }, avatar(agentName(a), "sm"), agentName(a), el("span", { class: "tag" }, a.state === "active" ? "Assistant" : a.state_text || a.state))),
    (canInvite || canInvitePeople) && el("button", { type: "button", class: "text-btn invite-assistant", onclick: () => participantsDialog(t) }, "+ Add participants")));
}

// Human guests use signed consent in this exact conversation. Permanent
// group membership is separate. Neither path recalls previously shared copies.
function participantsDialog(t) {
  const gen = state.gen, ws = wsNow();
  const current = () => gen === state.gen && ws === wsNow() && state.dm === t.id;
  const admin = inviteRights(t).people && humanGroup(t) && t.members.some(p => p.person === state.overview?.person?.person && p.admin);
  dialog({title: "Add participants", body: [
    el("p", {}, "People and assistants join this conversation only through their existing invitation and consent rules."),
    el("button", {type: "button", class: "btn", disabled: !inviteRights(t).people, onclick: () => { if (current()) inviteHumanDialog(t); }}, "Bring in human…"),
    humanGroup(t) && admin && el("button", {type: "button", class: "btn", onclick: () => { if (current()) inviteGroupDialog(t); }}, "Invite permanent member…"),
    humanGroup(t) && el("p", {class: "hint"}, "Any current member can invite a human guest. Guests receive selected earlier context and new messages while present, without group membership. Active topic guests may invite only their own assistant into that topic. Only administrators can add permanent members. Shared copies remain."),
    inviteRights(t).assistants && el("button", {type: "button", class: "btn", onclick: () => { if (current()) inviteDialog(t); }}, "Invite an assistant…"),
    el("p", {class: "hint"}, "An assistant gets only selected history; its owner accepts the invitation. Address it with @mention. Ordinary chat never runs it.")], ok: "Close", run: async () => {}});
}

function guestCard(g, t) {
  return el("div", { class: "agent-card " + g.state },
    el("div", { class: "agent-head" }, el("span", { class: "tag" }, "Guest"), el("strong", {}, g.host.label || "Someone")),
    g.needs_update?.length && el("p",{class:"hint"},"Waiting for "+g.needs_update.map(label=>label===state.overview.person?.label?"your other device":label).join(", ")+" to update AgentNet"),
    guestUpdateTargets(g,t).map(p => el("button", {type:"button",class:"btn",onclick:()=>askGuestUpdate(p).catch(e=>announce(e.message))}, "Ask "+p.label+" to update")),
    el("p", {}, g.state === "active" ? "Joined this conversation." : g.state === "dismissed" ? g.state_text || "No longer in the active audience here. Other devices may still be updating." : g.state === "invited" ? "Invitation waiting for a response." : g.state_text),
    el("p", { class: "hint" }, "Invited by " + g.inviter.label),
    humanGroup(t) && el("p", {class:"hint"}, "Guest participation only: no group membership; active topic guests may invite their own assistant into that topic. Current members: " + joinedNames((t.members || []).map(p=>p.label || p.address))),
    el("details", { class: "tech" }, el("summary", {}, "Details"), el("p", {}, "Device: " + niceGoogleDevice(g.host.address)), el("p", { class: "mono" }, "Participation: " + g.pid)),
    el("p", { class: "hint" }, g.shared.length ? plural(g.shared.length, "selected earlier message", "selected earlier messages") + ". Available attached files are included only after acceptance." : "No earlier messages or files selected."),
    el("details", {class:"tech"}, el("summary", {}, "Sharing and leaving"), el("p", {}, "Only selected earlier context and new conversation messages are shared while present. No assistant runs automatically. Leaving or removing ends future local access, not previously received copies. Other devices may still be updating. No automatic expiry.")),
    el("div", { class: "agent-actions" },
      g.can_decide && el("button", { type: "button", class: "btn primary", onclick: () => guestActionDialog(g, t, "accept") }, "Join conversation…"),
      g.can_decide && el("button", { type: "button", class: "btn", onclick: () => guestActionDialog(g, t, "decline") }, "Decline invitation…"),
      g.can_leave && el("button", { type: "button", class: "btn", onclick: () => guestActionDialog(g, t, "leave") }, "Leave conversation…"),
      g.can_end && el("button", { type: "button", class: "text-btn", onclick: () => guestActionDialog(g, t, "end") }, "Remove " + g.host.label + "…")));
}

function guestActionDialog(g, t, action) {
  const transport = currentHost, gen = state.gen, ws = wsNow(), accepting = action === "accept", deciding = accepting || action === "decline";
  dialog({ title: accepting ? "Join conversation?" : deciding ? "Decline invitation?" : action === "leave" ? "Leave conversation?" : "Remove " + g.host.label + "?",
    body: [el("p", {}, accepting ? "Join " + joinedNames(guestAudienceNames(t)) + " in this conversation. You’ll receive the selected earlier messages and files, plus new messages while you’re here." : deciding ? "The selected earlier messages and files won’t be shared with you." : action === "leave" ? "You’ll stop receiving new messages here. Messages and files already received remain." : g.host.label + " will no longer receive new messages here. Messages and files already received remain."),
      humanGroup(t) && el("p", {class:"hint"}, "Group guest participation grants no membership; active topic guests may invite their own assistant into that topic. Current members: " + joinedNames((t.members || []).map(p=>p.label || p.address))),
      !deciding && el("p", {class:"hint"}, "Other devices may still be updating."),
      accepting && el("p", { class: "hint" }, g.shared.length ? plural(g.shared.length, "earlier message", "earlier messages") + " selected, with available attached files." : "No earlier messages or files selected.")],
    ok: accepting ? "Join conversation" : deciding ? "Decline" : action === "leave" ? "Leave conversation" : "Remove " + g.host.label,
    run: async () => {
      if (gen !== state.gen || ws !== wsNow() || state.dm !== t.id) throw new Error("Conversation or workspace changed. Reopen this action there.");
      await api(deciding ? "/api/dm/guest/decide" : "/api/dm/guest/end", { pid: g.pid, ...(deciding ? { accept: accepting } : {}) }, transport);
      if (gen === state.gen && ws === wsNow() && state.dm === t.id) { announce(accepting ? "You joined this conversation." : deciding ? "Invitation declined." : action === "leave" ? "You left this conversation here. Received copies remain." : g.host.label + " removed here. Other devices may still be updating."); await loadDM(); }
    } });
}

function inviteScopeInfo(t, selectedTopic = "") {
  const roots = personRoots(state.overview, t);
  const mainRoot = roots.length ? choosePersonMain(roots, t?.peer?.person) : "";
  const isPersonDM = !!t && !!mainRoot && roots.length > 0;
  const isSecondaryRoot = isPersonDM && t.id !== mainRoot;
  const hasMultipleRoots = isPersonDM && roots.length > 1;
  const peerLabel = t?.peer?.label || t?.peer?.address || "this person";
  const rootEntry = t && isSecondaryRoot ? personTopicEntries(roots, { [t.id]: t }, mainRoot).find(e => e.conv === t.id && e.topic === "") : null;
  const topicName = selectedTopic
    ? (t?.topics?.find(x => x.id === selectedTopic)?.title || "Selected topic")
    : isSecondaryRoot
      ? (rootEntry?.title || t?.main_topic?.title || "Main flow")
      : (t?.main_topic?.renamed && t.main_topic.title ? t.main_topic.title : "Main flow");
  if (!hasMultipleRoots) {
    return {
      topicName, convName: topicName,
      topicDescription: "Chosen history and future messages stay within this topic, even if it is renamed.",
      chatLabel: "Whole chat",
      chatDescription: "They can take part across this chat’s topics.",
      hasMultipleRoots: false, isSecondaryRoot: false,
    };
  }
  const convName = isSecondaryRoot
    ? (rootEntry?.title || t?.main_topic?.title || topicName)
    : (t?.main_topic?.renamed && t.main_topic.title ? t.main_topic.title : "Main flow");
  return {
    topicName, convName,
    topicDescription: "Chosen history and future messages stay within this topic of this conversation, even if it is renamed.",
    chatLabel: "Whole conversation",
    chatDescription: isSecondaryRoot
      ? "They can take part across all topics in this conversation (“" + convName + "”), not other conversations with " + peerLabel + "."
      : "They can take part across all topics in this conversation, not other conversations with " + peerLabel + ".",
    hasMultipleRoots: true, isSecondaryRoot,
  };
}

function inviteHumanDialog(t, address = "") {
  if (!inviteRights(t).people) { announce("Only current conversation members can invite a human guest here."); return; }
  const transport = currentHost, gen = state.gen, ws = wsNow(), current = () => gen === state.gen && ws === wsNow() && state.dm === t.id;
  const selectedTopic = topicSelections[t.id] || "";
  const scopeCopy = inviteScopeInfo(t, selectedTopic);
  let scope = selectedTopic ? "topic" : "chat";
  const scopeTopic = choice("radio", "guest-invite-scope", "topic", el("span", {}, el("strong", {}, "Only this topic: " + scopeCopy.topicName), " — ", scopeCopy.topicDescription));
  const scopeChat = choice("radio", "guest-invite-scope", "chat", el("span", {}, el("strong", {}, scopeCopy.chatLabel), " — ", scopeCopy.chatDescription));
  scopeTopic.input.checked = scope === "topic";
  scopeChat.input.checked = scope === "chat";
  const members = humanGroup(t) ? t.members : [state.overview.person, t.peer], addresses = new Set(members.flatMap(p => [p.address, ...(p.devices || []).map(d => d.address)]));
  const host = el("input", { id: "guest-host", type: "text", placeholder: "person/device, e.g. carol/desk", autocomplete: "off", spellcheck: "false", maxlength: "65" });
  host.value = address; // chosen from @ (an exact directory entry), still editable here
  const candidates = directory().current ? directory().members.filter(p => !addresses.has(p.address)) : [];
  const updateNote=el("p",{class:"hint",role:"status"});let checkedHost="";
  const checkHost=async()=>{const chosen=host.value.trim();checkedHost="";updateNote.textContent="Checking their app…";try{const v=await api("/api/dm/guest/check",{conv:t.id,host:chosen},transport);if(current()&&host.value.trim()===chosen){checkedHost=chosen;updateNote.textContent=v.text||"";$("dialog-ok").textContent=v.needs_update?.some(p=>p.role==="guest")?"Invite · waits for update":"Invite person";}}catch(e){if(current()&&host.value.trim()===chosen)updateNote.textContent="Could not check this person’s app. Try again.";}};
  const ref = m => m.lid || m.id;
  const msgByRef = new Map((t.messages || []).map(m => [ref(m), m]));
  const shareBox = el("div", { class: "choices-list" });
  const fileConsent = choice("checkbox", "guest-file-consent", "yes", "Share files attached to the earlier messages I select with this person after acceptance.");
  const fileWarning = el("p", { class: "hint", role: "status", "data-invite-file-warning": "", hidden: true });
  let share = [];
  const syncFileConsent = () => {
    const chosen = host.value.trim();
    const hasRoute = !!chosen && !addresses.has(chosen);
    const fileCount = share.filter(c => c.input.checked).reduce((n, c) => n + ((msgByRef.get(c.input.value)?.attachments) || []).length, 0);
    const showFiles = hasRoute && fileCount > 0;
    fileConsent.row.hidden = !showFiles;
    fileWarning.hidden = !showFiles || fileConsent.input.checked;
    fileWarning.textContent = !fileWarning.hidden ? "These messages carry " + plural(fileCount, "file", "files") + ": tick file sharing above, or deselect messages with files." : "";
  };
  const rebuildShare = () => {
    const eligible = (t.messages || []).filter(m => !m.event && !m.excerpt_pid && !m.deleted && (scope === "chat" || (m.topic || "") === selectedTopic)).slice(-30);
    share = eligible.map(m => choice("checkbox", "guest-share", ref(m), el("span", {}, dmAuthor(m, t) + ": " + (firstLine(m.body, 70) || "(files only)"), (m.attachments || []).map(f => el("span", { class: "tag" }, f.name + " · " + size(f.size))))));
    share.forEach(c => c.input.addEventListener("change", () => { fileConsent.input.checked = false; syncFileConsent(); }));
    fileConsent.input.checked = false;
    fill(shareBox, ...(share.length ? share.map(c => c.row) : [el("p", { class: "hint" }, "No earlier messages.")]));
    syncFileConsent();
  };
  // Blur must not insert status text between a checkbox pointer-down and up.
  host.addEventListener("input",()=>{checkedHost="";updateNote.textContent="";syncFileConsent();});
  const picks = candidates.map(p => el("button", { type: "button", class: "text-btn", onclick: () => { host.value = p.address; syncFileConsent(); void checkHost(); } }, el("strong", {}, p.label || "Someone"), " · ", el("small", {}, niceGoogleDevice(p.address))));
  scopeTopic.input.addEventListener("change", () => { if (scopeTopic.input.checked) { scope = "topic"; rebuildShare(); } });
  scopeChat.input.addEventListener("change", () => { if (scopeChat.input.checked) { scope = "chat"; rebuildShare(); } });
  const note = el("input", { id: "guest-note", type: "text", maxlength: "200", autocomplete: "off" });
  fileConsent.input.addEventListener("change", () => {
    syncFileConsent();
    if (fileConsent.input.checked && $("dialog-error").textContent === "Selected context includes files. Confirm file sharing, or deselect those messages.") $("dialog-error").textContent = "";
  });
  rebuildShare();
  if(address)void checkHost();
  dialog({ title: "Bring in human", body: [updateNote,
    el("fieldset", { class: "choices", "data-invite-scope": "" }, el("legend", {}, "Where can they take part?"), scopeTopic.row, scopeChat.row),
    humanGroup(t) && el("p", {class:"hint"}, "Current group members shared with the guest: " + joinedNames(members.map(p => p.label || p.address)) + ". This is guest participation, not permanent membership. Guests cannot invite or manage members."),
    el("p", {}, "Selected earlier messages and files are shared after they join. They’ll also receive new messages while they’re here."),
    el("label", { for: "guest-host", class: "field-label" }, "Person’s address"), host, el("button",{type:"button",class:"text-btn",onclick:()=>void checkHost()},"Check app compatibility"), el("div", { class: "agent-actions" }, picks),
    el("fieldset", { class: "choices" }, el("legend", {}, "Earlier context to share after acceptance"), shareBox, el("p", { class: "hint" }, "None unless selected. Unselected earlier text and files remain private.")), fileConsent.row, fileWarning,
    el("label", { for: "guest-note", class: "field-label" }, "Optional note"), note,
    el("p", {class:"hint"}, humanGroup(t) ? "Current members can remove this guest; the guest can leave. No group membership or task permission is granted. Already shared copies remain." : "Either original person can remove them; they can leave. Already shared copies remain.")], ok: "Invite person",
    run: async () => {
      if (!current()) throw new Error("Conversation or workspace changed. Reopen the invitation there.");
      const address = host.value.trim(), selected = share.filter(c => c.input.checked).map(c => c.input.value);
      if (!address || addresses.has(address)) throw new Error("Choose the exact address of someone outside this conversation.");
      if ((t.messages || []).some(m => selected.includes(ref(m)) && (m.attachments || []).length) && !fileConsent.input.checked) throw new Error("Selected context includes files. Confirm file sharing, or deselect those messages.");
      if(checkedHost!==address){await checkHost();if(checkedHost!==address)throw Error("Could not check this person’s app. Try again.");}
      await api("/api/dm/guest/invite", { conv: t.id, ...(scope === "topic" ? { topic: selectedTopic } : {}), host: address, share: selected, note: note.value }, transport);
      if (current()) { announce("Human invited. No earlier context or files leave before acceptance."); await loadDM(); }
    } });
}

// A person mention travels inside the signed text as a readable Markdown-style
// reference to that exact person (or guest participation):
// [@Name](agentnet:person/ID) or [@Name](agentnet:guest/PID). It is advisory
// attention only: never routing, a grant or membership. Text that does not
// parse, or names no one here, stays inert text; nothing is ever a link.
// (mentionRef, mentionName and mentionPlain are defined with firstLine.)
// mentionWho is the person a reference names in conversation t, as named here.
function mentionWho(kind, id, t = state.dmData) {
  if (!t) return null;
  const mine = state.overview?.person?.person;
  if (kind === "agent") {
    const a = (t.agents || []).find(a => a.pid === id);
    return a ? { label: agentName(a), title: a.host.address + " · Assistant" } : null;
  }
  if (kind === "guest") {
    const g = (t.guests || []).find(g => g.pid === id);
    return g && g.host?.label ? { label: g.host.label, me: !!g.host_here, title: g.host.label + " · Guest" } : null;
  }
  const p = [state.overview?.person, t.peer, ...(t.members || []), ...(dmHumanGuest(t) ? guestOriginals(t) : [])].find(p => p && p.person === id && p.label);
  return p ? { label: p.label, me: p.state === "self" || (!!mine && p.person === mine), title: p.label + " · Person" } : null;
}
// mentionNodes renders text with each exact, known mention as a chip.
function mentionNodes(text, t = state.dmData) {
  if (typeof text !== "string" || !text.includes("](agentnet:")) return [text];
  const out = [];
  let last = 0;
  for (const m of text.matchAll(mentionRef)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const refs=m[2]==='collective'?parseCollective('agentnet:collective/'+m[3]):null;
    if(m[2]==='collective'&&!refs){out.push(m[0]);last=m.index+m[0].length;continue;}
    const who = refs?{label:m[1],title:refs.length+' exact recipients'}:mentionWho(m[2], m[3], t);
    out.push(who ? el("span", { class: "mention-chip" + (who.me ? " mention-me" : ""), title: who.title }, "@" + who.label) : "@" + m[1]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
function formattedNodes(text, compact = false, quote = false) {
  return messageMarkdown(text, { el, compact, ...(quote ? {quoteDocument:root.ownerDocument,parseCollective,
    media:text?.includes(" · an1/") || text?.includes(" · KLIPY · ") ? mediaDraft.line : undefined}:{}),
    mention: raw => compact ? [mentionPlain(raw)] : mentionNodes(raw, state.dm ? state.dmData : null) });
}
// decodeMentions gives text as it is edited (@Name) and its exact mentions.
function decodeMentions(text) {
  const s = String(text || ""), spans = [];
  let plain = "", last = 0;
  for (const m of s.matchAll(mentionRef)) {
    if(m[2]==='collective'&&!parseCollective('agentnet:collective/'+m[3]))continue;
    plain += s.slice(last, m.index);
    spans.push({ start: plain.length, name: m[1], ref: { kind: m[2], id: m[3] } });
    plain += "@" + m[1];
    last = m.index + m[0].length;
  }
  return { text: plain + s.slice(last), spans };
}
const mentionAt = (text, s) => text.slice(s.start, s.start + s.name.length + 1) === "@" + s.name;
const validMentions = (spans, text) => (Array.isArray(spans) ? spans : []).filter(s => s && Number.isInteger(s.start) && typeof s.name === "string" && /^[^\[\]\r\n]{1,80}$/.test(s.name) &&
  (s.ref?.kind==='collective'?!!parseCollective('agentnet:collective/'+s.ref.id):["person", "guest", "agent"].includes(s.ref?.kind) && /^[A-Za-z0-9_-]{1,64}$/.test(s.ref?.id || "")) && mentionAt(text, s));
// encodeMentions writes each exact mention still intact in text as its reference.
function encodeMentions(text, spans, plainAgents = true) {
  let out = text;
  for (const s of validMentions(spans, text).filter(s => !plainAgents || s.ref.kind !== "agent").sort((a, b) => b.start - a.start)) {
    out = out.slice(0, s.start) + "[@" + s.name + "](agentnet:" + s.ref.kind + "/" + s.ref.id + ")" + out.slice(s.start + s.name.length + 1);
  }
  return out;
}
const mentionAgentPIDs=s=>s.ref.kind==='agent'?[s.ref.id]:s.ref.kind==='collective'?(parseCollective('agentnet:collective/'+s.ref.id)||[]).filter(r=>r.kind==='agent').map(r=>r.id):[];
// Only intact selected agent references route; names and incoming text never do.
function selectedAgentPIDs(text = $("body").value, spans = state.mentions, fallback = state.dmAgent) {
  const selected = [...new Set(validMentions(spans, text).sort((a,b) => a.start-b.start).flatMap(mentionAgentPIDs))];
  return selected.length ? selected : fallback ? [fallback] : [];
}
// shiftMentions follows one edit from prev to cur: mentions before or after
// it move with the text; one the edit touched is dropped (it is plain text now).
function shiftMentions(spans, prev, cur, caret) {
  if (prev === cur) return { kept: spans || [], dropped: [] };
  const max = Math.min(prev.length, cur.length);
  let p = 0, s = 0;
  while (p < max && prev[p] === cur[p]) p++;
  // The post-edit caret distinguishes equal labels with different exact PIDs.
  const anchored = Number.isInteger(caret) && caret >= 0 && caret <= cur.length;
  if (anchored) p = Math.min(p, Math.max(0, caret - Math.max(0, cur.length - prev.length)));
  const suffixMax = anchored ? Math.min(max - p, cur.length - caret) : max;
  while (s < suffixMax && prev[prev.length - 1 - s] === cur[cur.length - 1 - s]) s++;
  if (!anchored && p + s > max) {
    // IME or unknown edits may fit several equal labels. Keep only refs
    // outside every possible edit, rather than guess a recipient identity.
    const prefix = max - s, suffix = max - p;
    p = prefix; s = suffix;
  }
  const oldEnd = prev.length - s, delta = cur.length - prev.length, kept = [], dropped = [];
  for (const m of spans || []) {
    if (m.start + m.name.length + 1 <= p) kept.push(m);
    else if (m.start >= oldEnd) kept.push({ ...m, start: m.start + delta });
    else dropped.push(m);
  }
  return { kept: kept.filter(m => mentionAt(cur, m) || !dropped.push(m)), dropped };
}
// trackMentions keeps the composer's exact mentions with its text; a mention
// the person edits becomes plain text, and the page says so.
function trackMentions(caret) {
  const cur = $("body").value, prev = state.mentionText ?? cur;
  if (cur !== prev && (state.mentions || []).length) {
    const { kept, dropped } = shiftMentions(state.mentions, prev, cur, caret);
    state.mentions = kept;
    if (dropped.some(s => mentionAgentPIDs(s).length)) state.dmAgent = selectedAgentPIDs(cur, kept, null)[0] || null;
    if (dropped.length) { announce(dropped.map(m => "@" + m.name).join(", ") + (dropped.length > 1 ? " are" : " is") + " no longer an exact mention; the text stays."); renderAgentTarget(); }
  }
  state.mentionText = cur;
}

// Typing @ searches the conversation's people and its added, currently
// askable assistants by name. Plain typed names confer no authority:
// selecting an assistant row binds its exact PID and host; selecting a person
// writes their name with an exact reference to them (above), nothing more.
// Anyone outside is offered only as an invitation through the existing
// consent dialogs, which grant nothing until accepted.
let mentionView = null;
function closeMentions() {
  mentionView = null;
  const box = $("mentions"); if (box) { box.hidden = true; fill(box); }
  $("body").setAttribute("aria-expanded", "false");
  $("body").removeAttribute("aria-activedescendant");
}
// mentionPeople are the people currently here besides you: original members
// (or group members) and active guests, each once by person or participation.
function mentionPeople(t) {
  const me = state.overview?.person?.person, seen = new Map();
  const originals = humanGroup(t) ? t.members : dmHumanGuest(t) ? guestOriginals(t) : [state.overview?.person, t.peer];
  const account = (address) => (address || "").split("/")[0];
  for (const p of (originals || []).filter(Boolean)) {
    if ((me && p.person === me) || !p.person || !mentionName(p.label)) continue;
    seen.set("person:" + p.person, { kind: "person", name: mentionName(p.label), ref: { kind: "person", id: p.person }, role: humanGroup(t) ? (p.admin ? "Group admin" : "Group member") : "In this conversation", more: "account " + account(p.address), title: niceGoogleDevice(p.address) || "" });
  }
  for (const g of t.guests || []) if (g.state === "active" && !g.host_here && mentionName(g.host?.label)) seen.set("guest:" + g.pid, { kind: "person", name: mentionName(g.host.label), ref: { kind: "guest", id: g.pid }, person: g.host.person, role: "Guest", more: (g.inviter?.label ? "invited by " + g.inviter.label + " · " : "") + "account " + account(g.host.address), title: g.host.address + " · participation " + g.pid });
  const people = [...seen.values()], named = {};
  for (const p of people) named[p.name] = (named[p.name] || 0) + 1;
  for (const p of people) if (named[p.name] > 1) p.role += " · " + p.more; // the same name twice: say which, readably
  return people;
}
// mentionInvites: invitation actions for anyone not here, by name, when you may invite.
function mentionInvites(t, query) {
  const rights = inviteRights(t), out = [];
  if (rights.people && query) {
    const inside = new Set([...(humanGroup(t) ? t.members : [state.overview?.person, t.peer]).filter(Boolean).flatMap(p => [p.person, p.address, ...(p.devices || []).map(d => d.address)]),
      ...(t.guests || []).filter(g => !["dismissed", "declined"].includes(g.state)).map(g => g.host?.address)]);
    const pool = humanGroup(t) ? (state.overview?.people || []).filter(p => p.person && p.state === "pinned" && !inside.has(p.person) && !inside.has(p.address)).map(p => ({ name: p.label, person: p.person, address: p.address, title: niceGoogleDevice(p.address) }))
      : directory().current ? directory().members.filter(p => !inside.has(p.address)).map(p => ({ name: p.label || "Someone", address: p.address, title: niceGoogleDevice(p.address) })) : [];
    for (const p of pool.filter(p => p.name && p.name.toLowerCase().includes(query)).slice(0, 5)) out.push({ kind: "invite-person", ...p });
  }
  if (rights.people) out.push({ kind: "invite-people" });
  if (rights.assistants) out.push({ kind: "invite-assistant" });
  return out;
}
// Edits share exact participants and labels with the composer. Only the
// composer offers invitations, collective addressing and agent routing.
function mentionTargets(t) {
  const agents = dmHumanGuest(t) && !guestAuthor(t) ? [] : (t.agents || []).filter(a => a.can_ask);
  return [...agents.map(a => {
    const name = agentName(a);
    return {kind:"agent", id:a.pid, agentID:a.agent_id, host:a.host.address, hostKey:a.host.fingerprint,
      name, original:{kind:"assistant", a, name}};
  }), ...mentionPeople(t).map(p => ({kind:p.ref.kind, id:p.ref.id, person:p.person, name:p.name, original:p}))];
}
function mentionRow(it, i, editPick) {
  const [label, sub] = it.kind === "assistant" ? ["@" + it.name, whoseAgent(it.a) ? whoseAgent(it.a) + " assistant" : "Assistant"]
    : it.kind === "collective" ? ["@" + it.name, it.sub]
    : it.kind === "person" ? ["@" + it.name, it.role]
    : it.kind === "invite-person" ? ["Invite " + it.name + "…", "Not in this conversation · joins only if they accept"]
    : it.kind === "invite-people" ? ["Bring in human…", "Guest participation · choose what earlier context they see"]
    : ["Invite an assistant…", "Its owner accepts; it runs only when asked"];
  const title = it.kind === "assistant" ? (it.a.agent_id || it.a.pid) + " · " + it.a.host.address + " · participation " + it.a.pid : it.title || "";
  const attrs = editPick ? { class:"btn", "aria-pressed":String(i === 0) } :
    { id:"mention-" + i, class:"mention-row" + (it.kind.startsWith("invite") ? " mention-invite" : "") + (!i ? " selected" : "") };
  return el("button", { ...attrs, type: "button",
    title, "aria-label": (it.kind.startsWith("invite") ? label : "Mention " + it.name) + ", " + sub,
    onclick: editPick || (() => pickMention(i)) }, label, el("small", {}, editPick ? " · " + sub : sub));
}
function activeEdit() {
  return root.querySelector(".edit-box[data-current-edit]") || root.querySelector(".edit-box");
}
function openMentionPicker() {
  const edit = activeEdit();
  if (edit) { edit.openMentionPicker?.(); return; }
  showMentions(true);
  $("body").focus({preventScroll:true});
}
function mentionShortcut(e) {
  return e.code === "Digit2" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.isComposing && e.keyCode !== 229;
}
function showMentions(force = false) {
  if (activeEdit()) { closeMentions(); return; }
  const input = $("body"), t = state.dmData;
  const before = input.value.slice(0, input.selectionStart ?? input.value.length);
  const match = before.match(/(?:^|\s)@([^@\s]*)$/);
  if (!t || !state.dm || state.sending || (!force && !match)) { closeMentions(); return; }
  if (!mentionView) void loadTeams();
  const query = force ? "" : match[1].toLowerCase();
  const exact = mentionTargets(t);
  const collective=collectiveOptions(exact,state.teams).map(c=>({...c,targets:c.targets.map(p=>p.original)}));
  const items = [...collective,...exact.map(p=>p.original)].filter(p=>p.name.toLowerCase().includes(query)), invites=mentionInvites(t,query);
  const gen = state.gen, conv = t.id;
  mentionView = { items: [...items, ...invites], index: 0, gen, conv, start: match ? before.lastIndexOf("@") : null, end: input.selectionStart ?? input.value.length };
  const box = $("mentions"); box.hidden = false; box.setAttribute("aria-label", "People and assistants");
  fill(box, el("p", { class: "hint" }, "People and assistants"),
    items.length ? items.map((it, i) => mentionRow(it, i)) : el("p", { class: "hint" }, query ? "No one here matches “" + match[1] + "”." : "No one else is here yet."),
    invites.length > 0 && el("div", { class: "mention-invites" }, invites.map((it, i) => mentionRow(it, items.length + i))));
  input.setAttribute("aria-expanded", "true");
}
function pickMention(i) {
  const v = mentionView, it = v?.items[i], t = state.dmData;
  if (!it || v.gen !== state.gen || v.conv !== state.dm || !t || it.kind === "assistant" && !agentOf(it.a.pid)?.can_ask) { closeMentions(); return; }
  if (it.kind === "collective") {
    trackMentions();
    const targets=it.targets;
    if (targets.some(p=>p.kind==='assistant'&&!agentOf(p.a.pid)?.can_ask)) {closeMentions();announce('The participants changed. Choose the tag again.');return;}
    const refs=targets.map(p=>p.kind==='assistant'?{kind:'agent',id:p.a.pid}:p.ref),href=collectiveHref(refs);
    if(!href){closeMentions();announce('This tag cannot be selected.');return;}
    const input=$('body'),at=v.start??v.end,token='@'+it.name+' ';
    trackMentions();input.value=input.value.slice(0,at)+token+input.value.slice(v.end);trackMentions(at+token.length);
    state.mentions.push({start:at,name:it.name,ref:{kind:'collective',id:href.slice('agentnet:collective/'.length)}});
    const agent=targets.find(p=>p.kind==='assistant');if(agent){setDMAgent(agentOf(agent.a.pid));retargetDraft();}
    input.setSelectionRange?.(at+token.length,at+token.length);grow();keepDraft();closeMentions();renderAgentTarget();input.focus();
    announce('@'+it.name+' selects '+targets.length+' exact recipients.');return;
  }

  if (it.kind.startsWith("invite")) { // the existing consent dialog decides; nothing is granted here
    closeMentions();
    if (it.kind === "invite-assistant") inviteDialog(t); else inviteHumanDialog(t, it.address || "");
    return;
  }
  if (v.start !== null || it.kind === "person" || it.kind === "assistant") {
    const input = $("body"), at = v.start ?? v.end, token = "@" + it.name + " ";
    trackMentions(); // earlier edits first, so positions are this text's
    input.value = input.value.slice(0, at) + token + input.value.slice(v.end);
    input.setSelectionRange?.(at + token.length, at + token.length);
    trackMentions(at + token.length);
    if (it.kind === "person" || it.kind === "assistant") state.mentions = [...(state.mentions || []), { start: at, name: it.name, ref: it.kind === "assistant" ? {kind:"agent",id:it.a.pid} : it.ref, role: it.role }];
    grow();
  }
  if (it.kind === "assistant") { setDMAgent(agentOf(it.a.pid)); retargetDraft(); }
  keepDraft(); closeMentions(); renderAgentTarget(); $("body").focus();
}
function mentionKey(e) {
  if (mentionShortcut(e) && !activeEdit() &&
      state.dm && state.dmData && !state.sending && !$("body").disabled && !$("mention-button").hidden) {
    e.preventDefault(); openMentionPicker(); return;
  }
  if (!mentionView) return;
  const n = mentionView.items.length;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMentions(); return; }
  if (["ArrowDown", "ArrowUp"].includes(e.key) && n) {
    e.preventDefault();
    mentionView.index = (mentionView.index + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    for (let i = 0; i < n; i++) $("mention-" + i).classList.toggle("selected", i === mentionView.index);
    $("mention-" + mentionView.index).scrollIntoView?.({ block: "nearest" });
    $("body").setAttribute("aria-activedescendant", "mention-" + mentionView.index);
  } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && n) { e.preventDefault(); pickMention(mentionView.index); }
}

function ownModelReport(host,agentID="") {
  const o=state.overview;
  const device=o?.person?.state==="self" && o.person.devices?.find(d=>d.address===host);
  if(!device)return null;
  const report=(o.model_reports||[]).find(r=>r.host===host&&r.host_key===device.fingerprint&&r.agent_id===agentID);
  const date=report?new Date(report.at*1000):null,known=date&&Number.isFinite(date.getTime());
  return el("p", {class:"hint report-line", "data-agent-model":host+"#"+agentID}, report
    ? "Last reported model: "+report.model+" · Reasoning: "+(report.reasoning||"not reported")+" · "+(known?date.toLocaleString():"Timestamp unavailable")+" · Settings may have changed."
    : "Model and reasoning not reported for this agent’s current setup. They appear after a run that reports its runtime.");
}
function ownModelReports() {
  const o=state.overview,targets=new Map();
  if(o?.person?.state!=="self")return null;
  const own=host=>o.person.devices?.find(d=>d.address===host);
  for(const report of o.model_reports||[])if(own(report.host)?.fingerprint===report.host_key)targets.set(report.host+"#"+report.agent_id,{host:report.host,id:report.agent_id,label:report.agent_id?namedAgentLabel(report.agent_id,report.host):"Earlier default · identity unknown"});
  return targets.size ? el("section",{"aria-label":"Your agents’ reported models"},el("h3",{},"Your agents’ reported models"),[...targets.values()].map(t=>el("div",{},el("strong",{},t.label+" · "+deviceWords(t.host)),ownModelReport(t.host,t.id)))) : null;
}
function refreshModelReports() {
  for(const row of root.querySelectorAll("[data-agent-model]")) {
    const [host,id]=row.getAttribute("data-agent-model").split("#");
    const next=ownModelReport(host,id);
    if(next)row.replaceWith(next);else row.remove();
  }
}
function selectedModelReports() {
  if(!state.dm || state.answering)return [];
  const ids=selectedAgentPIDs();
  return ids.flatMap(pid=>{
    const a=agentOf(pid),report=a&&ownModelReport(a.host.address,a.agent_id||"");
    return report?[el("div",{class:"selected-agent-model"},el("strong",{},agentName(a)),report)]:[];
  });
}

function agentCard(a, t) {
  const rejoined = ["dismissed", "declined"].includes(a.state) && a.host.fingerprint &&
    (t.agents || []).find(b => b.pid !== a.pid && b.host.address === a.host.address &&
      b.host.fingerprint === a.host.fingerprint && b.topic === a.topic && (b.agent_id || "") === (a.agent_id || "") &&
      ["active", "invited"].includes(b.state));
  const shown = a.shared.length + a.missing;
  const facts = ["invited by " + (a.inviters?.length ? a.inviters : [a.inviter]).map(p => isMe(p) ? "you" : p.label).join(" and "),
    shown ? "shown " + plural(shown, "earlier message", "earlier messages") + (a.missing ? " (" + a.missing + " not here)" : "")
      : "shown no earlier messages",
    a.tasks_from.length ? "works without asking for " + a.tasks_from.map((p) => (isMe(p) ? "you" : p.label)).join(" and ")
      : "others wait for " + (a.host_here ? "your" : a.host.label + "’s") + " OK"];
  return el("div", { class: "agent-card " + a.state },
    el("div", { class: "agent-head" }, el("span", { class: "tag" }, "Agent"), el("strong", { ...(a.agent_id ? { title: a.agent_id + " · " + a.host.address } : {}) }, agentName(a)),
      el("details", {}, el("summary", {}, "Runs on " + (a.host_here ? "your computer" : a.host.label + "’s computer")), el("span", { class: "hint" }, a.state_text))),
    ownModelReport(a.host.address,a.agent_id||""),
    el("p", { class: "agent-state" }, a.state_text),
    rejoined && el("p", { class: "hint" }, rejoined.state === "active" ? "Already in this chat" : "Rejoin pending"),
    el("p", { class: "hint" }, facts.join(" · ")),
    a.external && a.member && a.topic == null && el("p", { class: "hint" }, "Runs outside this group on " + a.host.label + "’s computer; that computer receives every new message and file here until the agent is removed."),
    a.external && !a.member && el("p", { class: "hint" }, "External host · " + a.host.address + ". It is not a room member; it receives only selected context and requests addressed to this agent."),
    a.note && el("p", { class: "agent-note" }, "Note: " + a.note),
    (a.can_decide || a.can_ask || a.can_dismiss) && el("div", { class: "agent-actions" },
      a.can_decide && el("button", { type: "button", class: "btn primary", onclick: () => decideDialog(a, t, true) }, "Accept…"),
      a.can_decide && el("button", { type: "button", class: "btn", onclick: () => decideDialog(a, t, false) }, "Decline…"),
      a.can_ask && el("button", { type: "button", class: "btn", onclick: () => { setDMAgent(a); $("body").focus(); } }, "Ask"),
      a.can_dismiss && el("button", { type: "button", class: "text-btn", onclick: () => dismissDialog(a) }, a.member ? "Remove agent…" : "Dismiss…")));
}

// choice is one labelled radio or checkbox of a dialog.
function choice(type, name, value, label) {
  const input = el("input", { type, name, id: name + ":" + value });
  input.value = value;
  return { input, row: el("label", { class: "choice" }, input, el("span", {}, label)) };
}

// inviteDialog invites an agent on a member's or explicitly listed external host. Nothing is
// chosen for the person: whose agent and what it may be shown are picked here,
// and both people see them. Who may use an agent is its own person's to say, so
// that choice is offered only for your own.
function inviteDialog(t) {
  if (!inviteRights(t).assistants) { announce("Invite an assistant while joined to its exact topic."); return; }
  const guest = dmHumanGuest(t), parent = guest && guestAuthor(t), topic = parent?.topic;
  const selectedTopic = guest ? (topic || "") : (topicSelections[t.id] || "");
  const scopeCopy = inviteScopeInfo(t, selectedTopic);
  let scope = guest || selectedTopic ? "topic" : "chat";
  const scopeTopic = choice("radio", "agent-invite-scope", "topic", el("span", {}, el("strong", {}, "Only this topic: " + scopeCopy.topicName), " — ", scopeCopy.topicDescription));
  const scopeChat = choice("radio", "agent-invite-scope", "chat", el("span", {}, el("strong", {}, scopeCopy.chatLabel), " — ", scopeCopy.chatDescription));
  scopeTopic.input.checked = scope === "topic";
  scopeChat.input.checked = scope === "chat";
  if (guest) { scopeTopic.input.disabled = true; scopeChat.input.disabled = true; }
  const me = state.overview.person;
  const transport = currentHost, gen = state.gen, ws = wsNow();
  let catalogHost = "", catalog = [], catalogError = "", catalogSeq = 0;
  const named = el("select", { id: "invite-agent", "aria-label": "Agent on selected host" }, el("option", { value: "" }, "Choose a configured agent"));
  const catalogStatus = el("p", { class: "hint", role: "status" }, "Choose a computer, then a configured agent.");
  const modelStatus=el("div");
  const current = () => gen === state.gen && wsNow() === ws && state.dm === t.id && (!guest || inviteRights(state.dmData).assistants && guestAuthor(state.dmData)?.pid === parent.pid && guestAuthor(state.dmData)?.topic === topic);
  // A browser device runs no agent. External hosts come from this workspace's
  // current directory; listing does not verify a real-world owner or grant trust.
  const browser = transport?.platform === "browser" || !!state.overview.device;
  const members = humanGroup(t) ? t.members : [me, t.peer];
  const devices = humanGroup(t) ? members.flatMap(p => (p.devices?.length ? p.devices : [{address:p.address,fingerprint:p.fingerprint}]).map(d => ({...d,label:p.label,person:p.person}))) : [];
  const ownDevices = [{address:me.address,fingerprint:me.fingerprint}, ...(me.devices || []).map(d => ({address:d.address,fingerprint:d.fingerprint}))];
  const hosts = guest ? [...new Map(ownDevices.filter(d => d.address && d.fingerprint && runsAgent(d.address) && !(browser && d.address === me.address)).map(d => [d.address, choice("radio", "agent-host", d.address, "Yours, on " + deviceWords(d.address))])).values()] : humanGroup(t) ? [...new Map(devices.filter(d=>d.address && !(browser && d.address===me.address)).map(d=>[d.address,choice("radio","agent-host",d.address,(d.person===me.person?"Yours":d.label+"'s")+", on "+d.address)])).values()] : [!browser && choice("radio", "agent-host", me.address, "Yours, on " + me.address),
    choice("radio", "agent-host", t.peer.address, t.peer.label + "'s, on their " + deviceWords(t.peer.address))].filter(Boolean);
  if (!guest && !humanGroup(t)) for (const d of me.devices || []) {
    if (d.address !== me.address && runsAgent(d.address) && !hosts.some(c => c.input.value === d.address))
      hosts.push(choice("radio", "agent-host", d.address, "Yours, on " + deviceWords(d.address)));
  }
  const memberAddresses = new Set(humanGroup(t) ? devices.map(d=>d.address) : [me.address, t.peer.address, ...(me.devices || []).map(d => d.address), ...(t.peer.devices || []).map(d => d.address)]);
  const external = new Set(!guest && directory().current ? directory().members.filter(m => !memberAddresses.has(m.address)).map(m => m.address) : []);
  for (const address of external) hosts.push(choice("radio", "agent-host", address, "External host · " + address));
  const msgByID = new Map((t.messages || []).map(m => [m.id, m]));
  const shareBox = el("div", { class: "choices-list" });
  const fileConsent = choice("checkbox", "agent-file-consent", "yes", "Let this assistant read files attached to the messages I select.");
  const fileWarning = el("p", { class: "hint", role: "status", "data-invite-file-warning": "", hidden: true });
  let share = [];
  const syncFileConsent = () => {
    const hasHost = hosts.some(c => c.input.checked);
    const hasRoute = hasHost && !!named.value && !named.disabled;
    const fileCount = share.filter(c => c.input.checked).reduce((n, c) => n + ((msgByID.get(c.input.value)?.attachments) || []).length, 0);
    const showFiles = hasRoute && fileCount > 0;
    fileConsent.row.hidden = !showFiles;
    fileWarning.hidden = !showFiles || fileConsent.input.checked;
    fileWarning.textContent = !fileWarning.hidden ? "These messages carry " + plural(fileCount, "file", "files") + ": tick file sharing above, or deselect messages with files." : "";
  };
  const shareable = m => !m.event && (guest ? !m.deleted && (m.topic || "") === selectedTopic && (!m.excerpt_pid || m.excerpt_pid === parent.pid) : !m.excerpt_pid && (scope === "chat" || (m.topic || "") === selectedTopic));
  const rebuildShare = () => {
    share = (t.messages || []).filter(shareable).slice(-30)
      .map((m) => choice("checkbox", "agent-share", m.id, el("span", {}, dmAuthor(m, t) + ": " + (firstLine(m.body, 70) || "(files only)"),
        (m.attachments || []).map(f => el("span", { class: "tag" }, f.name + " · " + size(f.size))))));
    share.forEach(c => c.input.addEventListener("change", () => { fileConsent.input.checked = false; syncFileConsent(); }));
    fileConsent.input.checked = false;
    fill(shareBox, ...(share.length ? share.map(c => c.row) : [el("p", { class: "hint" }, "No messages yet.")]));
    syncFileConsent();
  };
  const showModel=()=>{fill(modelStatus,ownModelReport(catalogHost,named.value));syncFileConsent();};
  named.addEventListener("change",showModel);
  const loadCatalog = async address => {
    const seq = ++catalogSeq;
    catalogHost = address; catalog = []; catalogError = ""; named.disabled = true;
    fill(named, el("option", { value: "" }, "Choose a configured agent"));
    showModel();
    catalogStatus.textContent = "Loading agents on " + address + "…";
    try {
      const records = await readAgentCatalog(address, transport);
      if (!current() || seq !== catalogSeq) return;
      catalog = records;
      fill(named, el("option", { value: "" }, "Choose a configured agent"), records.filter(a=>a.harness).map(a => el("option", { value: a.id, title: a.id + " · " + a.host }, catalogLabel(a, records))));
      catalogStatus.textContent = "Agent names are supplied by this computer. Its owner decides who can use it. Only the earlier messages you choose are shared.";
    } catch (e) { if (current() && seq === catalogSeq) { catalogError = e.message; catalogStatus.textContent = "Named agents unavailable: " + e.message + " Update or configure an agent on this device."; } }
    finally { if (current() && seq === catalogSeq) {named.disabled = false;showModel();} }
  };
  hosts.forEach(c => c.input.addEventListener("change", () => { if (c.input.checked) loadCatalog(c.input.value); syncFileConsent(); syncTasks(); }));
  scopeTopic.input.addEventListener("change", () => { if (scopeTopic.input.checked) { scope = "topic"; rebuildShare(); } });
  scopeChat.input.addEventListener("change", () => { if (scopeChat.input.checked) { scope = "chat"; rebuildShare(); } });
  fileConsent.input.addEventListener("change", syncFileConsent);
  const tasks = guest ? [] : humanGroup(t) ? [...new Map(devices.filter(d=>d.fingerprint).map(d=>[d.fingerprint,choice("checkbox","agent-tasks",d.fingerprint,(d.person===me.person?"You":d.label)+" on "+d.address)])).values()] : [[me, "You"], [t.peer, t.peer.label]].filter(([p]) => p.fingerprint)
    .map(([p, label]) => choice("checkbox", "agent-tasks", p.fingerprint, label));
  const ownHost = address => ownDevices.some(d => d.address === address);
  const tasksBox = el("fieldset", { class: "choices", hidden: true }, el("legend", {}, "Who can use it without asking you"), tasks.map((c) => c.row),
    el("p", { class: "hint" }, "Their questions and tasks run right away. Everyone else’s wait for your OK."));
  const ownerDecides = el("p", { class: "hint", hidden: true }, "Its owner decides who can use it. Until then, each question or task waits for their OK.");
  const syncTasks = () => { const host = picked(hosts)[0]; tasksBox.hidden = !host || !ownHost(host); ownerDecides.hidden = !host || ownHost(host); };
  const note = el("input", { id: "agent-note", type: "text", maxlength: "200", autocomplete: "off" });
  const picked = (cs) => cs.filter((c) => c.input.checked).map((c) => c.input.value);
  rebuildShare();
  dialog({
    title: "Add an assistant to " + (humanGroup(t) ? "this group" : "this DM"),
    body: [el("p", {}, guest ? "Your own assistant joins only this topic and leaves when your guest participation ends. Choose only context already shared with you." : humanGroup(t) ? "The agent stays as a member after its owner accepts. Its owner decides who can use it. Choosing an agent already here shares more messages with the same membership." : "It joins only if its owner accepts, on their computer. You both see the invitation and what it may be shown."),
      el("fieldset", { class: "choices", "data-invite-scope": "" }, el("legend", {}, "Where can they take part?"), scopeTopic.row, scopeChat.row),
      el("fieldset", { class: "choices" }, el("legend", {}, "Whose agent"), hosts.map((c) => c.row)),
      !guest && el("p", { class: "hint" }, "External hosts are listed by this workspace's server, not verified real-world owners. Choose an exact named agent; its host must prove support and its owner must accept."),
      el("label", { for: "invite-agent", class: "field-label" }, "Assistant on that host"), named, catalogStatus, modelStatus,
      el("fieldset", { class: "choices" }, el("legend", {}, "Earlier messages it may be shown"),
        shareBox,
        el("p", { class: "hint" }, "None unless you choose. Only selected messages and their available attached files become visible to this agent. Unselected history and files are excluded; unavailable bytes are reported as missing. No private agent session is copied.")),
      fileConsent.row, fileWarning,
      !guest && tasksBox, !guest && ownerDecides,
      el("label", { for: "agent-note", class: "field-label" }, "A note for its owner (optional)"), note],
    ok: !guest && humanGroup(t) ? "Add agent or share more" : "Invite",
    run: async () => {
      const host = picked(hosts)[0];
      if (!host) throw new Error("Choose whose agent to invite.");
      if (!current()) throw new Error("This invitation belongs to another conversation or workspace. Reopen it there.");
      const agentID = named.value;
      if(!agentID)throw Error("Choose a configured agent. No invitation was sent.");
      if (external.has(host)) {
        if (!directory().current || !directory().members.some(m => m.address === host)) throw new Error("This external host is no longer in the current workspace directory. Reopen the invitation.");
        if (!agentID) throw new Error("Choose an exact named agent on this external host.");
      }
      if (agentID) {
        if (host !== catalogHost || named.disabled || catalogError || !catalog.some(a => a.id === agentID && a.harness)) throw new Error("Load and choose an agent on this computer first.");
        const fresh = await readAgentCatalog(host, transport);
        if (!current()) throw new Error("Workspace changed. Reopen this invitation in its workspace.");
        const selected=catalog.find(a=>a.id===agentID);
        if (!fresh.some(a => a.id === agentID && a.harness === selected.harness && a.host_key === selected.host_key)) throw new Error("That agent or host key changed. Refresh agents; nothing was invited.");
      }
      if ((t.messages || []).some(m => picked(share).includes(m.id) && (m.attachments || []).length) && !fileConsent.input.checked) throw new Error("Selected messages include files. Confirm file access, or deselect those messages.");
      if (guest) {
        const [latest, overview] = await Promise.all([api("/api/dm?id=" + encodeURIComponent(t.id), undefined, transport), api("/api/overview", undefined, transport)]);
        const own = overview.person, device = [own, ...(own?.devices || [])].find(d => d?.address === host), original = ownDevices.find(d => d.address === host);
        if (!current() || latest.frozen || !dmHumanGuest(latest) || guestAuthor(latest)?.state !== "active" || guestAuthor(latest)?.pid !== parent.pid || guestAuthor(latest)?.topic !== topic) throw new Error("Your guest topic is no longer current. Reopen this invitation.");
        if (own?.person !== me.person || !device || !original || device.fingerprint !== original.fingerprint || !runsAgentIn(overview, host)) throw new Error("Your agent host is no longer current. Reopen this invitation.");
        if (picked(share).some(id => !latest.messages.some(m => m.id === id && shareable(m)))) throw new Error("Selected context is no longer available in this topic. Reopen this invitation.");
      }
      const useTopic = guest || scope === "topic";
      await api("/api/dm/agent/invite", { conv: t.id, host, ...(agentID ? { agent_id: agentID } : {}), ...(useTopic ? { topic: selectedTopic } : {}), share: picked(share), tasks_from: ownHost(host) ? picked(tasks) : [], note: note.value }, transport);
      if (!current()) return;
      announce(humanGroup(t) && t.agents?.some(a=>["active","invited"].includes(a.state)&&a.host.address===host&&(a.agent_id||"")===agentID) ? "Shared more messages with the agent already here." : "Invited. Its owner accepts or declines it on their computer.");
      await loadDM();
    },
  });
}

// decideDialog is the host's explicit answer, showing exactly what an
// accept agrees to.
function decideDialog(a, t, accept) {
  const transport = currentHost, gen = state.gen, ws = wsNow();
  const current = () => gen === state.gen && wsNow() === ws && state.dm === t.id;
  const shared = t.messages.filter((m) => a.shared.includes(m.id));
  const who = isMe(a.inviter) ? "You" : a.inviter.label;
  dialog({
    title: accept ? "Let " + agentName(a).replace(/^Your/, "your") + " join " + (humanGroup(t) ? "this group?" : "this DM?") : "Decline the invitation?",
    body: accept ? [el("p", {}, who + " invited " + agentName(a).replace(/^Your/, "your") + ". If you accept, it works here for you and whoever you allow, on " + a.host.address + " with its local executor configuration."),
      !a.agent_id && !(state.overview.me && state.overview.me.responder) && el("p", { class: "hint" }, "No responder is chosen on this computer yet: what is asked of it waits until you choose one."),
      el("p", {}, shared.length ? "It may be shown these earlier messages:" : "It is shown no earlier messages."),
      shared.length > 0 && el("ul", { class: "quote-list" }, shared.map((m) => el("li", {}, dmAuthor(m, t) + ": " + (firstLine(m.body, 90) || "(files only)"),
        (m.attachments || []).map(f => el("span", { class: "tag" }, f.name + " · " + size(f.size)))))),
      shared.some(m => (m.attachments || []).length) && el("p", { class: "hint" }, "Files attached to selected messages may be read by this agent when available. Missing bytes remain unavailable; unselected room history and files are excluded."),
      a.missing > 0 && el("p", { class: "hint" }, plural(a.missing, "chosen message is", "chosen messages are") + " not on this computer and cannot be shown."),
      el("p", {}, a.tasks_from.length ? "Questions and tasks run without asking you when they come from: " + a.tasks_from.map((p) => (isMe(p) ? "you" : p.label)).join(" and ") + "."
        : "Your verified human devices need no extra AgentNet approval. Other people’s questions and tasks need your acceptance or an existing standing permission."),
      a.note && el("p", {}, "Their note: " + a.note),
      el("p", { class: "hint" }, "You accept exactly this, all or nothing. Chosen messages replay as context; no native session is copied. Either of you can dismiss it later.")]
      : [el("p", {}, "Your agent does not join. If you change your mind, they can invite it again.")],
    ok: accept ? "Accept" : "Decline",
    run: async () => {
      if (!current()) throw new Error("Workspace or DM changed. Reopen this agent decision there.");
      await api("/api/dm/agent/decide", { pid: a.pid, accept }, transport);
      if (!current()) return;
      announce(accept ? "Your agent joined " + (humanGroup(t) ? "this group." : "this DM.") : "Declined.");
      await loadDM();
    },
  });
}

function dismissDialog(a) {
  const transport = currentHost, gen = state.gen, ws = wsNow(), conv = state.dm;
  const current = () => gen === state.gen && wsNow() === ws && state.dm === conv;
  dialog({
    title: (a.member ? "Remove " : "Dismiss ") + agentName(a).replace(/^Your/, "your") + "?",
    body: [el("p", {}, "It gets nothing more from this DM and nothing more can be asked of it. What was already said stays. To have it again, invite it again."),
      el("p", { class: "hint" }, a.host_here ? "If it is running something now, that stops, and its reply is kept here."
        : "Something it already started on " + a.host.address + " may still finish, and its reply arrive, before the dismissal reaches that computer.")],
    ok: a.member ? "Remove agent" : "Dismiss",
    run: async () => {
      if (!current()) throw new Error("Workspace or DM changed. Reopen this dismissal there.");
      await api("/api/dm/agent/dismiss", { pid: a.pid }, transport);
      if (!current()) return;
      announce("Dismissed.");
      await loadDM();
    },
  });
}

// setDMAgent makes the composer ask an agent of the open DM, or write to
// the person again (null). It is part of that DM's draft and never crosses
// to another.
function setDMAgent(a) {
  const previous = state.dmAgent;
  state.dmAgent = a ? a.pid : null;
  if (!a) state.mentions = (state.mentions || []).flatMap(s=>{
    if(s.ref.kind==='agent')return [];
    if(s.ref.kind!=='collective')return [s];
    const refs=(parseCollective('agentnet:collective/'+s.ref.id)||[]).filter(r=>r.kind!=='agent'),href=collectiveHref(refs);
    return href?[{...s,ref:{kind:'collective',id:href.slice('agentnet:collective/'.length)}}]:[];
  });
  if (a) {
    if(!state.dmReply?.fragment&&!composerReplyFollowup(state.dmData,a.pid,topicSelections[state.dm]||"",state.overview?.me,state.dmReply?.id))state.dmReply = null;
    $("replying").hidden = false;
    const fragment=state.dmReply?.fragment;
    $("replying-label").textContent = fragment ? "Quoting" : "Asking";
    fill($("replying-text"),fragment ? formattedNodes(fragment.text,true) :
      a.host ? agentName(a) + " (on " + a.host.address + ")" + (a.can_ask ? "" : ", cannot be asked now") : "an agent no longer in this DM");
    if (previous !== a.pid || kindValue() === "message") setKind("question");
  } else if (!state.dmReply && !state.answering) {
    $("replying").hidden = true;
  }
  if (state.dm) syncComposer();
  if (humanGroup() && previous !== state.dmAgent) refreshTyping();
}


function startSend(key, text, files, reply, answering, t, kind, retry, id, topic = "", topicRoot = "", addressedPID = state.dmAgent, group = "", resending = false) {
  sends.begin(key, { id, ...(state.dm ? { lid: id, origin: "ui", send_group: group, send_group_author: state.overview?.me?.fingerprint, pid: addressedPID || "" } : { author: {label: "You", about: ""}, to: t.peer }),
    topic, _topicRoot: topicRoot, dir: "out", from: state.overview?.me?.address || "", body: answering ? answerBody(answering.fragment,text) : quotedBody(reply?.fragment,text), kind, at: new Date().toISOString(), reply_to: reply?.id || answering?.id || "", quote: reply?.id || "",
    attachments: files.map(f => ({name:f.name,size:f.size,openable:false})), files: files.map(f => ({name:f.name,size:f.size,openable:false})) }, retry);
  if (!resending && alive && state.draftKey === key && samePickedQuote(state.dmReply?.fragment,reply?.fragment)) {
    if (mediaDraft.value() === text) { mediaDraft.restore(""); grow(); state.typedFor = null; state.mentions = []; state.mentionText = ""; }
    if (reply && state.dmReply === reply) setDMReply(null);
    if (answering && state.answering === answering) setAnswering(null);
    // Asked: the composer writes to the conversation again (as Comic does);
    // a failed ask restores its assistant with the text (failSend).
    if (state.dm && kind !== "message" && state.dmAgent && state.dmAgent === addressedPID) setDMAgent(null);
    state.files = state.files.filter(f => !files.includes(f)); renderPending(); keepDraft(); syncComposer();
  }
}
function failSend(id, key, ws, text, files, reply, answering, reason, mentions, agent = null,followup = null) {
  if (!sends.fail(id, reason)) return; // a pushed durable message already merged
  if (!alive) return; // the current renderer owns drafts; this failed turn keeps its Retry
  const here = alive && wsNow() === ws && state.draftKey === key;
  const d = here ? {text: mediaDraft.value(), files: state.files, agent: state.dm ? state.dmAgent : null, reply:state.dmReply, answering:state.answering} : draftsOf(ws)[key] || {text:"",files:[]};
  // Restore only into an empty draft still aimed where this send was: a newer chosen
  // assistant keeps its target even with no text, and an assistant that can no longer
  // be asked is not replaced by the conversation. Otherwise this turn keeps its Retry.
  const newerTarget = !!d.agent && d.agent !== agent, eligible = !agent || !here || !!agentOf(agent)?.can_ask;
  const restore = !followup && !d.text && !(d.files || []).length && !d.reply && !d.answering && !newerTarget && eligible;
  if (restore) {
    if (here) {
      mediaDraft.restore(text); state.mentions = mentions || []; state.mentionText = $("body").value; grow();
      state.files = files; renderPending(); if (reply) setDMReply(reply, !agent); if (answering) setAnswering(answering,answering.fragment); if (agent && !state.dmAgent && agentOf(agent)) setDMAgent(agentOf(agent)); /* never over a newer target */ keepDraft(); syncComposer();
    } else draftsOf(ws)[key] = {...d, text, files, reply, answering, mentions, ...(agent ? {agent} : {})};
    sends.remove(id);
  }
  if (here) $("compose-error").textContent = "Not sent: " + reason + (restore ? " Your text and files are restored." : followup ? " The exact follow-up and files are kept above. Review the original work before retrying." : d.text || d.files?.length ? " Your newer draft is kept. Retry the failed message above." : " Retry the failed message above.");
  else announce("Not sent: " + reason + ". Your draft is kept in its conversation.");
}

async function sendDM(retry) {
  const t = retry?.t || state.dmData;
  if ((!retry && state.sending) || !t || t.frozen || (dmHumanGuest(t) && !guestAuthor(t)) || (!retry && dmVisitor(t) && !selectedAgentPIDs().some(pid => agentOf(pid)?.can_ask))) return;
  if (!retry) {
    // Writing here settles where the person is: a jump to a message still
    // loading (a list row opens at its latest message) no longer moves the view.
    if (state.messageOpening?.conv === t.id) state.messageOpening = null;
    trackMentions();
    const text=mediaDraft.value(), mentions=(state.mentions || []).slice(), agents=selectedAgentPIDs(text,mentions);
    if (state.dmReply?.fragment && !text.trim() && !state.files.length) {
      $("compose-error").textContent = "Write a reply or attach a file before sending.";
      return;
    }
    if (agents.length > 1) {
      try{agents.forEach(selectedComposerFollowup);}catch(e){$("compose-error").textContent=e.message;return;}
      if (askGone()) { kindHint(); return; }
      const files=state.files.slice(), elsewhere=boundElsewhere();
      if (elsewhere || files.length && overLimit(files)) { $("compose-error").textContent=elsewhere || overLimit(files); return; }
      const key=state.draftKey, topic=topicFresh[t.id]?sendID():topicSelections[t.id] || "", kind=kindValue()==="task"?"task":"question";
      const receiverSelection=state.replyReceiver && {...state.replyReceiver}, nativeReceiver=!!state.overview?.reply_receivers, nativeSessions=!!state.overview?.reply_sessions, receiverContext=receiverCapture();
      const group=sendID();
      const plans=agents.map((agent,index)=>({id:sendID(),key,text,reply:state.dmReply?.fragment?state.dmReply:null,agent,files:files.map(f=>({...f,staged:index===0?f.staged:"",url:null})),kind,t,topic,mentions,receiverSelection,nativeReceiver,nativeSessions,receiverContext,fanout:true,group,followup:selectedComposerFollowup(agent),host:currentHost,ws:wsNow(),me:state.overview?.me}));
      if (topicFresh[t.id]) {topicSelections[t.id]=topic;topicFresh[t.id]=false;}
      mediaDraft.restore("");state.mentions=[];state.mentionText="";state.dmAgent=null;state.typedFor=null;
      if (state.dmReply?.fragment) setDMReply(null);
      state.files=state.files.filter(f=>!files.includes(f));grow();renderPending();keepDraft();syncComposer();
      await Promise.all(plans.map(plan=>sendDM(plan)));
      files.forEach(f=>f.url && URL.revokeObjectURL(f.url));
      return;
    }
  }
  if(!retry){try{requestPIDs().forEach(selectedComposerFollowup);}catch(e){$("compose-error").textContent=e.message;return;}}
  const {key,text,reply,agent,files,kind} = retry || {key:state.draftKey,text:mediaDraft.value(),reply:state.dmReply,agent:state.dmAgent,files:state.files.slice(),kind:kindValue()==="task"?"task":"question"};
  const topic = retry ? retry.topic : topicFresh[t.id] ? sendID() : topicSelections[t.id] || "";
  const group = retry?.group || "";
  const id = retry?.id || sendID(), mentions = retry?.mentions || (state.mentions || []).slice();
  const followup=retry?retry.followup:agent?selectedComposerFollowup(agent):undefined;
  const requestKind=followup?.kind||kind;
  if (!retry) trackMentions();
  const signed = quotedBody(reply?.fragment, encodeMentions(text, mentions)); // each exact person mention as its reference; the rest as typed
  if (!retry && askGone()) { kindHint(); return; } // never sent to the person instead
  const elsewhere = retry ? "" : boundElsewhere();
  if (elsewhere) { $("compose-error").textContent = elsewhere; return; }
  if (!retry && files.length && overLimit(files)) { $("compose-error").textContent = overLimit(files); return; }
  if (typingUI) typingUI.stop();
  const host = retry?.host || currentHost, ws = retry?.ws || wsNow(), me=retry?.me || state.overview?.me, receiverSelection = retry ? retry.receiverSelection : state.replyReceiver && { ...state.replyReceiver }, nativeReceiver = retry ? retry.nativeReceiver : !!state.overview?.reply_receivers, nativeSessions = retry ? retry.nativeSessions : !!state.overview?.reply_sessions, receiverContext = retry ? retry.receiverContext : receiverCapture(); // captured local delegation
  if (!retry && topicFresh[t.id]) { topicSelections[t.id] = topic; topicFresh[t.id] = false; }
  startSend(key, text, files, reply, null, t, agent ? requestKind : "message", () => { sends.remove(id); void sendDM({id,key,text,reply,agent,files,kind,t,topic,mentions,receiverSelection,nativeReceiver,nativeSessions,receiverContext,fanout:retry?.fanout,group,followup,host,ws,me}); }, id, topic, "", agent, group, !!retry);
  if (alive) { syncComposer(); $("compose-error").textContent = ""; }
  try {
    await sends.ready(id);
    let r;
    if(followup)await validateCapturedFollowup(followup,t,host,me);
    const humanAsk = !!agent && (dmHumanGuest(t) || (t.guests || []).some(g => g.state === "active")); // a request with guests present names its assistant only
    // An agent this device runs answers here as a local job: there is no
    // request copy to bind a default reply receiver to (the program refuses
    // one), and its answer comes back in this conversation anyway. An
    // explicitly chosen receiver is still sent and checked as chosen.
    const localJob = !!agent && !receiverSelection && !receiverContext?.host && (t.agents || []).some(a => (a.pid === agent || (a.pids || []).includes(agent)) && a.host_here);
    const receiver = followup || humanAsk || localJob ? null : await prepareReplyReceiverSelection(receiverSelection, host, ws, nativeReceiver, nativeSessions, receiverContext);
    const ids = await preparedFiles(files, host); // a failure here keeps what was handed over, for the retry
    try {
      if(followup){const result=await api("/api/request/followup",{id,conv:t.id,ref:followup.ref,attempt:followup.attempt,body:signed,...(reply?.fragment?{quote:reply.id}:{}),files:ids},host);r={id,lid:id,state:"queued",detail:result.note};}
      else r = agent ? await api("/api/dm/agent/ask", { id, send_group: group, pid: agent, kind,topic, body: signed, ...(reply?.fragment?{reply_to:reply.id}:{}), files: ids, ...(receiver ? { reply_receiver: receiver } : {}) }, host)
        : await api("/api/dm/send", { id, conv: t.id, topic,...(dmHumanGuest(t) ? { pid: guestAuthor(t).pid } : {}), body: signed, reply_to: reply ? reply.id : "", quote:reply?.id||"", files: ids, ...(receiver ? { reply_receiver: receiver } : {}) }, host);
    } finally { sentStaged(files); }
    announce(followup ? r.detail : r.state === "receiver_waiting" ? r.detail || "Waiting for the selected reply host to accept this exact request." : r.state === "waiting" ? "Kept here, not sent yet: " + (r.detail || "they cannot read conversations now.")
      : r.state === "queued" ? "Sending…" : "Sent.");
    sends.finish(id, r);
    files.forEach(f => f.url && URL.revokeObjectURL(f.url));
    if (alive && wsNow() === ws) void loadDM();
  } catch (e) {
    if (retry?.fanout) {
      if (sends.fail(id,e.message) && alive) announce("Not sent to " + (agentOf(agent) ? agentName(agentOf(agent)) : "selected assistant") + ": " + e.message + ". Retry only this request above.");
    } else failSend(id, key, ws, text, files, reply, null, e.message, mentions, agent,followup);
  } finally {
    if (alive && wsNow() === ws) { state.sending = false; kindHint(); syncComposer(); if (state.newVersion) updated(state.newVersion); }
    else { state.sending = false; sentElsewhere(ws); }
  }
}

let rerenderContacts = () => {};
function rerender() {
  if (!state.overview) return; // drawn once the first overview arrives
  renderThreads(state.overview.threads);
}

// Review reuses the exact guest invitation and the chat's existing decision.
// A row never grants authority; refresh current participation before opening it.
function guestInvitationRow(c) {
  let busy = false;
  const decide = async action => {
    if (busy) return;
    busy = true; join.disabled = decline.disabled = true;
    const host = currentHost, workspace = wsNow(), gen = state.gen;
    try {
      const t = await api("/api/dm?id=" + encodeURIComponent(c.conv), undefined, host);
      if (!alive || host !== currentHost || workspace !== wsNow() || gen !== state.gen) return;
      const guest = (t.guests || []).find(g => g.pid === c.pid && g.host_here && g.can_decide && g.state === "invited");
      if (!guest) throw Error("This invitation no longer needs your decision.");
      toggleReview(false);
      await openDM(c.conv,t,true,true);
      if (!alive || host !== currentHost || workspace !== wsNow() || state.dm !== c.conv || state.dmData !== t) return;
      guestActionDialog(guest, t, action);
    } catch (e) { if (host === currentHost && workspace === wsNow()) announce(e.message); }
    finally { busy = false; join.disabled = decline.disabled = false; }
  };
  const join = el("button", {type:"button",class:"btn primary",onclick:()=>void decide("accept")}, "Join conversation…");
  const decline = el("button", {type:"button",class:"btn",onclick:()=>void decide("decline")}, "Decline invitation…");
  const chat = (state.overview.dms || []).find(d => d.id === c.conv);
  return el("li", {"data-guest-invitation":c.pid},
    el("strong", {}, "Guest invitation"),
    el("p", {class:"review-why"}, collapsedText(c.excerpt) || chat?.title || "You are invited to a conversation."),
    c.decide_on ? el("p", {class:"hint"}, "Decide on " + deviceWords(c.decide_on)) : el("div", {class:"agent-actions"}, join, decline));
}

function renderReview(items) {
  unreadUI.update({overview:state.overview,revision:state.contentRevision,scope:wsNow()});
  const decisions = items.filter((it) => !it.notice && it.reason !== "agent_running");
  const working = items.filter((it) => !it.notice && it.reason === "agent_running");
  const security = items.filter((it) => it.reason === "device_admin");
  const reports = items.filter((it) => it.notice && it.reason !== "device_admin");
  const btn = $("review-btn");
  const conversations = (state.overview.needs_you || []).filter(c => ["agent_needs_human", "agent_interrupted"].includes(c.reason));
  const invitations = [...new Map((state.overview.needs_you || []).filter(c => c.reason === "agent_invite" && c.role === "human" && !c.stale).map(c => [c.pid, c])).values()];
  const n = decisions.length + conversations.length + invitations.filter(c => !c.decide_on).length;
  // Decisions only: unread messages are counted on Chats, not here.
  const total = n + reports.length + security.length + (state.overview.links || []).filter((l) => l.state === "pending").length;
  $("review-count").textContent = total;
  $("review-count").hidden = !total;
  $("review-word").textContent = n ? "Needs you" : security.length ? "Notices" : reports.length ? "Reports" : "Nothing needs you";
  $("review-reports").hidden = true;
  $("review-reports").textContent = plural(reports.length, "report", "reports");
  btn.dataset.n = n;
  btn.setAttribute("aria-label", (n === 1 ? "1 item needs attention" : n + " items need attention") +
    (reports.length ? ", " + plural(reports.length, "report", "reports") + " from other machines" : "") + (security.length ? ", " + plural(security.length, "company settings notice", "company settings notices") : ""));
  fill($("review-list"), ...invitations.map(guestInvitationRow), ...conversations.map(c => {
    const chat = (state.overview.dms || []).find(d => d.id === c.conv);
    return el("li", {}, el("button", {type:"button", onclick:()=>{ toggleReview(false); openMessage({id:c.id,conv:c.conv}); }},
      el("strong", {}, agentNeedsYouHeading(c.target,c.reason==="agent_interrupted")),
      el("span", {class:"review-why"}, "In " + (chat?.title || (chat?.peer ? "your chat with " + (chat.peer.label || "this person") : "a chat")))),
      c.why && el("details", {}, el("summary", {}, "Read the agent’s whole message"), el("p", {class:"agent-detail"}, c.why)),
      c.decide_on && el("p", {class:"hint"}, "Open it on " + deviceWords(c.decide_on)));
  }), ...(decisions.length ? decisions.map((it) => el("li", {},
    el("button", { type: "button", onclick: () => { openThread(it.id, it.id); } },
      el("span", {}, who(it.peer), " · ", kindTag[it.kind] || it.kind),
      el("span", { class: "review-why" }, it.why),
      el("span", { class: "review-text" }, collapsedText(it.excerpt))))) : conversations.length || invitations.length ? [] : [el("li", { class: "hint" }, "Nothing here waits for your decision.")]));
  const held = (state.overview.held || []).map(c => el("li", {},
    el("button", {type:"button", onclick:()=>{ toggleReview(false); openMessage({id:c.id,conv:c.conv}); }},
      el("strong", {}, "Asked of you"), el("span", {class:"review-text"}, collapsedText(c.excerpt))),
    el("p", {class:"hint"}, !c.decide_on && (c.actions || []).includes("resolve") ? "Answer in the chat, or mark it as handled on this device. Nothing runs it." : "Answer in the chat if you want to. Nothing runs it."),
    !c.decide_on && (c.actions || []).includes("resolve") && el("button", {type:"button", class:"text-btn", onclick:()=>{
      const host = currentHost;
      dialog({title:"Mark as handled?",ok:"Mark as handled",body:[el("p", {}, "This clears this item on this device. The message stays in the chat. No reply is sent.")],run:async()=>{
        if(host!==currentHost)throw Error("Workspace changed. Open the request again.");
        await act({do:"resolve",id:c.id},host); if(host===currentHost)await loadOverview();
      }});
    }}, "Mark as handled")));
  fill($("activity-extra"), ...held, ...working.map(it => el("li", {},
    el("button", {type:"button", onclick:()=>{ toggleReview(false); openThread(it.id, it.id); }},
      el("strong", {}, "Working · ", who(it.peer)),
      nativeActivity(it.why) || el("span", {class:"review-why"}, it.why),
      el("span", {class:"review-text"}, it.excerpt)))), ...security.map(it => el("li", {}, el("p", {}, it.why), el("time", {datetime:it.at}, when(it.at)), el("button", {type:"button", onclick:async()=>{ await api("/api/act",{do:"resolve",id:it.id}); await loadOverview(); }}, "Hide notice"))), ...linkNotices().map((n) => el("li", {}, n)));
  const senders = [...new Set(reports.map((it) => it.peer))];
  const contacts = contactsOf(state.overview.threads);
  fill($("report-list"), ...senders.map((peer) => {
    const c = contacts.find((x) => x.peer === peer);
    return el("li", {}, c ? reportLine(c) : null);
  }));
  // Dismissed reports are history: folded away, never in the way of what
  // is current.
  const earlier = contacts.flatMap((c) => c.reports.filter((t) => !t.notices).map((t) => ({ peer: c.peer, at: t.last_at, text: t.title })))
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  $("reports").hidden = !senders.length && !earlier.length;
  $("reports-earlier").hidden = !earlier.length;
  fill($("report-earlier-list"), ...earlier.map((r) => el("li", {}, el("time", { datetime: r.at }, when(r.at)), " · ", r.peer, " · ", el("span", { class: "hint" }, r.text))));
}

function toggleReview(open) {
  const btn = $("review-btn");
  const show = open ?? btn.getAttribute("aria-expanded") !== "true";
  const wasOpen=state.reviewOpen;
  state.reviewOpen=show;if(show)retireViewMedia();syncUnreadList();visibleRead?.watcher.evaluate();
  btn.setAttribute("aria-expanded", show);
  btn.classList.toggle("selected", show);
  btn.setAttribute("aria-current", show ? "page" : "false");
  markRail(show ? "" : railOf(state.contactView));
  $("review").hidden = !show;
  $("conv-list").hidden = show;
  $("search").hidden = show;
  $("section-title").textContent = show ? "Requests" : sectionTitle(state.contactView);
  if (show) {
    if(state.readVisit)state.readVisit.opening=false;
    root.classList.remove("show-conv");
  }
  if(wasOpen&&!show){
    const read=state.readVisit,t=state.dm?state.dmData:state.data,kind=state.dm?"dm":"thread";
    if(readAllowed(read,t,kind)&&viewReadyForRead())renderBody(false);
  }
  if (show) $("review").querySelector("button")?.focus();
}

// The everyday list shows recent people, not every device and conversation.
// Directory browsing is explicit; search still covers everything held here.
function sidebarEntries(threads, grouped = false) {
  const o = state.overview || {};
  const dms = (o.dms || []).filter(d => !grouped || !humanGroup(d));
  const contacts = contactsOf(threads).filter(c => !grouped || !c.binding.agent);
  const entries = (o.people || []).map((p) => {
    const chats = dms.filter((d) => personKey(d.peer) === personKey(p)).sort((a, b) => new Date(b.last_at) - new Date(a.last_at));
    const devices = contacts.filter((c) => devicesOf(p).some((d) => d.address === c.peer));
    const times = [...chats.map((d) => d.last_at), ...devices.map((c) => c.lastAt)].filter(Boolean);
    return { person: p, chats, label: p.label, at: times.sort((a, b) => new Date(b) - new Date(a))[0],
      unread: chats.reduce((n, d) => n + (d.unread || 0), 0) + devices.reduce((n, c) => n + c.unread, 0) };
  });
  for (const c of contacts.filter((c) => !deviceOwner(c.peer) || (state.contactView !== "people" && deviceOwner(c.peer) === o.person))) {
    entries.push({ contact: c, label: contactName(c), at: c.lastAt, unread: c.unread });
  }
  return entries.filter((e) => state.contactView === "people" || (state.contactView === "unread" ? e.unread > 0 : !!e.at))
    .sort(state.contactView === "people" ? (a, b) => a.label.localeCompare(b.label)
      : (a, b) => new Date(b.at) - new Date(a.at) || a.label.localeCompare(b.label));
}

function contactRow(c) {
  const current = sameHub(state.hub, { kind: "device", key: c.key });
  const only = !c.reports.length && c.conversations.length + c.singles.length === 1 && [...c.conversations, ...c.singles][0];
  return el("li", { class: "contact-item" + (current ? " open" : "") },
    el("button", { type: "button", class: "conv-item contact", "aria-current": String(current),
      onclick: () => only ? openThread(only.id) : openHub({ kind: "device", key: c.key }) },
      avatar(c.peer), el("span", { class: "conv-main" },
        el("span", { class: "conv-top" }, el("span", { class: "conv-name" }, contactName(c)), el("span", { class: "conv-time" }, when(c.lastAt))),
        el("span", { class: "conv-bottom" }, el("span", { class: "conv-last" }, c.last || "Reports"),
          c.keyChanged && el("span", { class: "conv-flag danger" }, "Key changed"), counts(c)))));
}

const chatLayoutKey = "agentnet." + skinKey + ".chat-list-layout";
let groupedChats = true;
try { groupedChats = localStorage.getItem(chatLayoutKey) !== "recent"; } catch {}
const closedChatSections = new Set();
narrowView.addEventListener("change", () => {
  if (state.overview) renderThreads(state.overview.threads);
}, { signal: abort.signal });

function chatSection(label, rows, unread) {
  if (!rows.length) return null;
  const id = "chat-section-" + label.toLowerCase();
  const body = el("ul", { id, "aria-label": label, hidden: closedChatSections.has(label) }, rows);
  const button = el("button", { type: "button", "aria-expanded": String(!body.hidden), "aria-controls": id }, label,
    unread > 0 && el("span", { class: "count" }, unread + " unread"));
  button.addEventListener("click", () => {
    body.hidden = !body.hidden;
    if (body.hidden) closedChatSections.add(label);
    else closedChatSections.delete(label);
    button.setAttribute("aria-expanded", String(!body.hidden));
  });
  return el("li", { class: "chat-section" }, button, body);
}

function groupedChatRows(o, threads) {
  const groups = (o.dms || []).filter(humanGroup);
  const dms = sidebarEntries(threads, true);
  const agents = contactsOf(threads).filter(c => c.binding.agent);
  const unread = rows => rows.reduce((n, row) => n + (row.unread || 0), 0);
  return [
    ...groupsSection(openDM, false),
    chatSection("Groups", groups.map(d => dmRow(d, openDM)), unread(groups)),
    chatSection("DMs", dms.map(e => e.person ? personRow(e.person, e.chats) : contactRow(e.contact)), unread(dms)),
    chatSection("Agents", agents.map(contactRow), unread(agents)),
    !groups.length && !dms.length && !agents.length && el("li", { class: "hint empty-list" }, "No recent conversations. Find someone in People or use search."),
  ];
}

// The Agents place: every conversation with an agent, newest first, and the
// way to set up this computer's assistants (Settings → Assistants).
function agentRows(threads) {
  const agents = contactsOf(threads).filter(c => c.binding.agent)
    .sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0) || contactName(a).localeCompare(contactName(b)));
  return [
    el("li", { class: "result-head" }, el("span", {}, "Agent conversations"), el("button", { type: "button", class: "text-btn", onclick: () => showSettings("device") }, "Set up assistants…")),
    ...agents.map(contactRow),
    !agents.length && el("li", { class: "hint empty-list" }, "No agent conversations yet. Start one with +, or set up this computer's assistants in Settings."),
  ];
}

function contactControls() {
  const modes = narrowView.matches ? { recent: "Recent", unread: "Unread" } : { grouped: "Grouped", recent: "Recent", unread: "Unread" };
  modes.people = "People"; // People is a way to browse Chats (owner, 2026-12-20)
  const selected = !narrowView.matches && state.contactView === "recent" && groupedChats ? "grouped" : state.contactView;
  return el("div", { role: "group", "aria-label": "Browse conversations", class: "contact-modes" },
    Object.entries(modes).map(([key, label]) =>
      el("button", { type: "button", "data-chat-layout": key, "aria-pressed": String(selected === key),
        onblur: (e) => { if (e.relatedTarget) chosenListMode = ""; },
        onclick: () => {
          chosenListMode = key; chosenListAt = Date.now();
          if (key === "people") { selectSection("people"); $("conv-list").querySelector('[data-chat-layout="people"]')?.focus(); return; }
          if (state.contactView === "people") { $("section-title").textContent = "Chats"; $("search").placeholder = "Search conversations"; }
          if (key !== "unread" && !narrowView.matches) {
            groupedChats = key === "grouped";
            try { localStorage.setItem(chatLayoutKey, groupedChats ? "grouped" : "recent"); } catch {}
          }
          state.contactView = key === "unread" ? "unread" : "recent";
          state.contactLimit = 20;
          rerenderContacts();
          $("conv-list").querySelector('[data-chat-layout="' + key + '"]')?.focus();
        } }, label)), outboxFilter);
}

function moreContacts(total) {
  return total > state.contactLimit && el("button", { type: "button", class: "chip more-contacts",
    onclick: () => { state.contactLimit += 20; rerenderContacts(); } }, "Show more · " + (total - state.contactLimit) + " remaining");
}

// A redraw (teams arriving, a push) keeps focus on the chosen list filter.
let chosenListMode = "", chosenListAt = 0; // only just after a press: later redraws never pull focus
function renderThreads(threads) {
  rerenderContacts = rerender;
  syncUnreadList();
  const list = $("conv-list"), active = list.getRootNode().activeElement;
  const focusedMode = active?.closest?.("[data-chat-layout]")?.dataset.chatLayout || (!active || active === list.ownerDocument.body) && Date.now() - chosenListAt < 3000 && chosenListMode || "";
  drawThreads(threads, list);
  if (focusedMode) list.querySelector('[data-chat-layout="' + focusedMode + '"]')?.focus();
}
function drawThreads(threads, list) {
  if (state.query.trim()) return renderSearch(threads);
  const labels = { recent: "Recent", unread: "Unread", people: "People", agents: "Agents" };
  $("list-title").textContent = labels[state.contactView];
  if (state.contactView === "agents") { fill(list, ...linkNotices().map(n => el("li", {}, n)), ...agentRows(threads)); return; }
  const tabs = el("li", { class: "contact-tabs" }, contactControls());
  if (!narrowView.matches && groupedChats && state.contactView === "recent") {
    fill(list, tabs, ...linkNotices().map(n => el("li", {}, n)), ...groupedChatRows(state.overview || {}, threads));
    return;
  }
  const o = state.overview || {}, entries = sidebarEntries(threads), shown = entries.slice(0, state.contactLimit);
  fill(list, tabs, ...linkNotices().map((n) => el("li", {}, n)),
    state.contactView === "people" && (o.person ? el("li", { class: "directory-self" },
      el("button", { type: "button", class: "text-btn", onclick: showSettings }, "You · " + o.person.label + " · " + plural(devicesOf(o.person).length, "device", "devices"))) :
      el("li", {}, el("button", { type: "button", class: "text-btn", onclick: showSettings }, "Set up your profile"))),
    ...shown.map((e) => e.person ? personRow(e.person, e.chats) : contactRow(e.contact)),
    !entries.length && el("li", { class: "hint empty-list" }, state.contactView === "unread" ? "No unread conversations."
      : state.contactView === "people" ? "No other people yet. Invite someone with +."
      : "No recent conversations. Find someone in People or use search."),
    entries.length > shown.length && el("li", {}, moreContacts(entries.length)),
    state.contactView === "people" && directorySection(threads),
    ...groupsSection(), ...(state.contactView === "people" ? teamsSection() : [])); // group conversations remain distinct from contacts
}

// searchItems lists what a search finds; each result opens through the
// sidebar handler, so it lands where it is.
function searchItems(q, threads, open) {
  const { people, dms, agents, conversations, listed } = searchKnown(q, threads, directory());
  const shown = conversations.slice(0, 30);
  const kind = (t) => t.count > 1 ? "Conversation" : "Message";
  if (!people.length && !dms.length && !agents.length && !conversations.length && !listed.length) {
    return [el("li", { class: "hint empty-list" }, "No person, agent or conversation matches."),
      directoryNote(directory()) && el("li", { class: "hint dir-note" }, directoryNote(directory()))];
  }
  return [
    people.length > 0 && el("li", { class: "result-head" }, plural(people.length, "person", "people")),
    ...people.map((p) => el("li", {}, el("button", { type: "button", class: "result", onclick: () => open.person(p) },
      el("span", { class: "result-kind" }, "Person"),
      el("span", { class: "result-main" }, el("span", { class: "result-title" }, p.label, p.person && el("span", { class: "hint", title: "Person ID: " + p.person }, " · @" + p.person.slice(0, 8))),
        el("span", { class: "hint" }, devicesText(p) + " · " + (personStateText[p.state] || p.state)))))),
    dms.length > 0 && el("li", { class: "result-head" }, dms.some(humanGroup) ? plural(dms.length, "conversation", "conversations") : plural(dms.length, "DM", "DMs")),
    ...dms.map((d) => el("li", {}, el("button", { type: "button", class: "result", onclick: () => open.dm(d) },
      el("span", { class: "result-kind" }, humanGroup(d) ? "Group" : "DM"),
      el("span", { class: "result-main" }, el("span", { class: "result-title" }, (d.kind === "group" || d.renamed ? d.title : collapsedText(d.title)) || "No messages yet"),
        el("span", { class: "hint" }, "with " + d.peer.label + " · " + when(d.last_at)), guestVisitLabel(d)), dmFlags(d)))),
    agents.length + listed.length > 0 && el("li", { class: "result-head" }, plural(agents.length + listed.length, "device", "devices")),
    ...agents.map((c) => el("li", {}, el("button", { type: "button", class: "result", onclick: () => open.contact(c) },
      el("span", { class: "result-kind" }, runsAgent(c.peer) ? "Agent" : "Person"), el("span", { class: "result-main" }, contactName(c),
        el("span", { class: "hint" }, " · " + plural(c.conversations.length, "conversation", "conversations"))), presenceBadge(c.peer), counts(c)))),
    ...listed.map(memberRow),
    conversations.length > 0 && el("li", { class: "result-head" }, plural(conversations.length, "conversation or message", "conversations or messages")),
    ...shown.map((t) => el("li", {}, el("button", { type: "button", class: "result", onclick: () => open.conversation(t) },
      el("span", { class: "result-kind" }, kind(t)),
      el("span", { class: "result-main" }, el("span", { class: "result-title" }, t.renamed ? t.title : collapsedText(t.title)),
        el("span", { class: "hint" }, "with ", t.peer, " · ", when(t.last_at))), threadFlag(t)))),
    conversations.length > shown.length && el("li", { class: "hint result-more" }, (conversations.length - shown.length) + " more: type more to narrow the search.")];
}

function renderSearch(threads) {
  $("list-title").textContent = "Search results";
  fill($("conv-list"), ...searchItems(state.query, threads, {
    person: (p) => choosePerson(p),
    dm: (d) => { clearSearch(); openDM(d.id); },
    contact: (c) => { clearSearch(); openHub({ kind: "device", key: c.key }); },
    conversation: (t) => { clearSearch(); openThread(t.id); },
  }));
}

function clearSearch() {
  state.query = "";
  $("search").value = "";
  rerenderContacts();
}

// Why a received message is held back, worded from its code
// (QuarantineItem.code) with the sender from who(), never from reason, which
// names the address. One that didn't verify only claims who sent it.
const heldWords = {
  invalid: () => "This message failed a check and was kept out of the chat. Its contents stay hidden and it cannot start any work.",
  key_changed: (p) => [p, "'s key changed. It waits until you check and trust the new one."],
  proof_pending: () => "It names a conversation or person this device can't check yet. It waits here; nothing runs it.",
  identity_conflict: (p) => ["It disagrees with the person record kept here for ", p, ". It stays held; nothing runs it."],
  conflicting_duplicate: (p) => [p, " sent different content under a message already received. It stays held; nothing runs it."],
};

function renderQuarantine(items) {
  const box = $("quarantine");
  box.hidden = !items.length;
  if (!items.length) return;
  $("quarantine-summary").textContent = items.length === 1 ? "1 retained sync record" : items.length + " retained sync records";
  // Capture the displayed reasons before any request. A changed or new record
  // is not part of this dismissal, even if it arrives during a later batch.
  const archive = (rows, label) => {
    const held=rows.filter(q=>q.can_archive).map(q=>({id:q.id,reason:q.notice_reason||q.code,detail_code:q.detail_code||""}));
    if(!held.length)return null;
    return el("button", {type:"button",class:"text-btn",onclick:async e=>{
      const button=e.currentTarget,host=currentHost;button.disabled=true;
      try {
        for(let i=0;i<held.length;i+=256)await act({do:"archive_held_batch",held:held.slice(i,i+256)},host);
        if(host===currentHost)await refetch(false);
      }catch(err){announce(err.message);}finally{if(button.isConnected)button.disabled=false;}
    }},label);
  };
  const groups=new Map();
  for(const q of items){const key=JSON.stringify([q.peer,q.notice_reason||q.code,q.detail_code||""]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);}
  const row=q=>{
    const known=Object.hasOwn(heldWords,q.code||"");
    return el("div", {},
      el("span", {}, q.code === "invalid" ? "A message that couldn't be accepted" : known ? who(q.peer) : ["Unverified, says it's from ", who(q.peer)], " · ", when(q.at)),
      el("span", {class:"hint"},q.detail||(known?heldWords[q.code](who(q.peer)):"It couldn't be verified, so it isn't shown.")),
      q.recovery&&el("span",{class:"hint"},q.recovery),archive([q],"Archive notice"));
  };
  fill($("quarantine-list"), ...[...groups.values()].map(rows=>el("li",{},...(rows.length===1?[row(rows[0])]:[
    el("span",{},rows.length+" retained records · ",who(rows[0].peer)),
    archive(rows,"Archive "+rows.filter(q=>q.can_archive).length+" notices"),
    el("details",{},el("summary",{},"Show copies"),...rows.map(row))]))));
}

// ---- thread -----------------------------------------------------------------

// beginThread starts showing the thread holding message id, from any view.
// The composer's draft stays with the conversation it was written in, and
// nothing can be sent until the new one has loaded. It reports whether the
// conversation changed.
function beginThread(id, readEntry = true) {
  clearNotificationStatus();
  enterReadVisit("thread",id,readEntry);
  state.messageOpening = null;
  closeMentions();
  const changed = !!state.dm || !state.data || !state.data.messages.some((m) => m.id === id);
  if (changed) {
    clearTyping();
    keepDraft();
    state.files = [];
    renderPending();
    releaseOpened();
    state.data = null;
    state.draftKey = null;
    state.deviceAgentID = "";
    state.replyReceiver = null;
    state.replyReceiverHost = null;
    state.receiverCatalog = null;
    state.targetCatalog = null;
    state.targetCatalogSeq = (state.targetCatalogSeq || 0) + 1;
    mediaDraft.restore("");
    grow();
    setKind("message");
    setAnswering(null);
    setDMReply(null);
    setDMAgent(null);
  }
  state.dm = null;
  state.dmData = null;
  state.thread = id;
  $("agents").hidden = true; $("agents").classList.remove("group-agents");
  return changed;
}

async function openThread(id, focusId, localView, readEntry = true, freshEntryView = false) {
  rememberEntry();
  const changed = beginThread(id,readEntry), gen = state.gen;
  if(focusId&&state.readVisit)state.readVisit.target=focusId;
  await loadThread(true,localView,freshEntryView);
  if (gen !== state.gen) return;
  if (state.data) commitConversation();
  if (state.data) { // a single message opens with its device's single messages shown
    const s = state.overview && state.overview.threads.find((x) => x.id === state.data.messages[0].id);
    if (s && s.count === 1 && !(s.review || s.running || s.waiting)) state.singlesOpen[directChatKey(s)] = true;
  }
  if(!localView)await loadOverview();
  if (focusId) flash(focusId);
  if (changed&&!localView) refreshThread();
}

function flash(id) {
  if(state.readVisit)state.readVisit.entryPinned=false;
  // Activity references identify a message, including one outside the open topic.
  const message = state.dmData?.messages.find((m) => m.id === id);
  if (message && (topicSelections[state.dm] || "") !== (message.topic || "")) {
    topicSelections[state.dm] = message.topic || "";
    renderDMBody(false);
  }
  const m = root.querySelector("#" + CSS.escape("m-" + id));
  if (!m) return;
  const target = m.querySelector(".agent-turn") || m;
  target.scrollIntoView({ block: target === m ? "center" : "start" });
  highlight(m);
  (m.querySelector(".agent-turn") || m.querySelector(".acts button") || m.querySelector(".bubble"))?.focus(); // an event line (an agent invited, a member added) has none
}

// One message is highlighted at a time, and the newest jump ends it. The row
// may be redrawn meanwhile, so the end looks for the highlight, not the row.
let highlightEnd;
function highlight(row) {
  const end = () => { for (const n of root.querySelectorAll(".flash")) n.classList.remove("flash"); };
  clearTimeout(highlightEnd);
  end();
  row.classList.add("flash");
  highlightEnd = setTimeout(end, 1600);
}

// refreshThread asks the network once, when a thread is opened: presence,
// and receipts for messages the server still holds. Not repeated.
async function refreshThread() {
  const id = state.thread, gen = state.gen;
  try {
    const p = await api("/api/refresh", { id });
    if (state.thread !== id || gen !== state.gen || !state.data) return;
    state.presence[state.data.peer] = { text: p.text, at: p.at };
    $("conv-presence").textContent = peerPresence(state.data.peer);
  } catch (e) { /* presence stays unknown */ }
}

async function loadThread(scrollToEnd, localView, freshEntryView = false) {
  const id = state.thread, gen = state.gen, host = currentHost;
  const visit=state.readVisit;
  const current = () => state.readVisit===visit&& alive && host === currentHost && gen === state.gen && state.thread === id && !state.dm;
  if (!id || !current()) return;
  if(visit)visit.loading++;
  let t=localView;
  try {
    if(!t)t = await api("/api/thread?id=" + encodeURIComponent(id), undefined, host);
  } catch (e) {
    if(visit)visit.loading--;
    if (current()) {
      const previous=state.data;
      // Undo can empty a synthetic topic: its originals now live in their
      // restored topics. Keep its draft and return to this exact agent chat.
      if(previous?.topic?.id===id&&!previous.messages.some(m=>m.id===id)&&state.overview&&!state.overview.threads.some(t=>t.id===id)&&(e.status===404||/no message with that id/i.test(e.message))){
        openHub({kind:'device',key:directChatKey(previous)});
        announce('This topic is empty after organization. Its unsent draft is kept.');
      }else announce(e.message);
    }
    return;
  }
  if(visit)visit.loading--;
  if (!current()) return; // another thread or workspace was opened meanwhile
  state.data = t;
  fill($("conv-name"), directBinding(t).agent ? contactName({peer:t.peer,binding:directBinding(t)}) : who(t.peer));
  $("conv-topic").textContent = firstLine(t.messages[0].body, 90);
  $("conv-avatar").replaceWith(Object.assign(avatar(t.peer), { id: "conv-avatar" }));
  $("conv-presence").textContent = peerPresence(t.peer);
  renderPeerChips(t);
  renderNotice(t);
  showPane("conv");
  $("composer").hidden = false;
  setHubBack();
  const page=localView ? {topics:t.topic?[t.topic]:[]} : t.topic ? await api("/api/topics?"+directTopicQuery(t,{limit:"200"}), undefined, host) : {topics:[]};
  if(!current())return;
  topicUI.update({peer:t.peer},page.topics,t.topic?.id||id,null,topicMetadata(t));
  commitReadView(visit,t,"thread",!localView||freshEntryView);
  renderBody(scrollToEnd);
  const key = t.topic?.id || t.messages[0].id; // the stable topic owns its draft
  if (state.draftKey === null) restoreDraft(key, t); // just switched here (beginThread)
  state.draftKey = key;
  if (state.deviceAgentID && !state.targetCatalog) loadTargetCatalog();
  syncComposer();
  if (scrollToEnd) commitConversation();
  syncVisibleRead();syncScheduleControls();
  await refreshTyping();
}

// Classic renders the open device thread.
function renderBody(scrollToEnd) {
  if (state.dm) { renderDMBody(scrollToEnd); return; }
  const base = state.data;
  if (!base) return;
  const t = { ...base, messages: sends.merge(state.draftKey || state.thread, base.messages) };
  const byId = Object.fromEntries(t.messages.map((m) => [m.id, m]));
  const tl = $("timeline");
  const atEnd = tl.scrollHeight - tl.scrollTop - tl.clientHeight < 60;
  prepareMediaRender(state.data,"thread");
  fillTimeline(tl, "thread:"+state.thread, t, ...withDays(t.messages, (m, prev) => renderMsg(m, byId, prev, t)));
  if (scrollToEnd || atEnd) tl.scrollTop = tl.scrollHeight;
  syncVisibleRead();
}

// Classic owns one presentation; interface selection belongs to the host.
function showClassic() { $('timeline').hidden = false; renderBody(true); }

function renderPeerChips(t) {
  const chips = [];
  chips.push(el("button", { type: "button", class: "peer-chip" + (t.approved ? " on" : ""),
    title: t.approved ? "Their questions are answered automatically by your responder" : "Their questions wait for you",
    onclick: () => approvalDialog(t) }, t.approved ? "I answer their questions" : "Their questions wait for me"));
  if (t.task_grant) {
    chips.push(el("button", { type: "button", class: "peer-chip on", title: (t.task_target === t.permission_person?.person ? "Tasks from this person’s current verified devices run without asking: " : "Tasks from this exact key run without asking: ") + t.task_grant,
      onclick: () => revokeDialog(t) }, t.task_grant === "active" ? (t.task_target === t.permission_person?.person ? "Tasks: always (this person)" : "Tasks: always (this key)") : "Tasks: grant on hold"));
  }
  fill($("peer-chips"), ...chips);
}

function renderNotice(t) {
  const n = $("notice");
  if (!t.key.pending) { n.hidden = true; fill(n, ); return; }
  n.hidden = false;
  fill(n, el("p", {}, t.peer + "'s key changed. Their new messages are held and sending is blocked until you trust the new key."),
    el("button", { type: "button", class: "btn", onclick: () => trustDialog(t) }, "Compare keys…"));
}

// Messages from the same author within a few minutes form one group.
function continues(m, prev) {
  return prev && prev.dir === m.dir && prev.agent_id === m.agent_id && (prev.target && prev.target.agent_id) === (m.target && m.target.agent_id) && !kindTag[m.kind] && !m.status && prev.author.label === m.author.label &&
    !(prev.actions && prev.actions.length) && !prev.summary && new Date(m.at) - new Date(prev.at) < 10 * 60e3;
}

const decisionActions = ["continue", "accept", "accept_always", "decline", "approve", "resolve", "reply", "do_it"];

// ---- message controls: reactions, edits, deletion (MEL-476, MEL-477, R08) ----
//
// A message carries what controls did to it, as this device resolves them:
// reactions [{emoji, by, mine}], edited + text (the shown text; body stays
// what was sent or admitted), deleted, and can (react, edit, delete). The
// page shows exactly that: an edit changes the text on screen, never what
// an agent already got; a deletion hides text and files here and on
// devices that can read one, and undoes nothing else.

function editOutcome(m) {
  if (m.deleted || !m.edited) return null;
  const text = {
    queued: "Edit queued for the agent",
    running: "Agent processing the edit",
    steered: "Edit reached the running agent",
    answered: "Agent replied to the edit",
    failed: "Edit could not be applied to the agent’s work",
    unconfirmed: "Couldn’t confirm whether the agent received the edit",
  }[m.edit_execution];
  return typeof text === "string" ? el("span", { class: "edited", role: "status" }, " · " + text) : null;
}

const shownText = (m) => (m.deleted ? "" : m.edited ? (typeof m.text === "string" ? m.text : "") : (m.body || ""));
const messageAttachments = (m) => (Array.isArray(m.attachments) ? m.attachments : Array.isArray(m.files) ? m.files : []);
const editSourceOf = (m) => ({ dir: m.dir, revision: revisionTokenOf(m), revisionKey: revisionKeyOf(m), text: shownText(m), files: JSON.stringify(messageAttachments(m).map(f => [f.name || "", f.size || 0])) });
// A reactor is {id, label} (a person, or a device address): two people with
// one label stay two entries; the label alone is never an identity. An
// assistant's own reaction (assistant: true, with host, agent_id, pid) is
// named as its participant is (agentName), or in a device thread by its
// verified catalog name, else plainly (namedAgentLabel). Its exact identity is
// in the title, never in the text.
const assistantReactorLabel = (b) => {
  const a = b.pid && agentOf(b.pid);
  if (a) return agentName(a); // exactly as the participant is named here
  return b.agent_id ? namedAgentLabel(b.agent_id, b.host) : "Assistant on " + b.host;
};
const assistantReactorTitle = (b) => assistantReactorLabel(b) + " · " + (b.agent_id ? "agent " + b.agent_id : "default responder") + " on " + b.host + (b.pid ? " · participation " + b.pid : "");
const reactorLabel = (b) => (typeof b === "string" ? b : b && b.assistant ? assistantReactorLabel(b) : (b && b.label) || (b && b.id) || "someone");
const reactorNames = (r) => (r.by || []).map(reactorLabel).join(", ");
const quickEmoji = ["👍", "❤️", "😂", "🎉", "👀", "✅",
  "🙏", "👏", "🔥", "😊", "😍", "🤔",
  "😮", "😢", "😡", "👎", "💯", "🚀",
  "🙌", "😅", "🤝", "💪", "👌", "❌"];
// A guest edits and deletes what they wrote on the device that joined; reactions are for members.
const canDo = (m, what) => !m.excerpt_pid && !(state.dm && (dmVisitor() || dmHumanGuest() && (what === "react" || !guestAuthor()))) && Array.isArray(m.can) && m.can.includes(what);
const controlRef = (m, conv) => (conv ? { conv, id: m.id, dir: m.dir } : { id: m.id, dir: m.dir });

async function control(what, body, done, countReaction = false, hostOverride = null) {
  const host = hostOverride || currentHost, gen = state.gen; // the membership the message is in
  try {
    const r = await api("/api/message/" + what, body, host);
    if (countReaction) recordReaction(body.emoji);
    announce(r.note || "Done.");
    if (gen !== state.gen || host !== currentHost) { if (done) done(null); return; }
    if (state.dm) await loadDM(false); else await loadThread(false);
    if (done) done(null);
  } catch (e) {
    announce(e.message);
    if (done) done(e);
  }
}

// reactionsRow: each emoji with its count and who; yours toggles off, the
// others' add yours. A "+" opens the quick picker.
function reactionsRow(m, conv) {
  if (m.deleted) return null;
  const can = canDo(m, "react");
  const chips = humanReactionOrder(m.reactions || []).flatMap((r) => {
    // People's marks toggle as one chip; each assistant's own mark is its
    // own chip, named, so it never reads as a person's (or its host's).
    const people = { ...r, by: (r.by || []).filter((b) => !b.assistant) }, agents = (r.by || []).filter((b) => b.assistant);
    const label = r.emoji + " " + people.by.length;
    const title = reactorNames(people);
    const own = !people.by.length ? [] : [can ? el("button", { type: "button", class: "reaction" + (r.mine ? " mine" : ""), title, "aria-label": r.emoji + " by " + title + (r.mine ? " (you); press to remove yours" : "; press to add yours"),
      onclick: () => control("react", { ...controlRef(m, conv), emoji: r.emoji, remove: !!r.mine }, undefined, !r.mine) }, label)
      : el("span", { class: "reaction" + (r.mine ? " mine" : ""), title }, label)];
    return own.concat(agents.map((b) => {
      const name = assistantReactorLabel(b);
      return el("span", { class: "reaction assistant-reaction", title: assistantReactorTitle(b), "aria-label": r.emoji + " by " + name + ", an assistant (" + assistantReactorTitle(b) + ")" }, r.emoji, el("span", { class: "reaction-agent" }, name));
    }));
  });
  if (!chips.length && !can) return null;
  return el("div", { class: "reactions" }, chips, can && reactPicker(m, conv));
}

// reactPicker: the quick reactions, a bottom sheet on a phone and a popup
// anchored to "+" on a wide screen: upward when only the timeline above has
// room, otherwise downward, scrolled fully into view. Close, Escape or a tap
// outside (phone) dismisses it.
function reactPicker(m, conv) {
  const d = el("details", { class: "react-pick" });
  const close = () => { d.open = false; d.querySelector("summary").focus(); };
  const send = (emoji) => {
    d.open = false;
    const alreadyMine = (m.reactions || []).some(r => r.emoji === emoji && r.mine);
    control("react", { ...controlRef(m, conv), emoji }, undefined, !alreadyMine);
  };
  d.addEventListener("keydown", (e) => { if (e.key === "Escape" && d.open) { e.preventDefault(); close(); } });
  d.addEventListener("toggle", () => {
    const menu = d.querySelector(".react-menu");
    if (!d.open || getComputedStyle(menu).position === "fixed") return;
    const box = (d.closest(".timeline") || root).getBoundingClientRect(), r = d.getBoundingClientRect(), h = menu.offsetHeight + 8;
    d.classList.toggle("up", box.bottom - r.bottom < h && r.top - box.top >= h);
    menu.scrollIntoView({ block: "nearest" });
  });
  d.append(el("summary", { "aria-label": "Add a reaction", title: "Add a reaction" }, "＋"),
    el("div", { class: "react-menu", role: "group", "aria-label": "Choose a reaction" },
      el("div", { class: "react-head" }, el("button", { type: "button", class: "text-btn", onclick:()=>{ close();mediaDraft.openEmoji(send); } },"More emoji"), el("button", { type: "button", class: "react-close", "aria-label": "Close", onclick: close }, "✕")),
      el("div", { class: "react-grid" }, reactionChoices(quickEmoji).map((e) => el("button", { type: "button", "aria-label": "React " + e, onclick: () => send(e) }, e)))));
  return d;
}


async function copyMessageLink(url) {
  try {
    if (currentHost.android?.copyText) await currentHost.android.copyText(url);
    else await navigator.clipboard.writeText(url);
    announce("Copied.");
  } catch {
    announce("Could not copy the link.");
  }
}

// Telegram's tap, hold and drag stays on the original message. A native
// scroll can still win until the second press has held a word for 200 ms.
function quotePoint(body, x, y, word) {
  const tree = body.getRootNode();
  const point = body.ownerDocument.caretPositionFromPoint?.(x, y, { shadowRoots: tree instanceof ShadowRoot ? [tree] : [] });
  const text = point?.offsetNode;
  if (text?.nodeType !== Node.TEXT_NODE || !body.contains(text) ||
      text.parentElement.closest(".message-spoiler, a, button, [role=button]")) return;
  const range = body.ownerDocument.createRange();
  const segments = new Intl.Segmenter(undefined, {granularity:word ? "word" : "grapheme"}).segment(text.data);
  if (!word) {
    const pos = segments.containing(point.offset)?.index ?? point.offset;
    range.setStart(text, pos); range.collapse(true);
    return range;
  }
  for (const index of [point.offset, point.offset - 1]) {
    const part = segments.containing(index);
    if (!part?.segment.trim()) continue;
    range.setStart(text, part.index);
    range.setEnd(text, part.index + part.segment.length);
    if ([...range.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top - 3 && y <= r.bottom + 3)) return range;
  }
}

function armInlineQuote(source, y) {
  const { body, read, submit } = source;
  const stop = new AbortController(), capture = { signal:stop.signal, capture:true };
  let selected, drag, timer, press;
  const stopHold = () => { clearTimeout(timer); timers.delete(timer); timer = null; };
  const marks = el("div", {}), hint = el("span", {role:"status"});
  const cancel = () => {
    stop.abort();
    stopHold();
    body.classList.remove("quote-armed");
    panel.remove();
    if (inlineQuote?.body === body) inlineQuote = null;
  };
  const quote = el("button", {type:"button", class:"btn primary", onclick:() => {
    const choice = selected && read(selected);
    if (choice) { cancel(); submit(choice); }
    else { cancel(); announce("The message changed. Select the text again."); }
  }}, "Quote");
  const toolbar = el("div", {class:"quote-toolbar"}, hint, el("button",{type:"button",class:"btn",onclick:cancel},"Cancel"),quote);
  const start = el("span", {"data-quote-handle":"start", "aria-hidden":"true"});
  const end = el("span", {"data-quote-handle":"end", "aria-hidden":"true"});
  const panel = el("div", {class:"inline-quote"}, marks, start, end, toolbar);
  function place(node, x, y) {
    node.style.left = x + "px";
    node.style.top = y + "px";
  }
  function paint() {
    if (!body.isConnected) { cancel(); return; }
    // Even a refused range needs both endpoints so it can be shortened.
    const boxes = selected ? [...selected.getClientRects()].filter(r => r.width && r.height) : [];
    fill(marks, boxes.map(r => {
      const mark = el("span",{class:"quote-highlight"});
      place(mark,r.left,r.top);
      mark.style.width = r.width + "px"; mark.style.height = r.height + "px";
      return mark;
    }));
    const first = boxes[0], last = boxes.at(-1);
    start.hidden = end.hidden = !first;
    if (first) {
      place(start,first.left-22,first.top-32);
      place(end,last.right-22,last.bottom-12);
    }
    panel.classList.toggle("moving",!!drag);
    toolbar.hidden = !!drag;
    if (drag) return;
    quote.hidden = !selected;
    quote.disabled = !selected || !first || !read(selected);
    hint.textContent = !selected ? "Hold and drag to select text" :
      quote.disabled ? quoteProblem(selected.toString().trim().length) : "";
    const height = toolbar.offsetHeight, above = (first?.top ?? y) - height - 36, below = (last?.bottom ?? y) + 36;
    // When a tall selection fills the screen, leave both handles reachable.
    toolbar.style.top = (above > 4 ? above : below + height < innerHeight - 4 ? below : (innerHeight-height)/2) + "px";
  }
  function hold(e) {
    const anchor = quotePoint(body,e.clientX,e.clientY,true);
    if (!anchor) return false;
    press = {x:e.clientX,y:e.clientY};
    timer = setTimeout(() => {
      timer = null;
      drag = {anchor,dx:0,dy:0};
      selected = anchor;
      paint();
    },200);
    return true;
  }
  for (const handle of [start,end]) handle.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch" || !selected) return;
    e.stopPropagation();
    const boxes = [...selected.getClientRects()].filter(r => r.width && r.height);
    const r = handle === start ? boxes[0] : boxes.at(-1);
    if (!r) return;
    drag = {anchor:selected, handle, dx:(handle === start ? r.left : r.right)-e.clientX, dy:r.top+r.height/2-e.clientY};
    paint();
  });
  function move(e) {
    if (e.touches.length !== 1) { cancel(); return; }
    if (!drag) {
      const touch = e.touches[0];
      if (timer && Math.hypot(touch.clientX-press.x,touch.clientY-press.y) > 8) stopHold();
      return;
    }
    if (e.cancelable) e.preventDefault();
    if (!drag.handle) extend(e.touches[0]);
  }
  function extend(finger) {
    const { anchor, handle, dx, dy } = drag;
    const next = quotePoint(body,finger.clientX+dx,finger.clientY+dy,!handle);
    if (!next) return;
    const range = anchor.cloneRange();
    if (handle === start || !handle && next.compareBoundaryPoints(Range.START_TO_START,anchor)<0)
      range.setStart(next.startContainer,next.startOffset);
    else range.setEnd(next.endContainer,next.endOffset);
    if (!range.collapsed) { selected = range; paint(); }
  }
  // WebView may suppress touchmove for a one-character adjustment.
  panel.addEventListener("pointermove", e => { if (drag?.handle && e.isPrimary) extend(e); },capture);
  const finish = e => {
    stopHold();
    // WebView may coalesce the last movement into the lift.
    if (drag && e.changedTouches.length) extend(e.changedTouches[0]);
    drag = null;
    paint();
  };
  for (const node of [body,panel]) {
    node.addEventListener("touchmove",move,{...capture,passive:false});
    node.addEventListener("touchend",finish,capture);
    node.addEventListener("touchcancel",cancel,capture);
  }
  const escape = e => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    cancel();
  };
  root.addEventListener("keydown", escape, capture);
  // A tap on prose may leave keyboard focus outside the shadow root.
  root.ownerDocument.defaultView.addEventListener("keydown", e => {
    if (e.target === root.ownerDocument.body && panel.getClientRects().length) escape(e);
  }, capture);
  $("timeline").addEventListener("scroll",cancel,capture);
  root.ownerDocument.defaultView.addEventListener("resize",cancel,capture);
  root.append(panel);
  body.classList.add("quote-armed");
  paint();
  return {body,panel,hold,cancel};
}
function quoteProblem(length) {
  if (!length) return "Select visible text.";
  return length > quoteMax ? "Choose up to 1,024 characters." : "Avoid hidden text and shortened links.";
}
let inlineQuote;
cleanups.push(() => inlineQuote?.cancel());

// Touch selection uses the same UTF-16 projection and quote codec as desktop.
// A word tap picks a whole span. Fine adjustments move by grapheme, never
// splitting an emoji, a mention or a concealed spoiler.
function selectQuote(m, currentRow, submitQuote) {
  const host = currentHost, gen = state.gen, original = shownText(m);
  const leaves = quoteLeaves(original, parseCollective, true);
  const source = leaves.map(l => l.text).join("");
  const words = el("div", { class: "quote-words", role: "group", "aria-label": "Message words",
    "aria-description": "Use the arrows, Home or End to move. Press Space to choose each end of the quote." });
  const hint = el("p", { class: "hint", role: "status", "aria-atomic": "true" });
  const boundaries = [0], tokens = [];
  const segmenter = typeof Intl.Segmenter === "function" && new Intl.Segmenter(undefined, { granularity: "grapheme" });
  let offset = 0, start = 0, end = 0, anchor, picked, active = 0;
  let chunk = el("div", { class: "quote-chunk" });
  words.append(chunk);
  const word = el("button", { type: "button", tabindex: "-1", "aria-pressed": "false" });
  for (const leaf of leaves) {
    const atomic = leaf.kind === "mention" || leaf.kind === "spoiler";
    for (const text of atomic ? [leaf.text] : leaf.text.match(/\s+|\S+/gu) || []) {
      const from = offset;
      if (atomic) boundaries.push(offset += text.length);
      else if (/^[\x00-\x7f]+$/.test(text)) {
        for (let i = 0; i < text.length; ++i) boundaries.push(++offset);
      } else for (const part of segmenter ? segmenter.segment(text) : text) {
        offset += (part.segment ?? part).length;
        boundaries.push(offset);
      }
      const to = offset;
      if (!text.trim() || leaf.kind === "spoiler") { chunk.append(leaf.shortened ? "[Shortened link]" : text); continue; }
      if (tokens.length && tokens.length % 96 === 0) {
        chunk = el("div", { class: "quote-chunk" });
        words.append(chunk);
      }
      const button = word.cloneNode();
      button.textContent = text;
      button.wordIndex = tokens.length;
      chunk.append(button);
      tokens.push({ button, from, to, text });
    }
  }
  if (tokens.length) tokens[0].button.tabIndex = 0;
  function move(index) {
    tokens[active].button.tabIndex = -1;
    active = Math.max(0, Math.min(index, tokens.length - 1));
    tokens[active].button.tabIndex = 0;
    return tokens[active];
  }
  words.addEventListener("keydown", event => {
    const target = {ArrowLeft:active-1, ArrowUp:active-1, ArrowRight:active+1, ArrowDown:active+1,
      Home:0, End:tokens.length-1, PageUp:active-12, PageDown:active+12}[event.key];
    if (!Number.isInteger(target) || !tokens.length) return;
    event.preventDefault();
    move(target).button.focus();
  });
  words.addEventListener("click", event => {
    const index = event.target.closest("button")?.wordIndex;
    if (index === undefined) return;
    const {from, to} = move(index);
    if (anchor) {
      start = Math.min(anchor.from, from); end = Math.max(anchor.to, to); anchor = null;
    } else { start = from; end = to; anchor = { from, to }; }
    update();
  });
  const steps = [["Start", -1], ["Start", 1], ["End", -1], ["End", 1]].map(([side, delta]) => {
    const next = () => boundaries[boundaries.indexOf(side === "Start" ? start : end) + delta];
    const button = el("button", { type: "button", class: "btn",
      "aria-label": side + (delta < 0 ? " earlier" : " later"), onclick: () => {
        if (side === "Start") start = next(); else end = next();
        anchor = null; update();
      }}, side + (delta < 0 ? " −" : " +"));
    return { button, allowed: () => start < end && (side === "Start" ? next() < end : next() > start) };
  });
  // Only touch words in the previous and new selections. A refused range
  // (over the limit or across hidden text) never repaints the whole message.
  let marked = [];
  function update() {
    picked = sliceQuote(leaves, start, end);
    for (const { button, text } of marked) {
      button.setAttribute("aria-pressed", "false"); button.textContent = text;
    }
    marked = [];
    if (picked) {
      const limit = picked.at + picked.len;
      let i = active;
      while (i > 0 && tokens[i-1].to > picked.at) i--;
      for (; i < tokens.length && tokens[i].from < limit; i++) {
        const token = tokens[i], { button, text, from, to } = token;
        if (to <= picked.at) continue;
        const a = Math.max(0, picked.at - from), b = Math.min(text.length, limit - from);
        button.setAttribute("aria-pressed", "true");
        button.replaceChildren(text.slice(0, a), el("mark", {}, text.slice(a, b)), text.slice(b));
        marked.push(token);
      }
    }
    for (const step of steps) step.button.disabled = !step.allowed();
    const selection = picked && source.slice(picked.at, picked.at + picked.len);
    hint.textContent = !tokens.length ? "No selectable words in this message." :
      !end ? "Tap the first word, then the last." :
      !picked ? quoteProblem(end - start) :
      "Selected “" + selection + "”. " + (anchor ? "Tap the last word or quote this word." : "Adjust the ends or tap to start again.");
    $("dialog-ok").disabled = !picked;
  }
  dialog({ title: "Select text", focus: tokens[0]?.button, body: [words, hint, el("div", { class: "quote-adjust" }, steps.map(s => s.button))],
    ok: "Quote", run: async () => {
      if (!picked || host !== currentHost || gen !== state.gen || !currentRow())
        throw Error("The message changed. Close and select the text again.");
      submitQuote(picked);
    } });
  update();
}

// Telegram Desktop ee5819b corner, with the fixed order in MEL-966.
// Keep the existing menu, picker and keyboard actions as the single targets.
function messageTools(m, conv, bubble, details, canReply) {
  const react = canDo(m, "react");
  const more = () => {
    details.open = true;
    details.querySelector(".menu-items button:not([hidden]):enabled")?.focus({ preventScroll: true });
  };
  const reply = () => { if (conv) replyTo(m); else decide("reply",m); $("body").focus(); };
  const send = (emoji, button) => {
    const remove = (m.reactions || []).some(r => r.emoji === emoji && r.mine);
    if (button) { button.disabled = true; button.setAttribute("aria-pressed", String(!remove)); }
    void control("react", { ...controlRef(m, conv), emoji, remove }, error => {
      if (button) {
        button.disabled = false;
        if (error) button.setAttribute("aria-pressed", String(remove));
      }
    }, !remove);
  };
  const all = () => mediaDraft.openEmoji(emoji => send(emoji));
  const action = (label, run) => el("button", { type: "button", onclick: () => { details.open = false; run(); } }, label);
  const menu = details.querySelector(".menu-items");
  if (canReply) { details.ordinaryReply = action("Reply", reply); menu.append(details.ordinaryReply); }
  if (react) menu.append(action("All emoji", all));
  if (canRemind() && !reminderOf(m.id)) menu.append(action("Remind me…", () => remindDialog(m)));
  menu.append(action("Details", () => {
    const tech = bubble.closest(".col")?.querySelector(".foot > details.tech");
    if (tech) { tech.open = true; tech.querySelector("summary").focus(); }
  }));
  const corner = el("button", { type: "button", class: "tool-corner", "aria-label": "Message controls",
    onpointerdown: react ? undefined : () => details.captureQuote?.(), onclick: react ? all : more }, react ? "☺" : "…");
  const bar = react && el("div", { class: "tool-bar", role: "group", "aria-label": "Quick actions" },
    ["👍", "❤️", "😂"].map(emoji => el("button", { type: "button", "aria-label": "React " + emoji,
      "aria-pressed": String((m.reactions || []).some(r => r.emoji === emoji && r.mine)),
      onclick: e => send(emoji, e.currentTarget) }, emoji)),
    el("button", { type: "button", "aria-label": "All emoji", title: "All emoji", onclick: all }, "☺"),
    canReply && el("button", { type: "button", "aria-label": "Reply", title: "Reply", onclick: reply }, "↩"),
    el("button", { type: "button", "aria-label": "More actions", title: "More actions",
      onpointerdown: () => details.captureQuote?.(), onclick: more }, "…"));
  const tools = el("div", { class: "message-tools" }, corner, bar);
  tools.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); bubble.focus({ preventScroll: true }); }
  });
  bubble.prepend(tools);
}

function messageMenu(m, conv, bubble, body = bubble) {
  if (m.deleted) return null;
  const items = messageCopyLinks(body, el, copyMessageLink);
  const eligible = view => view && !m.event && !m.topic_event && !m.excerpt_pid &&
    (conv ? view.id === conv && !view.frozen && (!view.role || view.role === "member") : !view.key?.pending);
  if (eligible(conv ? state.dmData : state.data)) items.push(el("button", {type:"button", onclick:event => {
    event.currentTarget.closest("details").open = false;
    const view = conv ? state.dmData : state.data;
    if (!eligible(view)) return;
    const host = currentHost, visit = state.readVisit, gen = state.gen;
    const thread = state.thread;
    const current = () => alive && currentHost === host && state.gen === gen && state.readVisit === visit &&
      (conv ? state.dm === conv : state.thread === thread) && $("dialog").open;
    moveOneTopic({el, dialog, api:(path, body) => api(path, body, host), conv, view,
      message:{id:m.id, topic:m.topic, body:shownText(m)}, current, freshID:sendID(),
      moved:() => { announce("Message moved."); void refetch(false); }});
  }}, "Move to topic…"));
  const frozen = conv && state.dmData?.id === conv && state.dmData.frozen;
  if(!frozen && canMarkPersonal(m,conv))for(const [label,fromHere] of [["Mark unread",false],["Mark unread from here",true]])items.push(el("button",{type:"button",onclick:e=>{e.currentTarget.closest("details").open=false;void markPersonalUnread(m,conv,fromHere);}},label));
  if (!frozen && canDo(m, "edit")) items.push(el("button", { type: "button", onclick: (e) => { e.currentTarget.closest("details").open = false; editInPlace(m, conv, bubble); } }, "Edit"));
  if (!frozen && canDo(m, "delete")) items.push(el("button", { type: "button", onclick: (e) => { e.currentTarget.closest("details").open = false; deleteDialog(m, conv); } }, "Delete…"));
  const quoteRoot = body?.querySelector("[data-quote-root]");
  let fragment;
  const desktop = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const sourceRevision = revisionTokenOf(m), original = shownText(m);
  const source = !conv && canAnswer(state.data,m) && answerSource(state.data,m);
  const canQuote = () => alive && !m.event && !m.excerpt_pid && (conv
    ? state.dm === conv && !state.thread && state.dmData?.id === conv && !state.dmData.frozen &&
      !dmVisitor() && (!dmHumanGuest(state.dmData) || guestAuthor(state.dmData))
    : source && canAnswer(state.data,m));
  const currentRow = () => {
    if (!canQuote() || !bubble.isConnected) return;
    const row = (conv ? state.dmData : state.data).messages.find(x => x.id === m.id);
    if (row && !row.deleted && !row.excerpt_pid && row.topic === m.topic &&
        revisionTokenOf(row) === sourceRevision && shownText(row) === original &&
        (conv || canAnswer(state.data,row) && source === answerSource(state.data,row))) return row;
  };
  const submitQuote = choice => {
    const row = currentRow();
    if (!row) return announce("The message changed. Select the text again.");
    if (conv) replyTo(row,{...choice,to:row.lid || row.id});
    else {
      setAnswering(row,{...choice,to:row.id,source});
      retargetDraft();
      keepDraft();
    }
    $("body").focus();
  };
  const quoteReply = !!quoteRoot && canQuote() &&
    el("button", {type:"button", hidden:true, onclick:event => {
      if (!fragment || !canQuote()) return;
      event.currentTarget.closest("details").open = false;
      submitQuote(fragment);
    }}, desktop ? "Quote and Reply" : "Quote");
  if (quoteReply) {
    items.push(quoteReply);
    if (matchMedia("(any-pointer: coarse)").matches && quoteRoot.textContent.trim()) {
      items.push(el("button", { type: "button", onclick: e => {
        e.currentTarget.closest("details").open = false;
        if (currentRow()) selectQuote(m, currentRow, submitQuote);
      } }, "Select text"));
    }
  }
  if (!items.length) return null;
  // A hold opens this menu on a phone instead of the browser's own, so it offers Copy text, as Comic's sheet does.
  const text = decodeMentions(replyText(shownText(m))).text;
  if (text) items.unshift(el("button", { type: "button", onclick: async (e) => { e.currentTarget.closest("details").open = false; try { if (currentHost.android?.copyText) await currentHost.android.copyText(text); else await navigator.clipboard.writeText(text); announce("Text copied."); } catch { announce("Could not copy the text."); } } }, "Copy text"));
  const details = el("details", { class: "msg-menu" }, el("summary", { "aria-label": "Message actions", title: "Message actions" }, "⋯"), el("div", { class: "menu-items" }, items));
  if (quoteReply) {
    details.inlineSource = { body:quoteRoot, submit:submitQuote,
      read:range => canQuote() && bubble.isConnected && rangeQuote(quoteRoot,shownText(m),parseCollective,range) };
    const capture = () => {
      fragment = selectedQuote(quoteRoot, shownText(m),parseCollective);
      quoteReply.hidden = !fragment;
      if (details.ordinaryReply) details.ordinaryReply.hidden = !!fragment;
    };
    details.captureQuote = capture;
    const summary = details.querySelector("summary");
    summary.addEventListener("pointerdown",capture);
    summary.addEventListener("keydown",capture);
    details.addEventListener("toggle",() => {
      if (details.open && !fragment) capture();
      if (!details.open) { fragment = null; quoteReply.hidden = true; if (details.ordinaryReply) details.ordinaryReply.hidden = false; }
    });
    bubble.addEventListener("contextmenu",e => { if (!e.shiftKey) capture(); });
    bubble.addEventListener("touchstart",capture,{passive:true});
  }
  if (desktop) messageTools(m, conv, bubble, details, canQuote());
  details.addEventListener("toggle", () => {
    const menu = details.querySelector(".menu-items");
    menu.classList.remove("menu-centered");
    if (!details.open) return;
    const frame = (details.closest(".timeline") || root).getBoundingClientRect(), r = menu.getBoundingClientRect();
    if (r.top < frame.top || r.bottom > frame.bottom || r.left < frame.left || r.right > frame.right)
      menu.classList.add("menu-centered");
  });
  return details;
}

function editOverLimit(draftFiles) {
  const lim = fileLimits();
  const maxCount = lim?.max_count || 8;
  if (draftFiles.length > maxCount) return "A message takes at most " + maxCount + " files.";
  const added = draftFiles.filter(f => f.kind === "new");
  if (!added.length) return "";
  if (!lim) return "Files cannot be attached here.";
  const big = added.find(f => f.size > lim.max_file);
  if (big) return big.name + " is larger than " + size(lim.max_file) + (state.overview?.device ? ", this browser's limit: send it from a computer with AgentNet." : ".");
  if (lim.max_message && added.reduce((n, f) => n + f.size, 0) > lim.max_message) {
    return "Together these files are more than " + size(lim.max_message) + ", this browser's limit for one message: attach fewer at a time.";
  }
  return "";
}

// editInPlace replaces the bubble's text and attachments with an inline editor:
// Save sends a revision (MEL-913: text + optional ordered files list, base_rev and base_revision_key),
// Cancel keeps everything. A question or task says that its agent keeps what it got.
function editInPlace(m, conv, bubble, rebased = null) {
  if (!bubble || bubble.querySelector(".edit-box") || !canDo(m, "edit")) return;
  if (conv && state.dmData?.id === conv && state.dmData.frozen) return;
  const host = currentHost, gen = state.gen, ws = wsNow();
  const current = () => alive && currentHost === host && state.gen === gen && wsNow() === ws;
  const p = bubble.querySelector(".body") || null;
  const existingFilesEl = bubble.querySelector(".files, .zoom-files") || null;
  const origEditSource = editSourceOf(m);
  const box = el("div", { class: "edit-box" });
  let currentBubble = bubble;
  const activeBubble = () => box.closest(".bubble, .zoom-message") || currentBubble;
  box.originalBody = p;
  box.originalFiles = existingFilesEl;
  box.editSource = origEditSource;
  if (rebased) bubble.editSource = origEditSource;
  box.editDraftId = JSON.stringify([conv || "", m.dir || "", m.id || "", origEditSource.revision]);
  const bindEdit = row => {
    m = row;
    box.editMessageId = m.id;
    box.messageSelector = bubble.matches("[data-mid]") ? '[data-mid="' + CSS.escape(m.id) + '"]' : "#m-" + CSS.escape(m.id);
  };
  bindEdit(m);
  if (conv && m.queued_send && m.dir === "out" && m.from && m.lid && m.lid === m.id) {
    // Only the queue-to-outbox handoff changes this editor's physical ID.
    // Keep the original revision and files for the stale edit check below.
    box.followStored = view => {
      if (view?.id !== conv || !view.messages) return;
      const matches = view.messages.filter(x => x.dir === "out" && x.from === m.from && x.lid === m.lid && !x.excerpt_pid);
      if (matches.length !== 1 || matches[0].queued_send) return;
      bindEdit(matches[0]);
      delete box.followStored;
    };
  }
  const ta = el("textarea", { rows: "3", "aria-label": "New text" });
  const decoded = decodeMentions(replyText(shownText(m))); // edited as @Name; each untouched mention keeps its exact reference
  let spans = rebased?.textEdited ? rebased.spans.map(s => ({ ...s })) : decoded.spans;
  let edited = rebased?.textEdited ? rebased.text : decoded.text;
  ta.value = edited;
  const origFiles = messageAttachments(m);
  const baseRev = Number(m.revision || 0);
  const baseRevisionKey = revisionKeyOf(m);
  const canAttach = !!fileLimits() && typeof host.stage === "function";
  let editFileSeq = 0, saving = false, stale = false, editSaved = false, replaceKey = null;
  let draftFiles = origFiles.map((f, i) => ({ kind: "keep", key: ++editFileSeq, keep: i, name: f.name || "file", size: f.size || 0 }));
  if (rebased?.newFiles?.length) {
    for (const item of rebased.newFiles) {
      draftFiles.push({
        kind: "new",
        key: ++editFileSeq,
        file: item.file,
        name: item.name || item.file.name || "file",
        size: item.file.size,
        url: rasterTypes.includes(item.file.type) ? URL.createObjectURL(item.file) : "",
        staged: "",
      });
    }
  }
  const err = el("p", { class: "error", role: "alert" });
  const status = el("p", { class: "hint edit-status", role: "status" });
  const fileList = el("ul", { class: "attach-list edit-files", "aria-label": "Message attachments" });
  const addInput = el("input", { type: "file", multiple: true, hidden: true, tabindex: "-1", "aria-hidden": "true" });
  const replaceInput = el("input", { type: "file", hidden: true, tabindex: "-1", "aria-hidden": "true" });
  const makeNewItem = (file, pasted = false) => {
    const name = pasted && (!file.name || /^image\.(png|jpe?g|gif|webp)$/i.test(file.name))
      ? "pasted-image-" + stamp() + "." + ((file.type.split("/")[1] || "png").replace("jpeg", "jpg")) : file.name || "file";
    return { kind: "new", key: ++editFileSeq, file, name, size: file.size, url: rasterTypes.includes(file.type) ? URL.createObjectURL(file) : "", staged: "" };
  };
  const cleanupEdit = () => {
    for (const f of draftFiles) { if (f.url) { URL.revokeObjectURL(f.url); f.url = ""; } }
    discardStaged(draftFiles.filter(f => f.kind === "new"), host);
  };
  box.cleanupEdit = cleanupEdit;
  const filesChanged = () => draftFiles.length !== origFiles.length || draftFiles.some((f, i) => f.kind !== "keep" || f.keep !== i);
  const hasUnsavedDraft = () => ta.value !== decoded.text || filesChanged();
  const findLiveMessage = () => {
    const view = conv ? (state.dmData?.id === conv ? state.dmData : null) : (!state.dm ? state.data : null);
    if (!view || !Array.isArray(view.messages)) return { view: null, live: null };
    return { view, live: view.messages.find(x => x.id === m.id && x.dir === m.dir) || null };
  };
  const canReload = (live) => {
    if (!live || live.deleted || !canDo(live, "edit")) return false;
    if (conv && state.dmData?.id === conv && state.dmData.frozen) return false;
    return true;
  };
  const checkRevision = () => {
    const { view, live } = findLiveMessage();
    if (view) {
      if (conv && view.frozen) return { stale: true, live, reason: "This conversation is frozen. Copy any text you need, then close this draft." };
      if (!live || live.deleted || !canDo(live, "edit")) return { stale: true, live, reason: "This message changed or can no longer be edited. Copy any text you need, then close this draft." };
      if (!sameEditSource(editSourceOf(live), origEditSource)) {
        return { stale: true, live, reason: "This message changed since you opened the editor. Review the latest message and reload before saving." };
      }
      return { stale: false, live, reason: "" };
    }
    const liveBubble = activeBubble();
    const bubbleSource = liveBubble?.querySelector(".body")?.editSource || liveBubble?.editSource;
    if (bubbleSource && !sameEditSource(bubbleSource, origEditSource)) {
      return { stale: true, live, reason: "This message changed since you opened the editor. Review the latest message and reload before saving." };
    }
    return { stale: false, live, reason: "" };
  };
  const addEditFiles = (list, pasted = false) => {
    if (saving || stale) return;
    if (!canAttach) { err.textContent = "Files cannot be attached here."; return; }
    let empty = false;
    for (const file of list) {
      if (!file || !file.size) { empty = true; continue; }
      draftFiles.push(makeNewItem(file, pasted));
    }
    err.textContent = editOverLimit(draftFiles) || (empty ? "Folders and empty files can’t be attached." : "");
    renderEditFiles();
  };
  addInput.addEventListener("change", () => {
    const list = [...(addInput.files || [])];
    addInput.value = "";
    if (list.length) addEditFiles(list, false);
  });
  replaceInput.addEventListener("change", () => {
    const file = replaceInput.files?.[0];
    replaceInput.value = "";
    const targetKey = replaceKey;
    replaceKey = null;
    if (!file || targetKey === null || saving || stale) return;
    if (!file.size) { err.textContent = "Folders and empty files can’t be attached."; return; }
    const idx = draftFiles.findIndex(x => x.key === targetKey);
    if (idx < 0) return;
    const prev = draftFiles[idx];
    if (prev.url) URL.revokeObjectURL(prev.url);
    if (prev.staged) discardStaged([prev], host);
    draftFiles[idx] = makeNewItem(file, false);
    err.textContent = editOverLimit(draftFiles);
    renderEditFiles();
  });
  const attachBtn = canAttach ? el("button", { type: "button", class: "btn edit-attach", "aria-label": "Add files or images", onclick: () => { if (!saving && !stale) addInput.click(); } }, "Add files") : null;
  function renderEditFiles() {
    const locked = saving || stale;
    if (mention) mention.disabled = locked;
    if (locked) closePicker();
    fileList.hidden = !draftFiles.length;
    fill(fileList, ...draftFiles.map(f => el("li", { class: "attach-chip", "data-edit-file": f.kind === "keep" ? "keep:" + f.keep : "new:" + f.key },
      f.url ? draftPicture(el, f.url) : el("span", { class: "file-icon", "aria-hidden": "true" }, fileExt(f.name)),
      el("span", { class: "file-text" },
        el("span", { class: "file-name" }, f.name),
        el("span", { class: "file-size" }, (f.kind === "new" ? "New · " : "") + size(f.size))),
      canAttach && el("button", { type: "button", class: "text-btn edit-file-replace", disabled: locked, "aria-label": "Replace " + f.name, onclick: () => { if (saving || stale) return; replaceKey = f.key; replaceInput.value = ""; replaceInput.click(); } }, "Replace"),
      el("button", { type: "button", class: "icon-btn remove-file", disabled: locked, "aria-label": "Remove " + f.name, onclick: () => {
        if (saving || stale) return;
        if (f.url) URL.revokeObjectURL(f.url);
        if (f.staged) discardStaged([f], host);
        draftFiles = draftFiles.filter(x => x.key !== f.key);
        err.textContent = editOverLimit(draftFiles);
        renderEditFiles();
      } }, "×"))));
    if (attachBtn) attachBtn.disabled = locked;
  }
  // The editor owns its picker. Do not retarget the new-message draft.
  closeMentions();
  const linkNote = el("p", { class:"hint", role:"note" }, "This mention only links to the agent. It won’t start or rerun work.");
  const updateLinkNote = () => { linkNote.hidden = !spans.some(s => mentionAgentPIDs(s).length); };
  updateLinkNote();
  const picker = el("div", { class: "edit-mentions", hidden: true, role: "group", "aria-label": "Mention in edit" });
  let active = 0, options = [];
  function closePicker() {
    picker.hidden = true; options = []; fill(picker); updateLinkNote();
    ta.setAttribute("aria-expanded", "false");
  }
  function showPicker(force = false) {
    closePicker();
    const view = state.dmData;
    if (!conv || !current() || view?.id !== conv || view.frozen || saving || stale) return;
    const before = ta.value.slice(0, ta.selectionStart), match = before.match(/(?:^|\s)@([^@\s]*)$/);
    if (!force && !match) return;
    const start = match ? before.lastIndexOf("@") : ta.selectionStart, end = ta.selectionEnd, original = ta.value;
    const targets = t => mentionTargets(t).filter(p => {
      const participant = p.kind === "guest" ? t.guests?.find(g => g.pid === p.id) : p.original.a;
      return !participant?.audience_pending && (participant?.topic == null || participant.topic === (m.topic || ""));
    });
    const choices = targets(view).filter(p => force || p.name.toLowerCase().includes(match[1].toLowerCase()));
    if (choices.some(p => p.kind === "agent")) linkNote.hidden = false;
    active = 0;
    options = choices.map((p, i) => mentionRow(p.original, i, () => {
      closePicker();
      if (!current() || state.dmData?.id !== conv || state.dmData.frozen || saving || stale || ta.value !== original) return;
      if (!targets(state.dmData).some(q => q.kind === p.kind && q.id === p.id && q.name === p.name &&
          q.agentID === p.agentID && q.host === p.host && q.hostKey === p.hostKey && q.person === p.person)) {
        err.textContent = "Participants changed. Pick the mention again."; return;
      }
      const name = mentionName(p.name);
      if (!name) return;
      ta.setRangeText("@" + name + " ", start, end, "end");
      spans = shiftMentions(spans, edited, ta.value, ta.selectionStart).kept;
      spans.push({ start, name, ref: {kind:p.kind, id:p.id} });
      edited = ta.value;
      updateLinkNote();
      ta.focus();
    }));
    fill(picker, options.length ? options : el("p", { class: "hint" }, "No matching participants."));
    picker.hidden = false;
    ta.setAttribute("aria-expanded", "true");
  }
  box.addEventListener("focusin", () => {
    root.querySelector(".edit-box[data-current-edit]")?.removeAttribute("data-current-edit");
    box.dataset.currentEdit = "";
  });
  if (conv) box.openMentionPicker = () => {
    if (!current() || saving || stale || !box.isConnected || state.dmData?.id !== conv || state.dmData.frozen) return;
    ta.focus(); showPicker(true);
  };
  const mention = conv && el("button", { type: "button", class: "btn", "aria-label": "Mention someone in edit",
    "aria-keyshortcuts": "Control+2 Meta+2", onclick: box.openMentionPicker }, "@");
  ta.addEventListener("keydown", e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (conv && mentionShortcut(e)) {
      e.preventDefault(); showPicker(true); return;
    }
    if (picker.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePicker(); }
    else if (options.length && ["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      options[active].setAttribute("aria-pressed", "false");
      active = (active + (e.key === "ArrowUp" ? -1 : 1) + options.length) % options.length;
      options[active].setAttribute("aria-pressed", "true");
      options[active].scrollIntoView({ block: "nearest" });
    } else if (options.length && e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); options[active].click();
    } else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) closePicker();
  });
  ta.addEventListener("click", closePicker);
  box.addEventListener("focusout", e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) closePicker(); });
  ta.addEventListener("input", e => {
    if (stale) return;
    // A replacement or a synthetic input can leave the caret at the end
    // even when only a prefix changed. Preserve unchanged suffix mentions.
    const typed = !e.isComposing && ["insertText", "deleteContentBackward", "deleteContentForward"].includes(e.inputType);
    const r = shiftMentions(spans, edited, ta.value, typed ? ta.selectionStart : undefined);
    spans = r.kept; edited = ta.value;
    if (!e.isComposing) showPicker();
    if (r.dropped.length) err.textContent = r.dropped.map(s => "@" + s.name).join(", ") + " is no longer an exact mention; the text stays.";
  });
  ta.addEventListener("paste", e => {
    if (saving || stale || !canAttach) return;
    const items = [...(e.clipboardData?.items || [])];
    const files = items.filter(it => it.kind === "file").map(it => it.getAsFile()).filter(Boolean);
    if (!files.length) return;
    e.preventDefault();
    addEditFiles(files, true);
  });
  box.addEventListener("dragover", e => {
    if (!canAttach || saving || stale) return;
    const t = e.dataTransfer;
    if (!t || (!t.files.length && ![...(t.items || [])].some(i => i.kind === "file") && ![...t.types].includes("Files"))) return;
    e.preventDefault();
    t.dropEffect = "copy";
  });
  box.addEventListener("drop", e => {
    const t = e.dataTransfer;
    const hasFiles = !!t && (t.files.length > 0 || [...(t.items || [])].some(i => i.kind === "file") || [...t.types].includes("Files"));
    if (!hasFiles) return;
    e.preventDefault();
    if (saving || stale) return;
    if (!canAttach) { err.textContent = "Files cannot be attached here."; return; }
    const files = t.files.length ? [...t.files] : [...(t.items || [])].filter(i => i.kind === "file").map(i => i.getAsFile()).filter(Boolean);
    if (files.length) addEditFiles(files, false);
  });
  const restoreOriginal = () => {
    cleanupEdit();
    delete box.dataset.pending;
    delete box.dataset.stale;
    delete activeBubble()?.dataset.editPending;
    if (box.originalFiles) box.originalFiles.hidden = false;
    if (box.originalBody) box.replaceWith(box.originalBody);
    else box.remove();
  };
  const cancel = () => { if (!saving) restoreOriginal(); };
  const saveBtn = el("button", { type: "button", class: "btn primary" }, "Save");
  const reloadBtn = el("button", { type: "button", class: "btn edit-reload", "data-edit-reload-latest": "", hidden: true }, "Reload latest");
  const cancelBtn = el("button", { type: "button", class: "btn", onclick: cancel }, "Cancel");
  const enterStale = (live, reason) => {
    stale = true;
    box.dataset.stale = "true";
    delete box.dataset.pending;
    delete activeBubble()?.dataset.editPending;
    status.textContent = "";
    discardStaged(draftFiles.filter(f => f.kind === "new"), host);
    ta.readOnly = true;
    saveBtn.disabled = true;
    cancelBtn.disabled = false;
    reloadBtn.hidden = !canReload(live);
    reloadBtn.disabled = false;
    err.textContent = reason || (canReload(live)
      ? "This message changed since you opened the editor. Review the latest message and reload before saving."
      : "This message changed or can no longer be edited. Copy any text you need, then close this draft.");
    renderEditFiles();
  };
  box.markStaleEdit = (nextBubble, live) => {
    if (editSaved) return false;
    if (!stale && !saving && !hasUnsavedDraft()) return false;
    currentBubble = nextBubble;
    box.querySelector(".format-link[open]")?.close();
    box.originalBody = null;
    box.originalFiles = null;
    enterStale(live);
    nextBubble.append(box);
    return true;
  };
  reloadBtn.addEventListener("click", () => {
    if (saving || reloadBtn.disabled) return;
    reloadBtn.disabled = true;
    status.textContent = "Reloading latest message…";
    void (async () => {
      try {
        if (!current()) { err.textContent = "Workspace changed. Reopen this edit there."; status.textContent = ""; return; }
        let { live: latest } = findLiveMessage();
        if (!latest || sameEditSource(editSourceOf(latest), origEditSource)) {
          if (conv && state.dm === conv) await loadDM(false);
          else if (!conv && !state.dm && state.thread) await loadThread(false);
          if (!current()) return;
          latest = findLiveMessage().live;
        }
        if (!canReload(latest)) {
          status.textContent = "";
          reloadBtn.hidden = true;
          err.textContent = "This message can no longer be edited. Copy any text you need, then close this draft.";
          return;
        }
        const carried = {
          textEdited: ta.value !== decoded.text,
          text: ta.value,
          spans: spans.map(s => ({ ...s })),
          newFiles: draftFiles.filter(f => f.kind === "new" && f.file).map(f => ({ file: f.file, name: f.name })),
        };
        const targetRow = box.closest(".msg, .zoom-message") || root.querySelector(box.messageSelector);
        const targetBubble = targetRow?.matches(".bubble, .zoom-message") ? targetRow : targetRow?.querySelector(".bubble") || activeBubble();
        restoreOriginal();
        if (targetBubble?.isConnected) editInPlace(latest, conv, targetBubble, carried);
      } catch (e) {
        status.textContent = "";
        err.textContent = e?.message || "Could not reload the latest message.";
        reloadBtn.disabled = false;
      }
    })();
  });
  saveBtn.addEventListener("click", () => {
    if (saving || stale || saveBtn.disabled) return;
    if (!current()) { err.textContent = "Workspace changed. Reopen this edit there."; return; }
    const preCheck = checkRevision();
    if (preCheck.stale) { enterStale(preCheck.live, preCheck.reason); return; }
    const encoded = encodeMentions(ta.value, spans, false).trim();
    const limitErr = editOverLimit(draftFiles);
    if (limitErr) { err.textContent = limitErr; return; }
    if (!encoded && !draftFiles.length) {
      err.textContent = origFiles.length ? "Add text or at least one file, or delete the message." : "Write the new text first.";
      return;
    }
    const changedFiles = filesChanged();
    const includeFiles = changedFiles || (!encoded && draftFiles.length > 0);
    const finalText = withQuoteOf(shownText(m), encoded);
    saving = true;
    saveBtn.disabled = true;
    cancelBtn.disabled = true;
    box.dataset.pending = "true";
    activeBubble().dataset.editPending = "true";
    err.textContent = "";
    const newCount = includeFiles ? draftFiles.filter(f => f.kind === "new" && !f.staged).length : 0;
    status.textContent = newCount ? "Uploading " + plural(newCount, "file", "files") + "…" : "Saving edit…";
    renderEditFiles();
    announce(status.textContent);
    void (async () => {
      try {
        let filePayload;
        if (includeFiles) {
          const needStage = draftFiles.filter(f => f.kind === "new" && !f.staged);
          for (let i = 0; i < needStage.length; i++) {
            if (!current()) throw new Error("Workspace changed. Reopen this edit there.");
            const midCheck = checkRevision();
            if (stale || midCheck.stale) {
              saving = false;
              enterStale(midCheck.live, midCheck.reason);
              return;
            }
            status.textContent = "Uploading " + (i + 1) + " of " + needStage.length + " files…";
            needStage[i].staged = await host.stage(needStage[i].file);
            if (!current()) {
              discardStaged(draftFiles.filter(f => f.kind === "new"), host);
              throw new Error("Workspace changed. Reopen this edit there.");
            }
            const afterStageCheck = checkRevision();
            if (stale || afterStageCheck.stale) {
              saving = false;
              enterStale(afterStageCheck.live, afterStageCheck.reason);
              return;
            }
          }
          filePayload = draftFiles.map(f => f.kind === "keep" ? { keep: f.keep } : { file: f.staged });
        }
        const finalCheck = checkRevision();
        if (stale || finalCheck.stale) {
          saving = false;
          enterStale(finalCheck.live, finalCheck.reason);
          return;
        }
        status.textContent = "Saving edit…";
        const payload = {
          ...controlRef(m, conv),
          text: finalText,
          base_rev: baseRev,
          ...(baseRevisionKey ? { base_revision_key: baseRevisionKey } : {}),
          ...(includeFiles ? { files: filePayload } : {}),
        };
        if (includeFiles) sentStaged(draftFiles.filter(f => f.kind === "new"));
        const r = await api("/api/message/edit", payload, host);
        editSaved = true;
        saving = false;
        announce(r.note || "Done.");
        if (box.isConnected) restoreOriginal();
        if (gen === state.gen && host === currentHost) {
          if (state.dm) await loadDM(false); else await loadThread(false);
        }
      } catch (error) {
        saving = false;
        announce(error?.message || "Could not save edit. Try again.");
        const errCheck = checkRevision();
        if (stale || errCheck.stale || isStaleEditError(error)) {
          enterStale(errCheck.live, error?.message || errCheck.reason);
          return;
        }
        delete box.dataset.pending;
        delete activeBubble()?.dataset.editPending;
        status.textContent = "";
        saveBtn.disabled = false;
        cancelBtn.disabled = false;
        err.textContent = error?.message || "Could not save edit. Try again.";
        renderEditFiles();
      }
    })();
  });
  const field = formattingField(ta, { el, root, signal: abort.signal, browser: currentHost.platform === "browser",
    refs: () => spans, write: (value, refs) => { spans = refs; edited = value; updateLinkNote(); } });
  if (rebased) {
    err.textContent = editOverLimit(draftFiles);
    status.textContent = "Reloaded the latest version. Review text and attachments before saving.";
  }
  renderEditFiles();
  box.append(...present([field, picker, fileList, addInput, replaceInput,
    (m.kind === "question" || m.kind === "task") && el("p", { class: "hint" }, "Editing changes the text and files shown here and on their devices. The original agent may receive this edit as a correction."),
    linkNote, el("div", { class: "edit-actions" }, saveBtn, reloadBtn, cancelBtn, mention, attachBtn), status, err]));
  if (existingFilesEl) existingFilesEl.hidden = true;
  if (p) p.replaceWith(box);
  else if (existingFilesEl) existingFilesEl.before(box);
  else bubble.append(box);
  ta.focus();
}

function deleteDialog(m, conv) {
  dialog({ title: "Delete this message?", ok: "Delete",
    body: [el("div", { class: "quote delete-preview" }, collapsedText(shownWithoutMarker(shownText(m))) || "(files only)"),
      el("p", {}, "It is removed here and on devices that can read deletions. Anyone who already read it, saved its files or gave it to an agent keeps what they have; nothing that is running is stopped."),
      (m.kind === "question" || m.kind === "task") && el("p", { class: "hint" }, "What was sent to their agent stays on record under Details.")],
    run: async () => { await control("delete", controlRef(m, conv)); } });
}

// bodyOf is the message's text as shown: the edit, a deleted marker, or the body.
// reportText is what a report message says, in a line: the version 2
// report's count and host (deciding is in Activity), or the older count text.
function reportText(m) {
  try {
    const v = JSON.parse(m.body);
    if (v && v.v === 2 && Array.isArray(v.items)) return plural(v.items.length || v.count || 0, "request", "requests") + " waiting on " + (v.host || m.from) + " at " + when(v.at) + ". See Requests for what they are" + (v.items.some((x) => x.actionable) ? " and to decide them from here." : ".");
  } catch (e) { /* the older count text */ }
  return collapsedText(shownText(m));
}
// lineOf is a message's first line as the page names it: a report by what it says.
const lineOf = (m, n) => firstLine(isReport(m) ? reportText(m) : m.body || "(files)", n);

function bodyOf(m) {
  const body = messageBody(m);
  const text = shownText(m);
  if (body.classList.contains("body-markdown") && text?.includes("||"))
    body.spoilerSource = { id: m.id, dir: m.dir, from: m.from, revision: m.revision, text };
  if (canDo(m, "edit")) body.editSource = editSourceOf(m);
  return body;
}

// An optimistic bubble uses the picked item before an answer arrives.
function pendingBody(m, files = []) {
  const {caption, item} = splitMediaDraft(shownWithoutMarker(m.body));
  const text = [collapsedText(caption), ...files].filter(Boolean).join("\n");
  return el("p", {class:"body" + (!text && item?.kind === "gif" ? " gif-alone" : "")}, text, item && mediaDraft.line(mediaText(item),true));
}

function messageBody(m) {
  if (m.deleted) return el("p", { class: "body tombstone" }, "Message deleted");
  if (isReport(m)) return el("p", { class: "body report-body" }, reportText(m)); // a report from another machine: what it says, never its raw record
  const target = (m.kind === "question" || m.kind === "task") && m.pid ? agentOf(m.pid) : null;
  const recipient = (m.kind === "question" || m.kind === "task") && m.pid && el("span", {class:"addressed-agent", "data-agent-recipient":"", title:m.pid}, "To @" + (target ? agentName(target) : "agent") + "\n");
  if (confirmedTask(m)) return approvalBody(m, recipient);
  const marked = parseQuote(shownText(m));
  const verified = marked && pickedQuote(m,state.dm ? state.dmData : state.data);
  return el("div", { class: "body body-markdown" + ((!marked || verified) && !recipient && mediaFromText(marked ? marked.rest : shownText(m))?.kind === "gif" ? " gif-alone" : "") }, recipient, marked && !verified && formattedNodes(marked.quoted), el("div",{"data-quote-root":""},formattedNodes(marked ? marked.rest : shownText(m),false,true)), m.edited && el("span", { class: "edited", title: "Revision " + (m.revision || "") }, " · edited"), editOutcome(m));
}

// Only the signed projection's bound confirmation is compact, never matching text.
function confirmedTask(m) { return m.kind === "task" && !!m.proposal?.proposal_id; }
function approvalBody(m, recipient = null) {
  const target = m.pid && agentOf(m.pid);
  const messages = (state.dm ? state.dmData : state.data)?.messages || [];
  const matches = messages.filter(x => x.id === m.proposal.proposal_id || x.lid === m.proposal.proposal_id);
  const original = matches.length === 1 && !matches[0].deleted ? matches[0] : null;
  return el("div", {class:"body compact-approval"}, recipient,
    el("p", {"data-proposal-provenance":""}, (m.proposal.edited ? (m.dir === "out" ? "You edited and sent this task" : "Edited and sent this task") : (m.dir === "out" ? "You approved this task" : "Approved this task")) + " · suggested by " + (target ? agentName(target) : "the agent")),
    original && el("button", {type:"button",class:"text-btn",onclick:()=>flash(original.id)}, "View proposal"),
    el("details", {"data-approved-task-text":""}, el("summary", {}, "Approved task text"),
      el("p", {}, collapsedText(shownWithoutMarker(m.body))),
      m.edited && el("p", {}, "Edited message: ", collapsedText(shownText(m)))));
}

// controlDetails are the rows Details adds: the original text of an edited
// message, and what was sent of a deleted question or task (on record;
// never shown in the tombstone).
function controlDetails(m) {
  const rows = [];
  if (m.edited && !m.deleted) rows.push(el("dt", {}, "Original text"), el("dd", {}, collapsedText(shownWithoutMarker(m.body)) || "(files only)"));
  if (m.deleted && (m.kind === "question" || m.kind === "task")) rows.push(el("dt", {}, "What was sent to their agent"), el("dd", {}, collapsedText(shownWithoutMarker(m.body))));
  if (m.revision) rows.push(el("dt", {}, "Revision"), el("dd", { class: "mono" }, String(m.revision)));
  return rows;
}

// ---- headless: a host's word on a request, reports from other machines,
// decisions by a granted operator (R05/R06/R09, MEL-497/426/435) ----
//
// exec is what the executing host asserted about one request (signed by
// that host, resolved by core): never derived from delivery, presence or
// time. Delivery facts stay in the footer as before. An old status is
// said to be old.

const execWord = { steered: "Accepted into current run", queued: "Queued there", awaiting: "Waiting for their acceptance", running: "Running", needs_human: "Needs a person there", stopped: "Stopped",
  not_run: "Not run", declined: "Declined there", failed: "Failed there", cancelled: "Cancelled there", interrupted: "Interrupted there",
  // a host's own state names, as its report shows them (client.stateXxx)
  held: "Waiting for approval there", pending: "Queued there", accepted: "Accepted there", resolved: "Closed there", answered: "Answered there", cancel_requested: "Stopping there" };
function ago(iso) {
  const s = Math.max(0, (Date.now() - asDate(iso)) / 1000);
  return s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " min ago" : s < 172800 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago";
}
// Same fixed public grammar as the pinned Comic NativeActivity model.
function nativeActivity(detail) {
  if (!detail) return null;
  const parsed=nativeActivityDetail(detail);if(!parsed)return null;
  const {label,at}=parsed;
  return el("span", {class:"hint", "data-native-activity":""}, label, " · ", at ? ["Native event reported ", el("time", {datetime:at,title:at}, new Date(at).toLocaleTimeString())] : "Native activity");
}
// A refused "Mark as handled" decision for this exact request shows with its
// state (Comic RequestResolution): the host did not apply it.
function execLine(m, t, dismissed = false) {
  const line = execState(m, t, dismissed), refused = m.continuation?.handled?.refused;
  return refused ? el("span", {}, line, el("span", { class: "exec-refused", role: "status" }, (line ? " · " : "") + "Not applied: " + refused)) : line;
}
const dismissalReason = "not run: the agent left the chat";
// Only DM requests can carry this terminal fact. A replica has no local job.
function dismissedApproval(m) {
  if (!m.pid || m.excerpt_pid || !["task","question"].includes(m.kind) ||
      m.attempt || m.attempts || m.exec?.attempt || m.exec?.attempts) return false;
  if (m.exec?.state === "not_run" && m.exec.detail === dismissalReason) return true;
  if (m.replica) return false;
  if (m.dir === "in") return m.state === "not_run" && (!m.exec || m.exec.state === "awaiting") &&
    (m.job_detail || m.detail) === dismissalReason;
  return m.dir === "out" && m.exec?.state === "not_run" && !m.exec.detail &&
    !!m.exec.host && m.exec.host === state.overview?.me?.address && m.job_detail === dismissalReason;
}
function execState(m, t, dismissed) {
  const e = m.exec;
  if (!e?.state && !dismissed) return null;
  // The terminal answer or result in this thread supersedes the host's last
  // word on the request: once it is answered, nothing is "running" for it.
  if (t && (t.messages || []).some((x) => x.reply_to === m.id && (x.kind === "answer" || x.kind === "result"))) return null;
  if (dismissed) return el("span", { class: "exec not_run" }, "Not run: the agent left the chat");
  const word = e.state === "running" ? "Working" : execWord[e.state] || e.state;
  const native = nativeActivity(e.detail);
  const local = (m.actions || []).includes("cancel") && (m.detail || m.job_detail);
  const activity = !local && e.state === "running" && !e.stale && !m.stop?.pending && !m.stop?.result ? native : null;
  const detail = e.state === "not_run"
    ? Object.hasOwn(blockerWord, e.detail) && blockerWord[e.detail]
    : !native && e.detail && (blockerWord[e.detail] || e.detail);
  const text = word + " on " + e.host + (e.state === "running" && e.at ? " since " + when(e.at) : "") + (detail ? ": " + detail : "");
  return el("span", { class: "exec " + e.state + (e.stale ? " stale" : ""), title: "Asserted by " + e.host + (e.at ? " at " + new Date(e.at).toLocaleString() : "") },
    e.state === "running" && !e.stale && el("span", {class: "working-dots", "aria-hidden": "true"}, "···"), text, activity && " · ", activity, e.stale && el("span", { class: "exec-stale" }, " · last known " + (e.at ? ago(e.at) : "earlier") + ", not confirmed now"),
    e.refused && el("span", { class: "exec-refused" }, " · refused: " + e.refused), remoteStop(m));
}

function remoteStop(m) {
  if(!m.stop)return null;
  const c={...m.stop},host=currentHost,id=sendID(),accepted=c.result&&!c.result.refused;
  const button=el("button",{type:"button",class:"btn",disabled:c.pending||accepted,onclick:async()=>{
    button.disabled=true;
    try{
      const result=await api("/api/operator/decide",{host:c.host,id:c.id,key:c.key,attempt:c.attempt,action:"cancel",expect:"running",report:"",send_id:id},host);
      button.textContent="Stop queued";announce(result.note||"Stop queued. Waiting for the host to confirm; prior actions are not undone.");await refetch(false);
    }catch(e){button.disabled=false;announce(e.message);}
  }},c.pending?"Stop queued":accepted?c.result.state==="cancelled"?"Stopped":"Stopping…":"Stop");
  return el("span",{},button,c.result?.refused&&el("span",{role:"status"},c.result.refused));
}

// A version 2 report: what a machine said about its own requests at that
// time. Actions appear only for items core marked actionable (this device's
// key holds that host's operator grant); everything else is read-only.
const blockerWord = { awaiting_acceptance: "waits for acceptance", question_not_approved: "asks from a sender not approved for automatic answers", needs_human: "needs attention", running: "running", seems_stuck: "seems stuck" };
function proposalCard(p) {
  if (!p || !p.proposal_id) return null;
  const name = (address) => deviceOwner(address)?.label || String(address || 'Someone').split('/')[0].replaceAll('-', ' ');
  return el("details", { class: "tech" }, el("summary", {}, "How this task was chosen"),
    el("p", { class: "proposal-text" }, name(p.asker) + " asked: " + p.question),
    el("p", { class: "proposal-text" }, "Your agent suggested: " + p.proposal),
    el("p", {}, name(p.confirmed_by) + (p.edited ? " edited and sent this task." : " chose Do it.") + " This uses only their usual task approval."));
}

function reportItems(it) {
  const r = it.report;
  if (!r || !Array.isArray(r.items)) return null;
  return el("ul", { class: "report-requests" }, r.items.map((x) => {
    if (x.native) {
      const capturedHost = currentHost;
      return nativeRequestItem(el, it, x, capturedHost, nativeResponses, sendID, state.overview?.me?.address,
        () => { if (alive && currentHost === capturedHost) void loadOverview(); }, setTimeout);
    }
    // After a decision the host applied, the state this snapshot shows no
    // longer holds: no further decision is offered on it (the host's next
    // report names what waits now); a refusal leaves the choice open.
    const decided = x.result && !x.result.refused;
    const acts = x.actionable && !decided ? decisionButtons(it, x) : null;
    const res = x.result && el("p", { class: "hint" }, x.result.refused ? "Refused: " + x.result.refused
      : "Now " + (execWord[x.result.state] || x.result.state) + (x.result.at ? " (" + when(x.result.at) + ")" : "") + ", after your decision from here. The host's next report says what waits there now.");
    return el("li", { class: "report-request" + (x.actionable ? " actionable" : "") },
      el("div", { class: "report-head" }, el("strong", {}, kindTag[x.kind] || x.kind || "request"), " from ", who(x.from || "?"), " · ", (execWord[x.state] || x.state || "state unknown"),
        x.blocker && el("span", { class: "hint" }, " · " + (blockerWord[x.blocker] || x.blocker)), x.since && el("span", { class: "hint" }, " · since " + when(x.since))),
      x.excerpt ? (x.state === "needs_human" ? el("details", {}, el("summary", {}, "Read all available detail"), el("p", {class:"agent-detail"}, collapsedText(x.excerpt))) : el("p", { class: "report-excerpt" }, collapsedText(x.excerpt))) : el("p", { class: "hint" }, "Its text is not shared with this device."),
      proposalCard(x.proposal),
      el("p", { class: "hint mono" }, "Request " + x.id.slice(0, 8) + "… on " + r.host),
      res, acts);
  }));
}

const decisionWord = { accept: "Accept and run there…", decline: "Decline there…", reply: "Answer it there…", resolve: "Close it there…", cancel: "Stop it there…" };
// The decisions a host takes, per the state it reported (client.admitDecision):
// accept runs a task nobody accepted, answers a held question automatically,
// or runs again one that stopped; reply and decline take it over by hand;
// resolve closes what needs a person; cancel stops a run. The host still
// refuses anything not possible when it looks.
function decisionButtons(it, x) {
  const by = { awaiting: ["accept", "decline"], held: ["accept", "reply", "decline"], needs_human: ["reply", "resolve"], running: ["cancel"],
    interrupted: ["accept"], failed: ["accept"], cancelled: ["accept"] };
  const again = ["interrupted", "failed", "cancelled"].includes(x.state); // accept there means: run it again
  // A DM or group request (conv) is decided here, never answered by hand.
  const acts = (x.actions && x.actions.length ? x.actions : by[x.state] || []).filter((a) => !(x.conv && a === "reply"));
  if (!acts.length) return null;
  return el("div", { class: "acts" }, acts.map((a, i) => {const button=el("button", { type: "button", class: "act" + (i === 0 ? " go" : ""), onclick: () => operatorDialog(it, x, a) }, a === "accept" && again ? "Run it again there…" : decisionWord[a] || a);return a==='reply'?answerSlot(['report-reply',it.report.host,x.id,x.key,x.attempt],button,x.result):button;}));
}

// operatorDialog sends one decision to the host, bound to the state and
// attempt the operator saw; the host answers with the real resulting
// state (or a refusal), shown on the item when it arrives.
// Retain one exact submission across continuation/report surfaces and navigation.
const answerIntents = new WeakMap(), answerDrafts = new Set(), answerSlots = new Set();
function answerScope(identity) {
  const ws=wsNow(),target=identity[1]||state.overview?.me?.address||'';
  return {key:JSON.stringify([ws,target,...identity.slice(2,5)]),latest:'latest:'+JSON.stringify([ws,target,identity[2]])};
}
function answerIntent(identity,result) {
  const rows=answerIntents.get(currentHost),intent=rows?.get(answerScope(identity).key);
  const refusal=result?.refused&&JSON.stringify(result);
  if(intent&&refusal&&refusal!==intent.refusal&&refusal!==intent.resultAtSend){
    intent.refusal=refusal;intent.state='refused';intent.error=result.refused;intent.body=null;answerDrafts.add(intent);
  }
  return intent;
}
function paintAnswers(){for(const draw of answerSlots)if(!draw())answerSlots.delete(draw);}
function answerSlot(identity,button,result) {
  const host=currentHost,ws=wsNow(),label=button.textContent,card=el('div',{class:'hint'}),slot=el('div',{},button,card);
  const draw=()=>{
    if(!slot.isConnected)return false;
    if(host!==currentHost||ws!==wsNow())return true;
    const intent=answerIntent(identity,result),phase=intent?.state;
    button.disabled=phase==='pending'||phase==='sent';
    button.textContent=phase==='pending'?'Sending answer…':phase==='sent'?'Answer submitted':phase==='failed'||phase==='refused'?'Retry answer…':label;
    card.replaceChildren();
    if(intent&&phase!=='draft'){
      card.append(el('p',{class:'quote'},intent.text),el('p',{role:phase==='failed'||phase==='refused'?'alert':'status'},
        phase==='pending'?'Sending your answer… Not confirmed yet.':phase==='sent'?'Answer submitted. Waiting for the host’s current state.':phase==='refused'?'The host refused this answer: '+intent.error:'Submission was not confirmed. Your answer is kept; retry uses the same send ID. '+intent.error));
    }
    return true;
  };
  answerSlots.add(draw);queueMicrotask(()=>{if(slot.isConnected)draw()});return slot;
}
function answerDialog({identity, title, body, request, path, field, refresh, result}) {
  const host=currentHost,ws=wsNow(),scope=answerScope(identity);
  let rows=answerIntents.get(host);if(!rows){rows=new Map();answerIntents.set(host,rows);}
  let intent=answerIntent(identity,result)||rows.get(scope.key);
  if(!intent){intent={text:'',body:null,state:'draft',error:'',resultAtSend:JSON.stringify(result)};rows.set(scope.key,intent);}
  rows.set(scope.latest,intent);
  const current=()=>alive&&currentHost===host&&wsNow()===ws&&rows.get(scope.latest)===intent;
  if(intent.state==='pending'||intent.state==='sent'){paintAnswers();announce(intent.state==='pending'?'Your answer is still sending.':'Answer already submitted. Waiting for the host’s current state.');return;}
  const text=el('textarea',{id:'agent-answer',rows:'4',maxlength:'8000','aria-label':'Your answer'});text.value=intent.text;text.disabled=!!intent.body;
  dialog({title,body:[...body,el('label',{for:'agent-answer',class:'field-label'},'Your answer'),text,
    el('p',{class:'hint'},intent.state==='failed'?'Submission was not confirmed. Retry keeps the same answer and send ID. '+intent.error:intent.state==='refused'?'The host refused the previous answer: '+intent.error:'')],ok:intent.body?'Retry answer':'Send answer',focus:text,run:async()=>{
    if(!current())throw Error('Workspace changed. Reopen the request.');
    if(intent.state==='pending'||intent.state==='sent')return;
    if(!text.value.trim())throw Error('Write your answer first.');
    intent.text=text.value;
    if(!intent.body){intent.body={...request,[field]:text.value.trim(),send_id:sendID()};intent.path=path;}
    const refusal=intent.refusal;
    intent.state='pending';intent.error='';answerDrafts.add(intent);
    $('dialog').close();state.dialogBusy=false;paintAnswers();
    try{
      const response=await api(intent.path,intent.body,host);
      if(intent.refusal!==refusal)return; // a newer signed refusal wins
      intent.state='sent';answerDrafts.delete(intent);
      if(current()){paintAnswers();announce(response.note||'Answer submitted.');void refresh().catch(e=>{if(current())announce('Answer submitted; current state could not be refreshed. '+e.message);});}
    }catch(e){if(intent.refusal!==refusal)return;intent.state='failed';intent.error=e.message;if(current()){paintAnswers();announce('Answer submission was not confirmed. Reopen Reply to retry. '+e.message);}}
  }});
  $('dialog-ok').disabled=!text.value.trim();
  text.addEventListener('input',()=>{intent.text=text.value;if(intent.text)answerDrafts.add(intent);else answerDrafts.delete(intent);$('dialog-ok').disabled=!text.value.trim();});
}

function operatorDialog(it, x, action) {
  const host = it.report.host;
  if(action==='reply')return answerDialog({identity:['report-reply',host,x.id,x.key,x.attempt,x.state],title:'Answer it on '+host+'?',body:[el('p',{},'The '+(kindTag[x.kind]||x.kind||'request').toLowerCase()+' from '+(x.from||'?')+', as '+host+' reported it at '+when(it.report.at)+' ('+(execWord[x.state]||x.state)+').'),x.excerpt&&el('div',{class:'quote'},collapsedText(x.excerpt)),el('p',{class:'hint'},'The host applies this only if the request is still in that state; you see the real outcome here. Nothing runs on this computer.')],path:'/api/operator/decide',field:'text',request:{host,id:x.id,key:x.key,action,expect:x.state,attempt:x.attempt,report:it.id},refresh:()=>loadOverview(),result:x.result});
  const needText = action === "reply" || action === "decline";
  const ta = needText ? el("textarea", { id: "decide-text", rows: "3", "aria-label": action === "reply" ? "Your answer" : "Why" }) : null;
  dialog({ title: (decisionWord[action] || action).replace(/…$/, "") + " on " + host + "?", ok: decisionWord[action] ? decisionWord[action].replace(/ there…$/, "") : action,
    body: [el("p", {}, "The " + (kindTag[x.kind] || x.kind || "request").toLowerCase() + " from " + (x.from || "?") + ", as " + host + " reported it at " + when(it.report.at) + " (" + (execWord[x.state] || x.state) + ")."),
      x.excerpt && el("div", { class: "quote" }, collapsedText(x.excerpt)),
      ta, el("p", { class: "hint" }, "The host applies this only if the request is still in that state; you see the real outcome here. Nothing runs on this computer.")],
    run: async () => {
      const body = { host, id: x.id, key: x.key, action, expect: x.state, attempt: x.attempt, text: ta ? ta.value.trim() : "", report: it.id };
      if (needText && !body.text) throw new Error(action === "reply" ? "Write the answer first." : "Say why, in a few words.");
      const r = await api("/api/operator/decide", body);
      announce(r.note || "Sent to " + host + ".");
      await loadOverview();
    } });
}

// openMessage lands on one exact message (a notification's click, #msg=ID
// with an optional conv and dir): its conversation opens and it is flashed.
// Nothing is sent, accepted or read for the person by landing.
// Resolve the exact displayed row before choosing its topic. A delayed load
// cannot pull the person back after another navigation or workspace switch.
function messageTarget(messages, ref) {
  const rows = messages.filter(m => !ref.dir || m.dir === ref.dir);
  const exact = rows.find(m => m.id === ref.id);
  if (exact) return exact;
  const logical = rows.filter(m => m.lid === ref.id);
  return logical.length === 1 ? logical[0] : undefined;
}
// Existing push-driven loads resume a missing exact target. No timer or fetch
// loop is added; explicit topic or conversation navigation cancels this intent.
function resumeMessageFocus(t) {
  const pending = state.messageOpening;
  if (!pending?.waiting || pending.conv !== t.id) return "";
  const message = messageTarget(t.messages, pending.ref);
  if (!message) return "";
  state.messageOpening = null;clearNotificationStatus();
  topicSelections[t.id] = message.topic || "";
  topicFresh[t.id] = false;
  selectReadTopic();
  return message.id;
}
// Read the notification's exact stored view in parallel with the catalog.
function clearColdLanding(){
  state.clickedAtStart = null;
  root.querySelector('[data-cold-notification]')?.remove();
}
async function prefetchStartupMessage(dest){
  const host = currentHost, gen = state.gen, ref = {id:dest.msg,dir:dest.dir};
  try {
    const path = dest.conv ? '/api/dm?id=' + encodeURIComponent(dest.conv) : '/api/thread?id=' + encodeURIComponent(dest.msg);
    const view = await api(path,undefined,host);
    if (!alive || host !== currentHost || gen !== state.gen || state.clickedAtStart !== dest) return;
    if (!view?.id || dest.conv && dest.conv !== view.id) return;
    const message = messageTarget(view.messages || [],ref);
    if (!message) return;
    if (!state.overview) {
      const body = message.deleted ? 'Message deleted' : isReport(message) ? reportText(message) :
        collapsedText(shownWithoutMarker(shownText(message))) || 'Message with attachments';
      root.append(el('section',{'data-cold-notification':'',role:'status'},
        el('p',{},body)));
    }
  } catch { /* the ordinary route reads the current view once startup completes */ }
}
function clearNotificationStatus(){root.querySelector('[data-notification-landing]')?.remove();}
function notificationMissing(pending) {
 pending.waiting=true;
 const host=currentHost,gen=state.gen;
 clearNotificationStatus();const status=el('p',{class:'hint',role:'status','data-notification-landing':''});($('zoom')||$('timeline')).before(status);
 fill(status,'That exact message is not on this device yet. Retry when its history arrives. ',el('button',{type:'button',class:'text-btn',onclick:()=>{if(alive&&host===currentHost&&gen===state.gen&&state.messageOpening===pending)void (pending.conv?openDMMessage(pending.conv,pending.ref,true,false):openMessage(pending.ref));}},'Retry message'));
}
async function openDMMessage(conv, ref, readEntry = true, localView) {
 const cached=localView===false?null:localView||(state.dmData?.id===conv?state.dmData:null);
 const pending={conv,ref,waiting:false,own:true};state.messageOpening=pending;
 const host=currentHost,gen=state.gen;
 try{
  // Reuse a loaded exact conversation before any network or overview work.
  const view=cached||await api('/api/dm?id='+encodeURIComponent(conv),undefined,host);
  if(view.id!==conv)throw Error('The exact notification conversation is unavailable.');
  if(!alive||host!==currentHost||gen!==state.gen||state.messageOpening!==pending)return;
  // Startup owns the initial overview; retain this exact request while it arrives.
  if(!state.overview){state.clickedAtStart={msg:ref.id,...ref};return;}
  pending.own=true;
  await openDM(conv,view,readEntry,!cached||!!localView);
  if(!alive||host!==currentHost||gen!==state.gen||state.dm!==conv||state.messageOpening!==pending)return;
  const message=messageTarget(state.dmData?.messages||[],ref);
  if(!message){notificationMissing(pending);return;}
  topicSelections[conv]=message.topic||'';topicFresh[conv]=false;selectReadTopic();
  renderDMBody(false);flash(message.id);
  if(state.messageOpening===pending){state.messageOpening=null;clearNotificationStatus();void markDMRead();}
 }catch(e){if(state.messageOpening===pending)notificationMissing(pending);}
 finally{if(state.messageOpening===pending&&!pending.waiting)state.messageOpening=null;}
}
async function openMessage(ref) {
 if(!ref?.id)return;
 if(!state.overview){state.clickedAtStart={msg:ref.id,...ref};return;}
 if(ref.conv)return openDMMessage(ref.conv,ref,true,startupPending?false:undefined);
 if(!startupPending&&state.dmData&&messageTarget(state.dmData.messages||[],ref))return openDMMessage(state.dmData.id,ref);
 if(!startupPending&&state.data){const message=messageTarget(state.data.messages||[],ref);if(message)return openThread(state.data.id,message.id,state.data);}
 const host=currentHost,gen=state.gen,pending={conv:"",ref,waiting:false};state.messageOpening=pending;
 try{const view=await api('/api/thread?id='+encodeURIComponent(ref.id),undefined,host);
  if(!alive||host!==currentHost||gen!==state.gen||state.messageOpening!==pending)return;
  const message=messageTarget(view.messages||[],ref);if(message)return openThread(view.id,message.id,view);
 }catch{}
 for(const d of state.overview?.dms||[]){
  try{const view=await api('/api/dm?id='+encodeURIComponent(d.id),undefined,host);
   if(!alive||host!==currentHost||gen!==state.gen||state.messageOpening!==pending)return;
   if(messageTarget(view.messages||[],ref))return openDMMessage(d.id,ref,true,view);
  }catch{}
 }
 if(alive&&host===currentHost&&gen===state.gen&&state.messageOpening===pending)notificationMissing(pending);
}

function renderMsg(m, byId, prev, t) {
  if (m._local) return el("li", {id:"m-"+m.id,class:"msg out"}, el("div", {class:"col"}, el("div", {class:"bubble"}, pendingBody(m, (m.attachments || m.files || []).map(f=>f.name))), el("div", {class:"foot",role:"status"}, m.state_text, m._failed && el("button", {type:"button",class:"text-btn",onclick:m._retry}, "Retry"))));
  const cont = continues(m, prev);
  const parent = m.reply_to && byId[m.reply_to];
  const actions = m.actions || [];
  const report = isReport(m); // a report from another machine, not a decision here
  const needs = !report && actions.some((a) => decisionActions.includes(a));
  const working = actions.includes("cancel");
  const refWord = m.kind === "answer" ? "Answer to: " : m.kind === "result" ? "Result for: " : "Reply to: ";

  const bubble = el("div", { class: "bubble", tabindex: "-1" },
    messageReference(m,t),
    bodyOf(m),
    !m.deleted && fileChips(m, m.files));
  if (canDo(m, "edit")) bubble.editSource = editSourceOf(m);

  const meta = !cont && el("div", { class: "meta" },
    m.agent_id ? el("span", { class: "who", title: namedProvenance(m) }, namedAuthor(m)) : m.dir === "in" ? who(m.from) : el("span", { class: "who" }, m.author.label),
    m.agent_id && el("span", { class: "tag" }, "Agent"),
    m.target && m.target.agent_id && el("span", { class: "tag named-agent-id", title: m.target.agent_id + " · " + m.target.address }, "To " + namedAgentOn(m.target.agent_id, m.target.address)),
    kindTag[m.kind] && el("span", { class: "tag" }, kindTag[m.kind]),
    m.status && m.status !== "done" && el("span", { class: "tag" }, statusWord[m.status] || m.status),
    m.unread && el("span", { class: "tag unread" }, "New"),
    el("time", { datetime: m.sent_at || m.at, title: fullStamp(m.sent_at || m.at) }, sentWhen(m)));

  let panel = null;
  if (report) {
    panel = el("div", { class: "report-line" }, el("p", {}, m.state_text),
      actions.length > 0 && el("div", { class: "acts" }, actions.map((a) => actionButton(a, m, t, false))));
  } else if (needs) {
    panel = el("div", { class: "decide" },
      el("p", { class: "decide-why" }, (m.state_text || "").replace(/^Needs you: /, "Needs you · ")),
      m.detail && el("p", { class: "decide-detail" }, m.detail),
      proposalCard(m.proposal),
      el("div", { class: "acts" }, actions.map((a, i) => actionButton(a, m, t, i === 0))));
  } else if (working) {
    panel = el("div", { class: "working" }, el("span", {}, m.state_text), nativeActivity(m.detail), actionButton("cancel", m, t, false));
  }

  const footText = !needs && !working ? namedState(deviceSendText(m), t?.peer) : "";
  const waiting = m.next && m.next.startsWith("Waiting on") ? m.next : "";
  const parts = [execLine(m, t), waiting && el("span", { class: "waiting" }, waiting), footText && el("span", {}, footText), storageSendActions(m, ""), reminderLine(m), details(m)]
    .filter(Boolean).flatMap((p, i) => i ? [el("span", { class: "sep", "aria-hidden": "true" }, "·"), p] : [p]);

  const col = el("div", { class: "col" }, meta, bubble, reactionsRow(m, ""),
    m.summary && el("div", { class: "note" }, el("p", { class: "note-label" }, "Summary written on this computer by your responder"), el("p", { class: "body" }, collapsedText(m.summary))),
    panel, el("div", { class: "foot" }, parts, messageMenu(m, "", bubble)));
  return el("li", { id: "m-" + m.id, class: "msg " + m.dir + (cont ? " cont" : "") + (needs ? " needs" : "") },
    m.dir === "in" && (cont ? el("span", { class: "avatar sm", "aria-hidden": "true" }) : avatar(m.from, "sm")),
    col);
}

function details(m) {
  return el("details", { class: "tech" }, el("summary", {}, "Details"),
    el("dl", {},
      el("dt", {}, "Written by"), el("dd", {}, m.author.about),
      namedDetails(m),
      el("dt", {}, "Sent"), el("dd", {}, new Date(m.sent_at || m.at).toLocaleString()),
      el("dt", {}, "Message id"), el("dd", { class: "mono" }, m.id),
      el("dt", {}, "Kind"), el("dd", {}, m.kind),
      m.delivery && !storageFailureText(m) && [el("dt", {}, "Delivery"),el("dd",{},deliveryText(m))],
      m.delivery === "waiting" && m.detail && !storageFailure({detail:m.detail}) && [el("dt", {}, "Waiting for"), el("dd", { class: "mono" }, m.detail.replace(/^peer_update:\s*/, ""))],
      m.delivery !== "waiting" && m.detail && !storageFailure({detail:m.detail}) && [el("dt", {}, "Send detail"), el("dd", { class: "mono" }, m.detail)],
      m.delivery_uncertain && [el("dt", {}, "Delivery"), el("dd", {}, "Unconfirmed; local retries stopped. Cancellation cannot be confirmed.")],
      m.sent_at && Date.parse(m.at)-Date.parse(m.sent_at)>=60000 && [el("dt",{},"Arrived here"),el("dd",{},new Date(m.at).toLocaleString())],
      m.state && [el("dt", {}, "Stored state"), el("dd", { class: "mono" }, m.state)],
      m.status && [el("dt", {}, "Outcome"), el("dd", { class: "mono" }, m.status)],
      m.responder && [el("dt", {}, "Handled by"), el("dd", {}, m.responder === "manual" ? "a reply by hand" : "your responder (" + m.responder + ")")],
      m.path && [el("dt", {}, "Route"), el("dd", {}, m.path === "direct" ? "Direct to their computer" : "Through the server")],
      controlDetails(m),
      m.dir === "in" && m.files && m.files.some((f) => !f.saved) &&
        [el("dt", {}, "Save files"), el("dd", { class: "mono" }, "agentnet download " + m.id)]));
}

const actionLabel = {
  do_it: "Do it", continue: "Reply",
  accept: "Accept and run…", accept_always: "Always accept from this key…", decline: "Decline…",
  approve: "Answer their questions automatically…", resolve: "Close without replying…", reply: "Reply", cancel: "Stop…",
};

// isReport: exactly the shape the client files as a review notice (a plain
// message with that status, no reply link, no files).
const isReport = (m) => m.dir === "in" && m.kind === "message" && m.status === "review_notice" && !m.reply_to && !(m.files && m.files.length);

function actionButton(a, m, t, primary) {
  let label = actionLabel[a];
  if (a === "resolve") label = isReport(m) ? "Dismiss report…" : "Mark as handled";
  if (a === "approve" && t.permission_person) label="Approve " + t.permission_person.label + "…";
  if (a === "accept" && m.kind === "question") label = "Let your responder answer…";
  if (a === "accept" && ["needs_human", "interrupted", "failed", "cancelled"].includes(m.exec?.state || m.state)) label = "Run your responder again…";
  if (a === "accept" && (m.actions || []).includes("resolve") && !["interrupted", "failed", "cancelled"].includes(m.exec?.state || m.state)) label = "Ask again";
  const button=el("button", { type: "button", class: "act" + (primary ? " go" : ""), onclick: () => decide(a, m, t) }, label);
  return a==='continue'&&m.continuation?answerSlot(['continue',m.continuation.host||'',m.continuation.id,m.continuation.key,m.continuation.attempt],button,m.continuation.handled):button;
}

// ---- decisions ---------------------------------------------------------------

async function act(body, host) {
  const r = await api("/api/act", body, host);
  if (r.note) announce(r.note);
  return r;
}

function decide(a, m, t) {
  if (a === "continue") {
    if (!m.continuation) { announce("This request no longer waits for an answer. Refresh it and review its current state."); return; }
    const c={...m.continuation};
    return answerDialog({identity:['continue',c.host||'',c.id,c.key,c.attempt],title:'Answer '+historicalTargetLabel(m.target),
      body:[el('p',{class:'agent-detail'},m.job_detail||m.detail||''),el('p',{class:'hint'},'Reply supplies missing information for this request. If the agent reports a permission or environment problem, resolve it in the native agent on its host computer first. Reply and retry keep the same permissions.')],
      path:c.host?'/api/operator/decide':'/api/act',field:c.host?'text':'body',
      request:c.host?{host:c.host,id:c.id,key:c.key,action:'continue',expect:'needs_human',attempt:c.attempt,report:''}:{do:'continue',id:c.id,key:c.key,attempt:c.attempt},refresh:()=>refetch(false),result:c.handled});
  }
  if (a === "do_it") return act({ do: a, id: m.id }).then(() => refetch(false)).catch(e => announce(e.message));
  if (a === "reply") {
    if (!canAnswer(state.data,m)) return announce("This request is no longer available to answer.");
    setAnswering(m);
    $("body").focus();
    return;
  }
  const quote = el("div", { class: "quote" }, collapsedText(shownWithoutMarker(m.body)));
  const from = el("dl", {}, el("dt", {}, "From"), el("dd", {}, m.from));
  const runs = m.target && m.target.agent_id
    ? namedAgentOn(m.target.agent_id, m.target.address) + ", using its local configuration on that computer."
    : state.overview && state.overview.me.responder
    ? "Your responder (" + state.overview.me.responder + ") in " + state.overview.me.responder_dir
    : "Nothing yet: no responder is set. It stays accepted until you choose one (agentnet responder set).";
  if (a === "accept" || a === "accept_always") {
    const check = el("input", { type: "checkbox", id: "gate" });
    const always = a === "accept_always";
    return dialog({
      title: m.kind === "task" ? "Run this task on your computer?" : "Let your responder answer this?",
      body: [from, quote,
        el("dl", {}, el("dt", {}, "Runs"), el("dd", m.target && m.target.agent_id ? { title: "agent " + m.target.agent_id + " · " + m.target.address } : {}, runs),
          el("dt", {}, "Permissions"), el("dd", {}, m.kind === "task"
            ? "Its normal permissions. It is not sandboxed and can change files."
            : "Questions use your native tools, skills and permissions unchanged. A native approval may need your attention."),
          always && [el("dt", {}, "From now on"), el("dd", {}, "Later tasks from " + (t.permission_person?.label || deviceWords(m.from)) + (t.permission_person ? "’s current and future verified devices" : "’s current key") + " also run without asking, until you revoke it.")]),
        el("label", { class: "check" }, check, el("span", {}, always ? (t.permission_person ? "I allow this person's current and future verified devices to give tasks." : "I want this and later tasks from this key to run.") : "I have read this and want it to run.")),
        el("p", { class: "hint" }, "In a terminal: agentnet accept " + (always ? "--always " : "") + m.id)],
      ok: always ? "Run and always accept" : "Run", gate: check, run: () => act({ do: a, id: m.id, ...(!always && m.text_id ? { key: m.text_id } : {}) }),
    });
  }
  if (a === "decline") {
    const reason = el("textarea", { id: "reason", rows: "3", placeholder: "Optional, sent to " + m.from });
    dialog({
      title: "Decline this " + m.kind + "?", body: [from, quote, el("label", { for: "reason", class: "field-label" }, "Reason"), reason],
      ok: "Decline", run: () => act({ do: "decline", id: m.id, reason: reason.value }),
    });
    state.dialogRestore = { type: "decline", msg: m.id };
    return;
  }
  if (a === "approve") return approvalDialog(t);
  if (a === "resolve" && isReport(m)) {
    return dialog({ title: "Dismiss this report?", body: [quote,
      el("p", {}, "It is cleared on this computer only. The requests it reported still wait for a person on " + m.from + "'s machine; nothing here can approve them.")],
      ok: a.member ? "Remove agent" : "Dismiss", run: () => act({ do: "resolve", id: m.id }) });
  }
  if (a === "resolve") {
    return dialog({ title: "Mark as handled?", body: [quote, el("p", {}, "Nothing is sent to " + m.from + ".")],
      ok: "Mark as handled", run: () => act({ do: "resolve", id: m.id }) });
  }
  if (a === "cancel") {
    return dialog({ title: "Stop your responder?", body: [quote, el("p", {}, "Work already done on your computer is not undone.")],
      ok: "Stop", run: () => act({ do: "cancel", id: m.id }) });
  }
}

function approvalDialog(t) {
  const person=t.permission_person, who=person?.label || deviceWords(t.peer), target=person?.person || t.peer;
  if (t.approved) return dialog({ title:"Stop answering " + who + "’s questions automatically?",
    body:[el("p",{},"Their questions wait for you again. A run already started may finish unless stopped.")],
    ok:"Stop automatic answers",run:()=>act({do:"unapprove",id:t.question_target || target}) });
  return dialog({ title:"Approve " + who + "?",
    body:[el("p",{},"Your responder answers " + who + "’s questions " + (person ? "from all current and future verified devices." : "from this device only.") + " Removing a device ends person access; key changes and person conflicts block it. Your normal question settings apply; tools you already allow keep their effects. Tasks still wait for you."),
      el("p",{},"Questions already waiting stay waiting; allow one separately.")],
    ok:"Approve " + who,run:()=>act({do:"approve",id:target}) });
}

function revokeDialog(t) {
  const who=t.permission_person?.label || deviceWords(t.peer);
  dialog({title:"Stop running " + who + "’s tasks without asking?",
    body:[el("p",{},"Their tasks wait for you again. A task already running may finish unless stopped.")],
    ok:"Revoke",run:()=>act({do:"revoke_tasks",id:t.task_target || t.peer}) });
}

function trustDialog(t) {
  const expect = t.key.pending; // the key shown is the only key trusted
  const check = el("input", { type: "checkbox", id: "gate" });
  dialog({
    title: "Trust " + t.peer + "'s new key?", body: [
      el("p", {}, "Ask " + t.peer + " for their key fingerprint through another channel, in person or on a call, and compare."),
      el("dl", {}, el("dt", {}, "Pinned"), el("dd", { class: "mono" }, t.key.pinned || "none"),
        el("dt", {}, "New"), el("dd", { class: "mono" }, expect)),
      el("label", { class: "check" }, check, el("span", {}, "The new fingerprint matches what they told me."))],
    ok: "Trust new key", gate: check, run: () => act({ do: "trust", id: t.peer, key: expect }),
  });
}

// dialog shows a confirmation. The consequential button is never the
// default: focus starts on Cancel and Enter does not confirm. run does the
// work; its error is shown in the dialog, which then stays open.
function dialog({ title, body, ok, run, gate, focus }) {
  if(scheduleContainer&&$("dialog").contains(scheduleContainer))retireSchedule();
  const d = $("dialog");
  if (d.open) d.close();
  state.dialogRestore = null; // text dialogs say how to reopen them after an update
  $("dialog-title").textContent = title;
  fill($("dialog-body"), ...body);
  $("dialog-error").textContent = "";
  const okBtn = $("dialog-ok");
  okBtn.textContent = ok;
  okBtn.disabled = !!gate;
  if (gate) gate.addEventListener("change", () => { okBtn.disabled = !gate.checked; });
  // Only a dialog opened since replaces this one; a run refused after a
  // workspace change still says why here and lets the person close it.
  const dialogToken={};state.dialogToken=dialogToken;state.dialogBusy=false;
  const ownsDialog=()=>alive&&state.dialogToken===dialogToken;
  let busy = false; // a double click confirms once
  okBtn.onclick = async () => {
    if (busy) return;
    busy = true;
    state.dialogBusy = true;
    okBtn.disabled = true;
    try {
      await run();
      if(ownsDialog())d.close();
    } catch (e) {
      if(!ownsDialog())return;
      $("dialog-error").textContent = e.message;
      okBtn.disabled = !!gate && !gate.checked;
    } finally {
      busy = false;
      if(!ownsDialog())return;
      state.dialogBusy = false;
      if (state.newVersion) updated(state.newVersion);
    }
  };
  d.showModal();
  (focus || $("dialog-cancel")).focus();
}

// AgentNet v0.10.0 (MEL-713): a device conversation takes no new turn. Its
// received requests are still answered here; new messages go in a chat.
const deviceReadOnly='Old device conversations are read only now. Write to the person in a chat, and to an agent in your My agents room or a chat. Your text is kept.';
function newConversationDialog(prefill) {
  const host=currentHost,gen=state.gen,ws=wsNow(),current=()=>alive&&host===currentHost&&gen===state.gen&&ws===wsNow();
  const to=el("input",{id:"new-to",type:"text",placeholder:"person/device",autocomplete:"off",spellcheck:"false"});
  to.value=typeof prefill==='string'?prefill:prefill?.host||'';
  const kind=el("select",{id:"new-kind"},["message","question","task"].map(k=>el("option",{value:k},k[0].toUpperCase()+k.slice(1))));
  const agent=el('select',{id:'new-agent','aria-label':'Configured agent'}),note=el('p',{class:'hint',role:'status'});let records=[],checked='',request=0;
  const draw=()=>{agent.hidden=kind.value==='message';agent.disabled=!records.some(a=>a.harness);};
  const load=async()=>{const address=to.value.trim(),seq=++request;checked='';records=[];fill(agent,el('option',{value:''},'Choose a configured agent'));note.textContent='Loading configured agents…';draw();
   try{const found=await readAgentCatalog(address,host);if(!current()||seq!==request||to.value.trim()!==address)return;records=found.filter(a=>a.harness);checked=address;
    fill(agent,el('option',{value:''},'Choose a configured agent'),records.map(a=>el('option',{value:a.id},catalogLabel(a,records))));if(prefill?.host===address&&records.some(a=>a.id===prefill.id))agent.value=prefill.id;
    note.textContent=records.length?'Choose the exact program for a question or task.':'No configured agents are available. Update or configure an agent on this device.';
   }catch(e){if(current()&&seq===request)note.textContent=e.message;}draw();};
  to.addEventListener('input',()=>{request++;checked='';records=[];fill(agent,el('option',{value:''},'Choose a configured agent'));draw();});
  kind.addEventListener('change',()=>{draw();if(kind.value!=='message'&&checked!==to.value.trim())void load();});
  if(prefill?.id)kind.value='question';
  const body=el('textarea',{id:'new-body',rows:'4',placeholder:'What do you want to say?'});
  dialog({title:'New conversation',body:[el('label',{for:'new-to',class:'field-label'},'To'),to,el('label',{for:'new-kind',class:'field-label'},'Send as'),kind,
   el('label',{for:'new-agent',class:'field-label'},'Configured agent'),agent,el('button',{type:'button',class:'text-btn',onclick:()=>void load()},'Refresh agents'),note,
   el('label',{for:'new-body',class:'field-label'},'Message'),formattingField(body,{el,root,signal:abort.signal,browser:host.platform==='browser'})],ok:'Send',focus:to.value?body:to,run:async()=>{
    throw Error(deviceReadOnly);
    if(!current())throw Error('Workspace changed. Reopen this conversation.');
    const address=to.value.trim(),selected=records.find(a=>a.id===agent.value),draft={to:address,kind:kind.value,body:body.value};
    if(kind.value!=='message'){
     if(checked!==address||!selected?.harness)throw Error('Choose a configured agent. Your text is kept.');
     const fresh=await readAgentCatalog(address,host);
     if(!current()||to.value.trim()!==address||agent.value!==selected.id)throw Error('Destination changed. Review the selected agent.');
     if(!fresh.some(a=>a.id===selected.id&&a.harness===selected.harness&&a.host_key===selected.host_key))throw Error('Selected agent or key changed. Refresh agents; nothing sent.');
     draft.agent_id=selected.id;
    }
    const result=await api('/api/send',draft,host);if(current()){announce(result.state==='queued'?'Sending…':'Sent.');void openThread(result.id);}
   }});
  state.dialogRestore={type:'new',prefill};draw();if(to.value)void load();
}

// ---- composer ------------------------------------------------------------------

// One shared typing presenter also serves Notebook. Its API stays captured
// to the workspace that opened it; switching never retargets a pending clear.
let typingUI = null, typingLoading = null;
function typingScope() {
  if ($("composer").hidden) return null;
  if (humanGroup() && (dmVisitor() || state.dmData.frozen || state.dmAgent)) return null;
  if (dmHumanGuest() && !guestAuthor()) return null; // only an accepted guest types here (client.typingGuest)
  if (state.dm && state.dmData && !state.dmData.frozen) return { conv: state.dm };
  if (state.thread && state.data && !state.data.key.pending) return { peer: state.data.peer, thread: state.data.messages[0].id };
  return null;
}
async function ensureTyping() {
  if (typingUI) return typingUI;
  if (typingLoading) return typingLoading;
  const gen = state.gen, host = currentHost;
  typingLoading = moduleOf("typing").then(m => {
    if (gen !== state.gen) return null;
    const transport = (path, body) => host.api(path, body);
    return typingUI = m.mountTyping({ api: transport, input: $("body"), line: $("typing-line"), settings: $("typing-settings") });
  }).catch(() => null).finally(() => { if (gen === state.gen) typingLoading = null; });
  return typingLoading;
}
async function refreshTyping() { const ui = await ensureTyping(); if (ui) await ui.setScope(typingScope()); }
function clearTyping() { if (typingUI) typingUI.setScope(null); }

const kindValue = () => root.querySelector('input[name="kind"]:checked').value;

function setKind(kind) {
  if (kind === "task") kind = "question";
  for (const r of root.querySelectorAll('input[name="kind"]')) r.checked = r.value === kind;
  kindHint();
  renderTarget();
}

// targetId names what the composer sends to now: the device, the person of
// a DM, an agent asked in it, or the message being answered by hand.
function targetId() {
  if (state.dm) return state.dmAgent ? "agent:" + state.dmAgent : "dm:" + state.dm;
  if (state.answering) return "answer:" + state.answering.id;
  return state.data ? "device:" + state.data.peer + (state.deviceAgentID && kindValue() !== "message" ? ":agent:" + state.deviceAgentID : "") : "";
}

const deviceAgentMissing = () => !!state.deviceAgentID && !state.answering && kindValue() !== "message" &&
  (!state.targetCatalog || state.targetCatalog.loading || state.targetCatalog.error || !(state.targetCatalog.agents || []).some(a => a.id === state.deviceAgentID && a.harness && (!directBinding(state.data).key || a.host_key === directBinding(state.data).key)));
function chooseDeviceAgent(id) {
  if (state.sending) return;
  const binding=directBinding(state.data);
  if(id!==binding.id){newConversationDialog({host:binding.host,id});return false;}
  state.deviceAgentID = id;
  keepDraft(); syncComposer(); kindHint();
}
async function loadTargetCatalog() {
  const t = state.data, gen = state.gen, key = state.draftKey, host = currentHost;
  if (!t || state.dm) return;
  const address=directBinding(t).host;
  const seq = state.targetCatalogSeq = (state.targetCatalogSeq || 0) + 1;
  const current = () => gen === state.gen && key === state.draftKey && state.data && directBinding(state.data).host === address && seq === state.targetCatalogSeq;
  state.targetCatalog = { host: address, loading: true, agents: [] }; syncComposer(); kindHint();
  try {
    const agents = await readAgentCatalog(address, host);
    if (current()) state.targetCatalog = { host: address, agents };
  } catch (e) { if (current()) state.targetCatalog = { host: address, agents: [], error: e.message }; }
  if (current()) { syncComposer(); kindHint(); renderBody(false); }
}
function renderAgentTarget() {
  const box = $("agent-target");
  if (!box) return;
  const d = state.dmData, t = state.data;
  const mentioned = state.dm ? validMentions(state.mentions, $("body").value) : []; // the exact people this draft mentions
  box.hidden = state.dm ? !d || (dmHumanGuest(d) && !state.dmAgent || (!(d.agents || []).some(a => !["dismissed", "declined"].includes(a.state)) && !state.dmAgent)) && !mentioned.length : !t || !!state.answering || kindValue() === "message";
  if (box.hidden) { fill(box); return; }
  if (state.dm) {
    const a = agentOf(state.dmAgent);
    fill(box, state.dmAgent && !mentioned.some(s => mentionAgentPIDs(s).length) && el("span", { class: "addressed-assistant", title: (a?.agent_id || state.dmAgent) + " · " + (a?.host.address || "unavailable") + " · participation " + state.dmAgent },
      "@" + (a ? agentName(a) : "Selected assistant unavailable"),
      el("button", { type: "button", class: "text-btn", disabled: state.sending, "aria-label": "Remove addressed assistant", onclick: () => { const reply = state.dmReply; setDMAgent(null); if (reply) setDMReply(reply, true); retargetDraft(); keepDraft(); } }, "×")),
      mentioned.map(s => el("span", { class: "addressed-assistant mentioned-person", title: "@" + s.name + (s.role ? " · " + s.role : "") },
        "@" + s.name,
        el("button", { type: "button", class: "text-btn", disabled: state.sending, "aria-label": "Make @" + s.name + " plain text", onclick: () => { state.mentions = (state.mentions || []).filter(x => x !== s);
          if (mentionAgentPIDs(s).length) state.dmAgent = selectedAgentPIDs($("body").value,state.mentions,null)[0] || null;
          keepDraft(); renderAgentTarget(); syncComposer(); } }, "×"))),
      el("button", { type: "button", class: "text-btn", disabled: state.sending, onclick: openMentionPicker }, "@ Mention"));
    box.append(...selectedModelReports());
    return;
  }
  const catalog = state.targetCatalog, selected = state.deviceAgentID || "", agents = catalog && catalog.host === directBinding(t).host ? catalog.agents || [] : [];
  fill(box, el("button", {type: "button", class: "text-btn", disabled: state.sending,
    title: selected || "Choose a configured agent", onclick: () => {
      const gen = state.gen, key = state.draftKey;
      const choose = id => { if (gen !== state.gen || key !== state.draftKey) return; if(chooseDeviceAgent(id)===false)return; $("dialog").close(); $("body").focus(); };
      dialog({title: "Address an assistant on " + t.peer, body: [
        !agents.some(a=>a.harness) && el("p",{class:"hint"},"No configured agents are available. Update or configure an agent on this device."),
        agents.filter(a=>a.harness).map(a => el("div",{},el("button", {type: "button", class: "btn", title: a.id + " · " + a.host, onclick: () => choose(a.id)}, catalogLabel(a, agents)),ownModelReport(a.host,a.id))),
        el("button", {type: "button", class: "text-btn", disabled: catalog?.loading, onclick: async () => { await loadTargetCatalog(); $("dialog").close(); }}, "Refresh agents"),
        catalog?.error && el("p", {class: "error"}, catalog.error)], ok: "Close", run: async () => {}});
    }}, selected ? "@" + namedAgentLabel(selected, t.peer) + (deviceAgentMissing() && catalogName(selected, t.peer) ? " · unavailable" : "") : "Address assistant…"), ownModelReport(t.peer,selected), catalog?.error && el("p", {class: "error", role: "alert"}, catalog.error));

}

// Reply destination is explicitly selected, independent of the addressed executor.
async function localReceiverCatalog(host, expected) {
  const v = await api("/api/agents", undefined, host);
  if (!v.local || v.host !== expected || !Array.isArray(v.agents) || v.agents.some(a => !a.record || a.record.host !== expected || !/^[0-9a-f]{32}$/.test(a.record.id))) throw new Error("Local assistant list does not match this workspace's native host.");
  return v.agents.filter(a => a.enabled && a.responder?.ready);
}
async function localReplySessions(host, expected) {
  const v = await api("/api/reply-sessions", undefined, host);
  if (!v.local || v.host !== expected || !Array.isArray(v.sessions) || v.sessions.some(s => !s || !/^[A-Za-z0-9_-]{1,128}$/.test(s.handle) || !["pi", "omp", "codex", "claude"].includes(s.harness) || typeof s.label !== "string" || typeof s.active !== "boolean")) throw new Error("Native session list does not match this workspace's host.");
  return v.sessions;
}
function receiverOwnDevices(person) {
  if (person?.state !== "self" || !Array.isArray(person.devices)) return [];
  return person.devices.filter(d => typeof d.address === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{8}){3}$/.test(d.fingerprint || ""));
}
function receiverCapture() {
  const o = state.overview, person = o?.person;
  return { address: o?.me?.address, person: person && { person: person.person, state: person.state, devices: receiverOwnDevices(person).map(d => ({ address: d.address, fingerprint: d.fingerprint })) }, host: state.replyReceiverHost && { ...state.replyReceiverHost } };
}
function receiverHostProof(choice, context) {
  if (!choice || !context?.address || !receiverOwnDevices(context.person).some(d => d.address === context.address) || !receiverOwnDevices(context.person).some(d => d.address === choice.address && d.fingerprint === choice.fingerprint)) throw new Error("Selected reply host is not a current own device with that exact key. Your original choice stays; nothing sent.");
}
async function remoteReplySessions(host, choice) {
  const v = await api("/api/reply-sessions?host=" + encodeURIComponent(choice.address) + "&host_key=" + encodeURIComponent(choice.fingerprint), undefined, host);
  if (v.local !== false || v.host !== choice.address || v.host_key !== choice.fingerprint || !["pending", "ready", "unavailable"].includes(v.status) || !Array.isArray(v.sessions) || v.sessions.some(s => !s || !/^[A-Za-z0-9_-]{1,128}$/.test(s.handle) || !["pi", "omp", "codex", "claude"].includes(s.harness) || typeof s.label !== "string" || typeof s.active !== "boolean") || new Set(v.sessions.map(s => s.handle)).size !== v.sessions.length || v.status !== "ready" && v.sessions.length) throw new Error("Remote registration snapshot does not match the exact selected host key.");
  return { ...v, sessions: v.sessions.filter(s => s.harness !== "claude") }; // Claude product receipt gate remains separate
}
function chooseReplyHost(address) {
  if (state.sending) return;
  const d = receiverOwnDevices(state.overview?.person).find(d => d.address === address);
  if (address !== state.overview?.me?.address && !d) return;
  state.replyReceiverHost = address === state.overview.me.address ? null : { address: d.address, fingerprint: d.fingerprint };
  state.receiverCatalog = null; state.receiverCatalogSeq++;
  keepDraft(); renderReplyReceiver(); // retained receiver is never silently retargeted
}
async function loadReceiverCatalog() {
  const context = receiverCapture(), choice = context.host;
  if (!choice && !state.overview?.reply_receivers) return;
  const host = currentHost, ws = wsNow(), gen = state.gen, key = state.draftKey, address = choice?.address || state.overview.me.address, sessionsSupported = !!state.overview.reply_sessions, seq = ++state.receiverCatalogSeq;
  const current = () => gen === state.gen && ws === wsNow() && host === currentHost && key === state.draftKey && seq === state.receiverCatalogSeq && JSON.stringify(choice) === JSON.stringify(state.replyReceiverHost);
  state.receiverCatalog = { loading: true, host: address, remote: !!choice, fingerprint: choice?.fingerprint, agents: [], sessions: [] };
  renderReplyReceiver();
  try {
    if (choice) {
      receiverHostProof(choice, context);
      const [records, snapshot] = await Promise.all([readAgentCatalog(address, host), remoteReplySessions(host, choice)]);
      if (current()) state.receiverCatalog = { host: address, remote: true, fingerprint: choice.fingerprint, agents: records.map(record => ({ record })), sessions: snapshot.sessions, status: snapshot.status, detail: snapshot.detail, at: snapshot.at };
    } else {
      const [agents, sessions] = await Promise.all([localReceiverCatalog(host, address), sessionsSupported ? localReplySessions(host, address) : []]);
      if (current()) state.receiverCatalog = { host: address, agents, sessions };
    }
  } catch (e) { if (current()) state.receiverCatalog = { host: address, remote: !!choice, fingerprint: choice?.fingerprint, agents: [], sessions: [], error: e.message }; }
  if (current()) renderReplyReceiver();
}
async function loadReceiverBindings() {
  const host = currentHost, ws = wsNow(), gen = state.gen;
  try { const rows = await api("/api/reply-receivers", undefined, host); if (gen === state.gen && ws === wsNow() && host === currentHost && Array.isArray(rows)) { state.receiverBindings = rows; renderReceiverStatus(); } }
  catch (_) { if (gen === state.gen && ws === wsNow()) { state.receiverBindings = []; renderReceiverStatus(); } }
}
function chooseReplyReceiver(id) {
  if (state.sending) return;
  const a = state.receiverCatalog?.agents.find(a => a.record.id === id), session = state.receiverCatalog?.sessions?.find(s => "session:" + s.handle === id);
  if (id && !a && !session) return;
  state.replyReceiver = session ? { kind: "live_session", session_handle: session.handle, label: session.label || session.harness + " session", harness: session.harness, host: state.receiverCatalog.host, ...(state.receiverCatalog.remote ? { fingerprint: state.receiverCatalog.fingerprint } : {}), workspace: wsNow() } : a ? { kind: "managed_agent", agent_id: id, label: a.record.label, host: a.record.host, ...(state.receiverCatalog.remote ? { fingerprint: state.receiverCatalog.fingerprint } : {}), workspace: wsNow(), instructions: "", mode: "" } : null;
  keepDraft(); renderReplyReceiver();
}
function chooseReplyBackup(id) {
  if (state.sending || state.replyReceiver?.kind !== "live_session") return;
  if (id && !["pi", "omp", "codex"].includes(state.replyReceiver.harness)) return;
  const agent = state.receiverCatalog?.agents?.find(a => a.record.id === id);
  if (id && !agent) return;
  const { on_close, ...receiver } = state.replyReceiver;
  state.replyReceiver = id ? { ...receiver, on_close: { agent_id: id, label: agent.record.label, instructions: "", mode: "", configuration: JSON.stringify(state.receiverCatalog.remote ? agent.record : agent.responder) } } : receiver;
  if (!id && on_close && receiver.harness === "claude") {
    const error = $("compose-error"), obsolete = "Automatic backup after Claude closes is unavailable. Replies stay with this session. Remove the backup or choose another receiver before sending.";
    if (error.textContent === obsolete || error.textContent === obsolete + " Your files are still here.") error.textContent = "";
  }
  keepDraft(); renderReplyReceiver();
}
async function prepareReplyReceiverSelection(selected, host, workspace, supported, sessionsSupported, context = null) {
  if (selected?.on_close && selected.harness === "claude") throw new Error("Automatic backup after Claude closes is unavailable. Replies stay with this session. Remove the backup or choose another receiver before sending.");
  const remote = context?.host;
  if (remote) {
    receiverHostProof(remote, context);
    if (selected && (selected.workspace !== workspace || selected.host !== remote.address || selected.fingerprint !== remote.fingerprint)) throw new Error("Selected receiver belongs to another host or workspace. Choose it explicitly; your draft stays.");
    const backup = selected?.on_close && { ...selected.on_close };
    if (backup && selected.kind !== "live_session") throw new Error("Closed-session backup requires an exact native reply session.");
    let receiver = { kind: "human", host: { ...remote } };
    if (selected) {
      if (selected.kind === "live_session") {
        const snapshot = await remoteReplySessions(host, remote);
        if (snapshot.status !== "ready" || !snapshot.sessions.some(s => s.handle === selected.session_handle && s.harness === selected.harness)) throw new Error(snapshot.detail || "Selected remote session snapshot is pending or unavailable. Nothing sent; no default was chosen.");
        receiver = { kind: "live_session", session_handle: selected.session_handle, host: { ...remote } };
      } else if (selected.kind === "managed_agent") {
        if (!selected.instructions?.trim() || !["question", "task"].includes(selected.mode)) throw new Error("Write original continuation instructions and choose question or task mode.");
        const agents = await readAgentCatalog(remote.address, host);
        if (!agents.some(a => a.id === selected.agent_id)) throw new Error("Selected remote assistant is no longer published on this host. Nothing sent; no default was chosen.");
        receiver = { kind: "managed_agent", agent_id: selected.agent_id, instructions: selected.instructions, mode: selected.mode, host: { ...remote } };
      } else throw new Error("Unsupported selected reply receiver.");
      if (backup) {
        if (!backup.instructions?.trim() || !["question", "task"].includes(backup.mode)) throw new Error("Write original backup instructions and choose question or task mode.");
        const agents = await readAgentCatalog(remote.address, host), agent = agents.find(a => a.id === backup.agent_id);
        if (!agent || JSON.stringify(agent) !== backup.configuration) throw new Error("Selected backup public record changed or is unavailable. Choose it again explicitly; no default was chosen.");
        receiver.on_close = { agent_id: backup.agent_id, instructions: backup.instructions, mode: backup.mode };
      }
    }
    const fresh = await api("/api/overview", undefined, host);
    if (fresh.me?.address !== context.address || fresh.person?.person !== context.person.person) throw new Error("Reply receiver workspace identity changed. Nothing sent; original draft stays.");
    receiverHostProof(remote, { address: fresh.me.address, person: fresh.person });
    return receiver;
  }
  if (!selected) return supported ? { kind: "human" } : null;
  const backup = selected.on_close && { ...selected.on_close };
  if (backup && selected.kind !== "live_session") throw new Error("Closed-session backup requires an exact native reply session.");
  if (!supported || selected.workspace !== workspace || selected.fingerprint) throw new Error("Selected reply assistant is unavailable in this workspace. Your draft stays here.");
  if (selected.kind === "live_session") {
    if (!sessionsSupported) throw new Error("Native session continuation is unavailable in this workspace. Your draft stays here.");
    const sessions = await localReplySessions(host, selected.host);
    const session = sessions.find(s => s.handle === selected.session_handle);
    if (!session || session.harness !== selected.harness) throw new Error("Selected native reply session is not registered here with that harness. Nothing sent; no default was chosen.");
    const receiver = { kind: "live_session", session_handle: selected.session_handle };
    if (backup) {
      if (!backup.instructions?.trim() || !["question", "task"].includes(backup.mode)) throw new Error("Write original backup instructions and choose question or task mode.");
      const agents = await localReceiverCatalog(host, selected.host), agent = agents.find(a => a.record.id === backup.agent_id);
      if (!agent) throw new Error("Selected backup assistant is no longer enabled on this host. Nothing sent; no default was chosen.");
      if (JSON.stringify(agent.responder) !== backup.configuration) throw new Error("Selected backup assistant configuration changed. Choose it again explicitly. Nothing sent; no default was chosen.");
      receiver.on_close = { agent_id: backup.agent_id, instructions: backup.instructions, mode: backup.mode };
    }
    return receiver;
  }
  if (!selected.instructions.trim() || !["question", "task"].includes(selected.mode)) throw new Error("Write original local continuation instructions and choose question or task mode.");
  const agents = await localReceiverCatalog(host, selected.host);
  if (!agents.some(a => a.record.id === selected.agent_id)) throw new Error("Selected reply assistant is no longer enabled on this host. Nothing sent; no default was chosen.");
  return { kind: "managed_agent", agent_id: selected.agent_id, instructions: selected.instructions, mode: selected.mode };
}
function renderReplyReceiver() {
  const box = $("reply-receiver"); if (!box) return;
  box.hidden = !state.dmData && !state.data || !!state.answering || !!state.dmAgent && (dmHumanGuest() || (state.dmData?.guests || []).some(g => g.state === "active")); // a request with guests present names its assistant only
  $("receiver-options").hidden = box.hidden;
  if (box.hidden) { fill(box); renderReceiverStatus(); return; }
  const selected = state.replyReceiver, catalog = state.receiverCatalog, choice = state.replyReceiverHost, supported = !!state.overview?.reply_receivers || !!choice;
  const address = choice?.address || state.overview?.me?.address, devices = receiverOwnDevices(state.overview?.person);
  const catalogMatches = catalog?.host === address && (!choice || catalog.fingerprint === choice.fingerprint);
  const live = selected?.kind === "live_session", managed = selected?.kind === "managed_agent", backup = live && selected.on_close, claudeBackup = live && selected.harness === "claude";
  $("receiver-summary").textContent = "Reply receiver · " + (selected ? selected.label + (live ? " (" + selected.harness + " session · " + selected.session_handle.slice(0, 8) + ")" : "") + " on " + selected.host + (managed ? selected.mode ? " · " + selected.mode : " · choose mode" : "") : "Me (human)" + (choice ? " on " + choice.address : "")) + (live ? backup ? " · backup " + backup.label + " · " + (backup.mode || "choose mode") : " · no backup" : "");
  if (supported && (!catalog || !catalogMatches)) { if (state.draftKey !== null) loadReceiverCatalog(); return; }
  const selectedMatches = !selected || selected.host === address && (!choice ? !selected.fingerprint : selected.fingerprint === choice.fingerprint);
  const agents = supported && catalogMatches ? catalog?.agents || [] : [], sessions = supported && catalogMatches ? catalog?.sessions || [] : [], selectedSession = live && selectedMatches && sessions.find(s => s.handle === selected.session_handle);
  const picker = el("select", { id: "receiver-picker", "aria-label": "Reply receiver", disabled: state.sending,
    onchange: e => chooseReplyReceiver(e.currentTarget.value) },
    el("option", { value: "", selected: !selected }, "Me (human)"),
    agents.map(a => el("option", { value: a.record.id, selected: selectedMatches && selected?.agent_id === a.record.id, title: a.record.id }, a.record.label + " · " + a.record.host)),
    sessions.map(s => el("option", { value: "session:" + s.handle, selected: selectedMatches && live && selected.session_handle === s.handle, title: "Registration metadata; not an online check" }, (s.label || s.harness + " session") + " (" + s.harness + " · " + s.handle.slice(0, 8) + ") · " + catalog.host + (s.active ? " · registered" : " · inactive registration"))),
    selected && (!selectedMatches || (live ? !selectedSession : !agents.some(a => a.record.id === selected.agent_id))) && el("option", { value: live ? "session:" + selected.session_handle : selected.agent_id, selected: true }, selected.label + " · unavailable"));
  const focused = (root.getRootNode().activeElement || null), editing = focused?.id === "receiver-instructions" || focused?.id === "receiver-backup-instructions", start = editing && focused.selectionStart, end = editing && focused.selectionEnd;
  const instruction = managed && Object.assign(el("textarea", { id: "receiver-instructions", rows: 2, maxlength: 4096, disabled: state.sending, oninput: e => { state.replyReceiver = { ...state.replyReceiver, instructions: e.currentTarget.value }; keepDraft(); } }), { value: selected.instructions });
  const hostPicker = el("select", { id: "receiver-host", "aria-label": "Reply receiver device", disabled: state.sending,
    onchange: e => chooseReplyHost(e.currentTarget.value) },
    el("option", { value: state.overview?.me?.address, selected: !choice }, "This device · " + state.overview?.me?.address),
    devices.filter(d => d.address !== state.overview.me.address).map(d => el("option", { value: d.address, selected: choice?.address === d.address && choice.fingerprint === d.fingerprint, title: d.fingerprint }, d.address)),
    choice && !devices.some(d => d.address === choice.address && d.fingerprint === choice.fingerprint) && el("option", { value: choice.address, selected: true, title: choice.fingerprint }, choice.address + " · selected key unavailable"));
  fill(box, el("label", { for: "receiver-host" }, "Reply receiver device"), hostPicker,
    el("label", { for: "receiver-picker" }, "Reply receiver"), picker,
    supported && el("button", { type: "button", class: "text-btn", disabled: state.sending || catalog?.loading, onclick: loadReceiverCatalog }, choice ? "Refresh receivers" : "Refresh local receivers"),
    !supported && el("p", { class: "hint" }, "This browser runs no local assistants. Choose a current own device explicitly to receive replies there."),
    catalog?.loading && el("p", { class: "hint" }, choice ? "Loading selected host records…" : "Loading local receivers…"),
    catalog?.error && el("p", { class: "error", role: "alert" }, catalog.error),
    choice && el("p", { class: "hint" }, catalog?.status === "ready" ? "Authenticated registration snapshot; not an online check. Selected host decides approval and exact native configuration." : "Registration snapshot " + (catalog?.status || "pending") + ". Refresh explicitly after its verified reply; no receiver or default is selected automatically."),
    choice && catalog?.detail && el("p", { class: "hint" }, catalog.detail),
    managed && [el("label", { for: "receiver-instructions" }, choice ? "Original continuation instructions" : "Original local continuation instructions"), instruction,
      el("label", { for: "receiver-mode" }, choice ? "Continuation mode" : "Local continuation mode"),
      el("select", { id: "receiver-mode", "aria-label": choice ? "Continuation mode" : "Local continuation mode", disabled: state.sending, onchange: e => { state.replyReceiver = { ...state.replyReceiver, mode: e.currentTarget.value }; keepDraft(); renderReplyReceiver(); } },
        el("option", { value: "", selected: !selected.mode }, "Choose question or task"),
        el("option", { value: "question", selected: selected.mode === "question" }, "Question"),
        el("option", { value: "task", selected: selected.mode === "task" }, "Task")),
      el("p", { class: "hint" }, selected.label + " runs on " + selected.host + " when a verified correlated reply arrives. Send delegates these original instructions once; reply text grants no permissions. " + (selected.mode === "task" ? "Local task actions use this assistant's normal permissions." : "Local question mode uses this assistant's normal question permissions."))]);
  if (live) {
    box.append(el("p", { class: "hint" }, selectedSession ? (selectedSession.active ? "Registered native adapter; registration is not proof the session is online. " : "Inactive native adapter; registration alone does not prove clean closure. ") + "This receives correlated replies into the existing " + selected.harness + " session on " + selected.host + ", under that session's own task and permissions. Reply text grants no permissions." : "Selected native session is unavailable in this host catalog. Your exact draft stays; no default is chosen."),
      ...(claudeBackup ? [el("p", { class: "hint" }, "Automatic backup after Claude closes is unavailable. Replies stay with this session." + (backup ? " Remove the backup or choose another receiver before sending." : "")),
        ...(backup ? [el("p", { class: "error", role: "alert" }, "Retained unsupported backup · " + backup.label + ". Remove it or change receiver explicitly before sending; your original draft and files stay."),
          el("button", { type: "button", class: "text-btn", disabled: state.sending, onclick: () => chooseReplyBackup("") }, "Remove unsupported backup")] : [])] : [
        el("label", { for: "receiver-backup-picker" }, choice ? "If this session closes · optional host backup" : "If this session closes · optional local backup"),
        el("select", { id: "receiver-backup-picker", "aria-label": "Closed-session backup assistant", disabled: state.sending, onchange: e => chooseReplyBackup(e.currentTarget.value) },
          el("option", { value: "", selected: !backup }, "No backup · keep replies pending"),
          agents.map(a => el("option", { value: a.record.id, selected: backup?.agent_id === a.record.id, title: a.record.id }, a.record.label + " · " + a.record.host)),
          backup && !agents.some(a => a.record.id === backup.agent_id) && el("option", { value: backup.agent_id, selected: true }, backup.label + " · unavailable")),
        el("p", { class: "hint" }, "Only an observed clean native shutdown can hand over unclaimed replies. Unknown crash or uncertain intake stays held; viewing or reloading never starts work.")]));
    if (backup) {
      const update = (key, value) => { state.replyReceiver = { ...state.replyReceiver, on_close: { ...state.replyReceiver.on_close, [key]: value } }; keepDraft(); };
      const backupInstruction = Object.assign(el("textarea", { id: "receiver-backup-instructions", rows: 2, maxlength: 4096, disabled: state.sending || claudeBackup, oninput: e => update("instructions", e.currentTarget.value) }), { value: backup.instructions });
      box.append(el("label", { for: "receiver-backup-instructions" }, "Original backup continuation instructions"), backupInstruction,
        el("label", { for: "receiver-backup-mode" }, "Backup continuation mode"),
        el("select", { id: "receiver-backup-mode", "aria-label": "Backup continuation mode", disabled: state.sending || claudeBackup, onchange: e => { update("mode", e.currentTarget.value); renderReplyReceiver(); } },
          el("option", { value: "", selected: !backup.mode }, "Choose question or task"),
          el("option", { value: "question", selected: backup.mode === "question" }, "Question"),
          el("option", { value: "task", selected: backup.mode === "task" }, "Task")),
        el("p", { class: "hint" }, claudeBackup ? "These unsupported backup instructions are retained, not delegated. Remove the backup or change receiver explicitly." : "Send explicitly delegates these instructions to " + backup.label + " (" + backup.agent_id.slice(0, 8) + ") on " + selected.host + " after clean closure, under its normal " + (backup.mode || "chosen") + " permissions. " + (choice ? "The selected host verifies and accepts its actual configuration; this browser sees only the published record." : "The native host freezes this exact configuration; later changes refuse, never select a default.")));
      if (editing && focused.id === "receiver-backup-instructions" && !state.sending) { backupInstruction.focus(); backupInstruction.setSelectionRange(start, end); }
    }
  }
  if (editing && focused.id === "receiver-instructions" && managed && !state.sending) { instruction.focus(); instruction.setSelectionRange(start, end); }
  renderReceiverStatus();
}
function renderReceiverStatus() {
  const box = $("receiver-status"); if (!box) return;
  const messages = (state.dm ? state.dmData?.messages : state.data?.messages) || [];
  const ids = new Set(messages.flatMap(m => [m.id, m.lid]).filter(Boolean));
  const rows = (state.receiverBindings || []).filter(b => state.dm ? b.conv === state.dm : !b.conv && ids.has(b.request_ref)).slice(-3);
  box.hidden = !rows.length;
  const words = { pending: "Waiting for correlated reply", running: "Running locally", completed: "Local continuation completed", canceled: "Canceled", uncertain: "Uncertain · local review needed", refused: "Refused · original selection kept", accepted: "Accepted · completion unconfirmed" };
  const liveWords = { pending: "Pending native session intake; no unattended handoff proven", accepted: "Accepted into native session; effects completion unconfirmed", completed: "Native input processed; effects completion unconfirmed", canceled: "Canceled", refused: "Refused · exact session binding kept", uncertain: "Uncertain native intake · local review needed" };
  fill(box, rows.map(b => {
    const matches = messages.filter(m => m.dir === "out" && !m.excerpt_pid && (m.id === b.request_ref || m.lid === b.request_ref));
    const request = matches.length === 1 ? matches[0] : null;
    const caption = request && firstLine(request.body || "Files: " + (request.attachments || []).map(f => f.name).join(", "), 80);
    const remote = !!b.receiver?.host;
    const status = request?.state === "receiver_waiting" ? "Awaiting selected-host approval and Ready; original request not sent" : b.receiver?.kind === "human" ? "Replies remain for you; no automatic continuation" : b.receiver?.kind === "live_session" ? liveWords[b.state] || "Native session state " + b.state + "; effects completion unconfirmed" : (remote ? { ...words, running: "Running on selected host", completed: "Selected-host continuation completed", uncertain: "Uncertain · selected-host review needed" } : words)[b.state] || b.state;
    return el("p", { class: "hint", "data-request": b.request_ref },
      el("span", { class: "receiver-request", title: b.request_ref }, "Request " + (caption ? "“" + caption + "” · " : "") + b.request_ref.slice(0, 8)),
      b.label + " on " + b.host + " · " + status + (b.detail ? ": " + b.detail : "") + ". This is continuation state reported by this provider, separate from delivery.",
      b.receiver?.on_close && el("span", { class: "receiver-request" },
        ({ preauthorized: "Backup preauthorized; not handed over", held: "Backup held; no safe handoff", handed_over: "Handed over to selected backup; effects completion unconfirmed" }[b.handoff_state] || "Backup state unconfirmed; no handoff claimed") + " · " + (b.handoff_label || "Selected assistant") + " (" + b.receiver.on_close.agent_id.slice(0, 8) + ") on " + b.host));
  }));
}

// renderTarget says, above the text, exactly who gets what is typed and
// how, and names it on the Send button. It reads the same state a send
// reads, so what it shows is what goes out.
function renderTarget() {
  scheduleUI?.update();
  renderAgentTarget();
  renderReplyReceiver();
  const set = (to, how, verb) => { $("to-name").textContent = to; $("to-how").textContent = how; $("send-label").textContent = verb; };
  if (state.dm) {
    const d = state.dmData;
    if (!d) { set("", "", "Send"); return; }
    if (humanGroup(d) && !state.dmAgent) {
      const guestNames = (d.guests || []).filter(g => g.state === "active" && !g.host_here).map(g => g.host.label);
      set(d.title, (d.frozen ? "· Last verified audience: " : "· ") + (d.members || []).map(p => p.state === "self" ? "You" : p.label).join(", ") + (guestNames.length ? " · Guests: " + joinedNames(guestNames) : "") + (guestVisit(d) === "active" ? " · You are a guest, not a member" : guestVisit(d) ? " · " + guestVisitText(d) : "") + (state.dmReply ? " · reply" : "") + (topicFresh[d.id] ? " · starts a new topic" : ""), "Send to " + d.title); return;
    }
    if (state.dmAgent) {
      const a = agentOf(state.dmAgent);
      const who = a ? agentName(a).replace(/^Your/, "your") : "an agent no longer in this DM";
      const task = kindValue() === "task";
      set(who + (a ? " (on " + a.host.address + ")" : ""),
        askGone() ? "· cannot be asked now" : task ? "· a task: it runs on " + a.host.address + " once accepted, or by standing permission" : "· a question: that agent answers it",
        (task ? "Give task to " : "Ask ") + who);
      return;
    }
    const guestNames = dmHumanGuest(d) ? (d.guests || []).filter(g => g.state === "active" && !g.host_here).map(g => g.host.label) : (d.guests || []).filter(g => g.can_send && !g.host_here).map(g => g.host.label);
    const audience = joinedNames(dmHumanGuest(d) ? guestAudienceNames(d) : [d.peer.label, ...guestNames]);
    set(audience, (state.dmReply ? "· replying to “" + firstLine(state.dmReply.body, 40) + "”" : topicFresh[d.id] ? "· starts a new topic" : "") + (guestNames.length ? " · includes accepted guests" : dmHumanGuest(d) ? " · conversation message" : d.audience_pending ? " · private here; other devices may still be updating" : ""), guestNames.length || dmHumanGuest(d) ? "Send" : "Send to " + d.peer.label);
    return;
  }
  const t = state.data;
  if (!t) { set("", "", "Send"); return; }
  if (state.answering) { set(whoText(t.peer), "· your answer to their " + (kindTag[state.answering.kind] || "message").toLowerCase(), "Send answer"); return; }
  const last = t.messages[t.messages.length - 1], k = kindValue();
  if (state.deviceAgentID && k !== "message") {
    const id = state.deviceAgentID, agent = state.targetCatalog && (state.targetCatalog.agents || []).find(a => a.id === id);
    const name = namedAgentOn(id, t.peer);
    set(name, deviceAgentMissing() ? "· unavailable; draft kept" : k === "task" ? "· task permission still required" : "· a question for this agent",
      (k === "task" ? "Give task to " : "Ask ") + (agent ? agent.label : "selected agent")); return;
  }
  const to = whoText(t.peer);
  set(to, (topicFresh[t.id] ? "· starts a new topic" : last ? "· continues “" + lineOf(last, 40) + "”" : "· a new conversation") +
    (k === "task" ? " · as a task they accept first" : k === "question" ? " · as a question their responder may answer" : ""),
    k === "task" ? "Give task to " + to : k === "question" ? "Ask " + to : "Send to " + to);
}

// A draft is bound to the conversation and target it was started for
// (noteTyping). A send checks that binding first: text started for one
// recipient is never sent to another without the person looking again.
state.typedFor = null;
// retargetDraft: the person chose this target in the mention list, with the
// To line in view, so the text typed so far now belongs to it.
function retargetDraft() {
  if (mediaDraft.hasContent()) state.typedFor = { key: state.draftKey, to: targetId() };
}
function noteTyping() {
  if (!mediaDraft.hasContent()) { state.typedFor = null; return; }
  if (!state.typedFor) state.typedFor = { key: state.draftKey, to: targetId() };
}
function boundElsewhere() {
  const b = state.typedFor;
  if (!b || (b.key === state.draftKey && b.to === targetId())) return "";
  state.typedFor = null; // looked at: the next send goes where the To line says
  return "You started this text for someone else. Check the To line, then send again.";
}

// replyTo is the person's Reply on m. As in Comic it answers in m's topic (an
// armed New topic yields), and the text typed so far now belongs to the target
// the composer shows, like a choice in the mention list.
function replyTo(m, fragment) {
  if (state.dm && topicFresh[state.dm]) {
    topicFresh[state.dm] = false;
    if ((m.topic || "") !== (topicSelections[state.dm] || "")) { topicSelections[state.dm] = m.topic || ""; selectReadTopic(); renderDMBody(false); }
    topicUI.repaint();
  }
  setDMReply(m, false, fragment);
  retargetDraft();
  keepDraft();
}
// cancelReply is the composer's Cancel: the text goes to the conversation again.
function cancelReply() { setAnswering(null); setDMReply(null); setDMAgent(null); retargetDraft(); }

// setDMReply chooses the message of the open DM a new message replies to
// (or none). It is part of that DM's draft and never crosses to another.
function setDMReply(m, plain = false, fragment = m?.fragment, savedAgent) {
  if (m && (dmVisitor() || m.excerpt_pid)) return;
  if (state.dmReplyAgent && state.dmAgent === state.dmReplyAgent && m?.id !== state.dmReply?.id) { state.dmAgent = null; if (humanGroup()) refreshTyping(); } // it came only from the earlier Reply
  state.dmReplyAgent = null;
  state.dmReply = m ? { id: m.id, body: shownText(m), fragment } : null;
  state.dmPlainReply = !!m && plain;
  if (m && state.dmAgent && !composerReplyFollowup(state.dmData,state.dmAgent,topicSelections[state.dm]||"",state.overview?.me,m.id)) setDMAgent(null);
  // A Reply on an agent's answer or clarification continues that exact
  // request, as in Comic; removing the assistant (×) keeps an ordinary reply.
  const derived = m && !plain && !state.dmAgent && !state.answering && !topicFresh[state.dm] && !selectedAgentPIDs(undefined, undefined, null).length && replyFollowupAgent(state.dmData,topicSelections[state.dm]||"",state.overview?.me,m.id);
  // Live Reply may infer the target. On restore, even null is a saved
  // choice. Only an exact match can retain the Reply-linked assistant.
  if (derived && (savedAgent === undefined || savedAgent === derived)) {
    state.dmAgent = state.dmReplyAgent = derived;
    if (kindValue() === "message") setKind("question");
    if (humanGroup()) refreshTyping();
  }
  if (!m && (state.answering || state.dmAgent)) return;
  $("replying").hidden = !m;
  if (m) {
    $("replying-label").textContent = "Replying to";
    fill($("replying-text"), fragment ? formattedNodes(fragment.text,true) : firstLine(replyText(shownText(m)), 70));
  }
  renderTarget();
}

// A device answer has no signed display parent. Keep its exact source
// locally so a refreshed or restored draft cannot silently change requests.
function answerSource(t, m) {
  return JSON.stringify([t.peer, t.key.pinned, directBinding(t), t.topic?.id || t.messages[0].id,
    m.id, m.from, m.from_key, m.kind, m.topic, revisionTokenOf(m)]);
}
function canAnswer(t,m,sendingID) {
  return alive && !host.savedReadOnly && !state.dm && !!state.thread && !!t && !t.key.pending &&
    !t.frozen && !t.read_only && !t.readOnly && !m.deleted && !m._local && !m.excerpt_pid &&
    Array.isArray(m.actions) && m.actions.includes("reply") && !sends.answerPending(t.topic?.id || t.messages[0].id,m.id,sendingID);
}
function answerMatches(t,answer,sendingID) {
  const rows = t.messages.filter(m => m.id === answer.id), row = rows[0], q = answer.fragment;
  return rows.length === 1 && canAnswer(t,row,sendingID) && (!q || q.to === row.id && q.source === answerSource(t,row) &&
    quoteMatches(q, quoteLeaves(shownText(row),parseCollective)));
}
function setAnswering(m, fragment) {
  state.answering = m && { ...m, fragment };
  $("replying").hidden = !m;
  $("replying-label").textContent = "Answering";
  if (m) fill($("replying-text"), fragment ? formattedNodes(fragment.text,true) :
    (kindTag[m.kind] || "message").toLowerCase() + ": " + firstLine(replyText(shownText(m)), 70));
  syncComposer();
  kindHint();
}

// The shelf owns durable bytes only. Restore through the ordinary composer
// codec, rechecking this mount, the audience and every selected target.
let stashPanel, stashWrite;
state.closeComposerTools = () => {
  inlineQuote?.cancel();
  stashPanel?.node.close();
  $("stash-status").textContent = "";
};
function stashScope() {
  const me = state.overview?.me, w = host.workspace, t = state.dmData || state.data;
  const visit = state.readVisit, key = state.draftKey;
  if (!alive || host !== currentHost || host.savedReadOnly || !w.id || !me?.address || !me.fingerprint ||
      state.overview.device?.revoked || !key || !t || !visit || !currentReadViewShown() ||
      state.messageOpening || state.reviewOpen ||
      (host.workspaces?.active && host.workspaces.active() !== w.id)) return;
  // Keep list/delete available to the same owner if recipients change.
  const owner = state.overview.person?.person || "";
  let topic;
  if (state.dm) {
    if (visit.kind !== "dm" || visit.id !== t.id || t.id !== state.dm || key !== "dm:" + t.id) return;
    topic = topicSelections[t.id] || "";
    if (topic && !t.topics?.some(x => x.id === topic)) return;
  } else {
    if (visit.kind !== "thread" || !state.thread || key !== (t.topic?.id || t.messages[0]?.id)) return;
    topic = t.topic?.id;
  }
  return JSON.stringify(["classic", w.id, w.endpoint || "", w.realm || "", me.address, me.fingerprint, key, topic || "", owner]);
}
function stashContext() {
  const scope = stashScope(), visit = state.readVisit, handle = host.workspace.handle;
  if (!scope) return;
  const current = () => alive && visit === state.readVisit && host.workspace.handle === handle && scope === stashScope();
  return { current, shelf: stashShelf(scope, current) };
}
function stashOccupied() {
  return !!(mediaDraft.hasContent() || state.files.length || state.dmReply || state.dmAgent || state.answering ||
    state.replyReceiver || state.replyReceiverHost || topicFresh[state.dm || state.thread]);
}
function stashSnapshot() {
  const { files, ...draft } = composerDraft();
  if (draft.reply) draft.reply = { id: draft.reply.id, fragment: draft.reply.fragment };
  if (draft.answering) draft.answering = { id: draft.answering.id, fragment: draft.answering.fragment };
  if (!state.dm) draft.newTopic = !!topicFresh[state.thread];
  return { draft: structuredClone(draft), files: files.slice() };
}
function stashTargets(draft) {
  const t = state.dmData || state.data;
  const unavailable = () => { throw Error("The original reply, topic or recipient is unavailable. Nothing was changed."); };
  if (t.frozen || t.read_only || t.readOnly || t.audience_pending || groupContextWaiting() || (dmHumanGuest(t) && !guestAuthor(t))) unavailable();
  const device = p => {
    if (!p?.address || !["pinned", "self"].includes(p.state)) unavailable();
    const pin = (person, address) => {
      const matches = (person.devices || []).filter(d => d.address === address);
      const direct = person.address === address ? person.fingerprint : undefined;
      if (matches.length > 1 || (matches.length && direct && matches[0].fingerprint !== direct)) unavailable();
      return direct || matches[0]?.fingerprint;
    };
    const fingerprint = pin(p,p.address);
    if (!fingerprint) unavailable();
    const known = p.person && (state.overview.person?.person === p.person ? state.overview.person :
      state.overview.people?.find(x => x.person === p.person));
    if (known) {
      if (!["pinned", "self"].includes(known.state) || pin(known,p.address) !== fingerprint) unavailable();
    }
    return [p.person, p.address, fingerprint];
  };
  const parentId = draft.reply?.id || draft.answering?.id;
  let parent, binding;
  if (parentId) {
    // Exact stored IDs take precedence. Only our outgoing copies can
    // change their physical ID while retaining the original logical ID.
    let rows = t.messages.filter(m => m.id === parentId);
    if (!rows.length && state.dm) rows = t.messages.filter(m => m.dir === "out" && m.lid === parentId);
    const m = rows[0];
    if (rows.length !== 1 || m.deleted || m._local || m.excerpt_pid) unavailable();
    parent = [parentId, m.dir, m.from, m.from_key, m.claimed_key, m.pid, m.kind, m.send_group_author, revisionTokenOf(m)];
    if (draft.reply) {
      draft.reply.id = m.id;
      const follow = draft.agent && composerReplyFollowup(t, draft.agent, draft.topic, state.overview.me, m.id);
      parent.push(follow?.ref, follow?.target);
    }
  }
  if (state.dm) {
    if (draft.topic !== (topicSelections[t.id] || "") || !draftFitsDM(draft, t, draft.topic)) unavailable();
  } else {
    // Even a plain device topic can name the original host separately
    // from the peer. Preserve both pins without changing send routing.
    binding = directBinding(t);
    if (t.topic?.agent_host) binding.host = t.topic.agent_host;
    const trust = binding.host === t.peer ? t.key : t.agent_host_key;
    if (!t.peer || !t.key?.pinned || t.key.pending || !trust?.pinned || trust.pending || binding.key !== trust.pinned ||
        (binding.host === state.overview.me.address && trust.pinned !== state.overview.me.fingerprint) ||
        draft.agent_id !== binding.id || draft.reply || draft.answering &&
        !answerMatches(t,draft.answering)) unavailable();
  }
  const agents = selectedAgentPIDs(draft.text, draft.mentions, draft.agent).map(pid => {
    const a = agentOf(pid);
    if (!a?.can_ask || a.state !== "active") unavailable();
    return [pid, device(a.host), a.agent_id, a.topic];
  });
  if (draft.agent && agents[0]?.[0] !== draft.agent) unavailable();
  const choice = draft.reply_receiver_host, receiver = draft.reply_receiver;
  if (choice) receiverHostProof(choice, receiverCapture());
  if (receiver && (receiver.workspace !== wsNow() || receiver.host !== (choice?.address || state.overview.me.address) ||
      receiver.fingerprint !== choice?.fingerprint)) unavailable();
  const people = humanGroup(t) || dmVisitor(t) || dmHumanGuest(t) ? t.members : [t.peer];
  const guests = (t.guests || []).filter(g => g.state === "active" && (g.topic == null || !draft.newTopic && g.topic === draft.topic));
  if (state.dm && (!people?.length || people.some(p => !p?.person) || guests.some(g => !g.pid || !g.host?.person || g.audience_pending || g.host_here && !g.can_send))) unavailable();
  for (const {ref} of draft.mentions) {
    for (const r of ref.kind === "collective" ? parseCollective("agentnet:collective/"+ref.id) : [ref]) {
      if (r.kind === "person" && !people.some(p => p.person === r.id && ["self","pinned"].includes(p.state))) unavailable();
      if (r.kind === "guest" && !guests.some(g => g.pid === r.id)) unavailable();
    }
  }
  const audience = state.dm ? [t.kind || "dm", t.role || "member",
    people.map(p => humanGroup(t) ? p.person : device(p)).sort(), guests.map(g => [g.pid,device(g.host),g.host.state]).sort()] :
    [t.peer, t.key.pinned, binding];
  return JSON.stringify([parent, agents, audience]);
}
function sameComposer(before) {
  const now = stashSnapshot();
  return !state.sending && JSON.stringify(before.draft) === JSON.stringify(now.draft) &&
    before.files.length === now.files.length && before.files.every((f,i) => f === now.files[i]);
}
async function saveStash(context = stashContext()) {
  const status = $("stash-status");
  if (!context?.current()) { status.textContent = "Stashes are unavailable in this view."; return; }
  if (state.sending || stashWrite?.current() || !stashOccupied()) return;
  stashWrite = context;
  status.textContent = "Stashing message…";
  try {
    const before = stashSnapshot(), { draft, files } = before;
    if (files.some(f => f.nativeReading || f.nativeError || f.reattachRequired || !f.file?.size))
      throw Error("Wait for attachments to finish or reattach unreadable files.");
    const targets = stashTargets(structuredClone(draft));
    const copies = files.map(f => f.file.name === f.name ? f.file : new File([f.file], f.name, {type:f.file.type,lastModified:f.file.lastModified}));
    await context.shelf.add({ draft, targets }, copies);
    if (!context.current()) return;
    status.textContent = "Stashed a copy. The current draft was kept.";
    if ((context.node && !context.node.open) || !sameComposer(before) || targets !== stashTargets(draft)) return;
    closeMentions();
    keepDraft();
    const key = state.draftKey;
    if (state.drafts[key] && !deleteOutboxDraft(key, state.drafts[key])) return;
    topicFresh[state.dm || state.thread] = false;
    topicUI.repaint();
    status.textContent = "Message stashed on this device.";
  } catch (error) {
    if (context.current()) status.textContent = "Draft kept. " + (error.message || "Could not save the stash.");
  } finally {
    if (stashWrite === context) {
      stashWrite = null;
      if (alive && !context.current() && status.textContent === "Stashing message…") status.textContent = "";
    }
  }
}
async function restoreStash(panel, id) {
  const before = stashSnapshot();
  const { data, files } = await panel.shelf.read(id);
  if (!panel.node.open || !panel.current()) return;
  if (stashOccupied() || !sameComposer(before)) throw Error("The composer changed. Stash your current message first.");
  const { draft, targets } = data;
  if (targets !== stashTargets(draft)) throw Error("The original recipient or reply changed. The stash was kept.");
  const key = state.draftKey, t = state.dmData || state.data;
  if (files.length && (overLimit(files) || draft.answering)) throw Error(overLimit(files) || noFilesWhy());
  const previous = state.drafts[key];
  try {
    pushFiles(files);
    topicFresh[state.dm || state.thread] = !!draft.newTopic;
    state.drafts[key] = { ...draft, files: state.files };
    restoreDraft(key, t);
    syncComposer();
    if (mediaDraft.value() !== draft.text || state.dmReply?.id !== draft.reply?.id ||
        !samePickedQuote(state.dmReply?.fragment,draft.reply?.fragment) ||
        state.answering?.id !== draft.answering?.id || !samePickedQuote(state.answering?.fragment,draft.answering?.fragment) ||
        (state.dmAgent || null) !== (draft.agent || null) ||
        state.mentions.length !== draft.mentions.length) throw Error("Draft context changed.");
  } catch (error) {
    dropFiles(state.files);
    topicFresh[state.dm || state.thread] = false;
    if (previous) state.drafts[key] = previous; else delete state.drafts[key];
    restoreDraft(key, t);
    syncComposer();
    throw error;
  }
  topicUI.repaint();
  panel.node.close();
  $("stash-status").textContent = "Copy restored. The stash is still on this device.";
  $("body").focus();
}
function openStashes() {
  const context = stashContext();
  if (!context) { $("stash-status").textContent = "Stashes are unavailable in this view."; return; }
  if (stashPanel?.node.open || state.sending) return;
  closeMentions();
  const list = el("ul", { class: "stash-list" }), status = el("p", { role: "status" });
  const error = el("p", { role: "alert", class: "error" });
  const node = el("dialog", { class: "stash-panel", "aria-label": "Stashes" });
  const panel = stashPanel = { ...context, node };
  const current = () => node.open && panel === stashPanel && panel.current();
  const control = (text, run) => el("button", { type: "button", class: "btn", onclick: run }, text);
  const save = control("Stash current message", () => action("Stashing message…", async () => {
    await saveStash(panel);
    if (current()) await load($("stash-status").textContent);
  }));
  const retry = control("Retry", () => action("Reading stashes…", load));
  let busy = false;
  async function action(message, run) {
    if (busy || !current()) return;
    busy = true;
    error.textContent = "";
    status.textContent = message;
    try { await run(); }
    catch (e) { if (current()) { status.textContent = ""; error.textContent = e.message || "Stash storage unavailable."; retry.hidden = false; } }
    finally { busy = false; }
  }
  async function load(note = "") {
    const rows = await panel.shelf.list();
    if (!current()) return;
    const occupied = stashOccupied();
    retry.hidden = true;
    save.hidden = !occupied;
    status.textContent = [note, occupied && "Stash your current message before restoring another.", !rows.length && "No stashes here yet."].filter(Boolean).join(" ");
    fill(list, rows.map(({ id, at, data, names }) => {
      const draft = data.draft;
      const restore = control("Restore copy", () => action("Restoring…", () => restoreStash(panel, id)));
      restore.disabled = occupied;
      const remove = control("Delete…", () => {
        if (busy) return;
        fill(actions, control("Keep", () => { fill(actions, restore, remove); remove.focus(); }),
          control("Delete stash", () => action("Deleting stash…", async () => {
            await panel.shelf.remove(id);
            if (current()) await load("Stash deleted.");
          })));
        actions.firstChild.focus();
      });
      const actions = el("div", {}, restore, remove);
      return el("li", {}, el("small", {}, new Date(at).toLocaleString()),
        el("p", {}, firstLine(maskSpoilers(draft.text), 130) || "Draft without text"),
        names.length > 0 && el("p", {class:"hint"}, names.join(", ")),
        draft.answering && el("p", {class:"hint"}, draft.answering.fragment ? "Quote and answer" : "Answer"),
        draft.reply && el("p", {class:"hint"}, draft.reply.fragment ? "Quote and reply" : "Reply"),
        draft.agent && el("p", {class:"hint"}, "Addressed to an agent"), actions);
    }));
  }
  node.append(el("h2", {}, "Stashes"), el("p", { class: "hint" }, "Only on this device, for this chat or topic. Ctrl+S or ⌘S stashes a message."),
    status, error, save, retry, list, control("Close", () => node.close()));
  node.addEventListener("close", () => { if (stashPanel === panel) stashPanel = null; node.remove(); }, {once:true});
  retry.hidden = save.hidden = true;
  root.append(node);
  node.showModal();
  void action("Reading stashes…", load);
}

// keepDraft files the composer's text, kind and what it answers under the
// open conversation; restoreDraft puts a conversation's draft back, or an
// empty message.
function composerDraft() {
  const text = mediaDraft.value();
  return { text, origin:state.dm?{kind:"dm",id:state.dm,person:state.dmData?.peer?.person}:{kind:"thread",id:state.thread,binding:state.data?directBinding(state.data):undefined}, ...(state.dm?{topic:topicSelections[state.dm]||"",newTopic:!!topicFresh[state.dm]}:{}), kind: kindValue(), answering: state.answering, reply: state.dmReply, plain_reply: !!state.dmReply && !!state.dmPlainReply, agent: state.dmAgent, agent_id: state.dm ? "" : state.deviceAgentID || "", files: state.files, typedFor: state.typedFor, mentions: validMentions(state.mentions, text), reply_receiver: state.replyReceiver, ...(state.replyReceiverHost ? { reply_receiver_host: state.replyReceiverHost } : {}) };
}
function keepDraft() {
  if (state.draftKey === null) return;
  const draft = composerDraft();
  if (draft.text || draft.answering || draft.reply || draft.agent || draft.agent_id || draft.reply_receiver || draft.reply_receiver_host || draft.files.length)
    state.drafts[state.draftKey] = draft;
  else delete state.drafts[state.draftKey];
}

function restoreDraft(key, t) {
  const d = state.drafts[key];
  mediaDraft.restore(d ? d.text : "");
  state.mentions = validMentions(d && d.mentions, $("body").value); // exact as kept, or dropped visibly, never matched by name
  if (d && Array.isArray(d.mentions) && state.mentions.length < d.mentions.length) announce("Some mentions in this draft are no longer exact; their text stays.");
  state.mentionText = $("body").value;
  state.typedFor = (d && d.typedFor) || null;
  state.replyReceiver = d && d.reply_receiver || null;
  state.replyReceiverHost = d && d.reply_receiver_host || null;
  state.receiverCatalog = null;
  state.files = (d && d.files) || [];
  state.deviceAgentID = !state.dm ? directBinding(t).id || d?.agent_id || "" : "";
  renderPending();
  grow();
  setKind(d ? d.kind : !state.dm&&directBinding(t).agent ? "question" : "message");
  // Answer only what can still be answered by hand.
  const m = d?.answering && answerMatches(t,d.answering) && t.messages.find(x => x.id === d.answering.id);
  setAnswering(m || null, d?.answering?.fragment);
  // A DM's reply target comes back only if that message is in this DM.
  const r = state.dm && d && d.reply && t.messages.find((x) => x.id === d.reply.id);
  setDMReply(r || null, !!(d && d.plain_reply), d?.reply?.fragment, d?.agent || null);
  // An agent target comes back as it was, even when that agent cannot be
  // asked any more: the person, not a dismissal, moves the text elsewhere.
  // Reload snapshots retain exact mention refs even when the old single-
  // agent fallback is absent. Reconstruct that fallback before setDMAgent:
  // null means an explicit stop and would otherwise erase captured agents.
  const selected = state.dm && d && selectedAgentPIDs($("body").value, state.mentions, d.agent)[0];
  const a = selected && ((t.agents || []).find((x) => x.pid === selected) || { pid: selected });
  setDMAgent(a || null);
  if (a && d.kind === "task") setKind("task");
}

// syncComposer enables what the open conversation allows. A send on its way
// keeps Send disabled, whatever refreshes meanwhile.
function syncComposer() {
  $("stashes").disabled = state.sending || !!host.savedReadOnly;
  if (stashPanel && !stashPanel.current()) stashPanel.node.close();
  if (inlineQuote && !inlineQuote.body.isConnected) inlineQuote.cancel();
  $("mention-button").hidden = !state.dm || dmHumanGuest() && !guestAuthor(); // a guest mentions only while joined
  $("mention-button").disabled = state.sending;
  $("media-picker").hidden = !state.dm && !state.answering;
  $("mention-button").setAttribute("aria-label", "Mention a person or assistant");
  $("mention-button").title = "Mention a person or assistant (" + (mac ? "⌘2" : "Ctrl+2") + ")";
  $("mention-button").setAttribute("aria-keyshortcuts", mac ? "Meta+2" : "Control+2");
  if (state.dm) { // a DM: messages only, to the person
    const d = state.dmData;
    const revoked = !!(state.overview && state.overview.device && state.overview.device.revoked);
    const blocked = !d || !!d.frozen || revoked || (dmHumanGuest(d) && !guestAuthor(d)) || (dmVisitor(d) && !selectedAgentPIDs().some(pid => agentOf(pid)?.can_ask));
    $("composer").hidden = dmVisitor(d) && blocked;
    $("body").disabled = blocked;
    $("media-picker").disabled = blocked || state.sending || askGone();
    $("send").disabled = blocked || state.files.some(file => file.nativeReading || file.nativeError) || state.sending || askGone();
    const a = state.dmAgent && agentOf(state.dmAgent);
    // Asking an agent: a question, or a task when the invitation lets you give it tasks.
    $("kind").hidden = true;
    $("kind").disabled = blocked || state.sending || askGone();
    for (const r of root.querySelectorAll('input[name="kind"]')) {
      const l = r.value === "message" && r.closest && r.closest("label");
      if (l) l.hidden = !!state.dmAgent;
    }
    if (a && kindValue() === "message") setKind("question");
    $("attach").hidden = !filesAllowed();
    $("body").placeholder = groupContextWaiting() ? "Updating verified group details…" : !d ? "" : revoked ? "This device was removed from its server" : d.frozen ? "Nothing more can be sent in this conversation"
      : askGone() ? "This agent cannot be asked now" : a ? "Ask " + agentName(a).replace(/^Your/, "your") : dmHumanGuest(d) ? "Message " + joinedNames(guestAudienceNames(d)) : "Write to " + (humanGroup(d) ? d.title : d.peer.label);
    kindHint();
    renderTarget();
    return;
  }
  $("kind").hidden = true;
  $("attach").hidden = !filesAllowed();
  const t = state.data;
  // Question and Task only toward a device that runs an agent: a phone or a
  // browser is its person, who gets a message.
  const asks = !!t && (directBinding(t).agent || runsAgent(t.peer));
  for (const r of root.querySelectorAll('input[name="kind"]')) { const l = r.closest && r.closest("label"); if (l) l.hidden = r.value !== "message" && !asks; }
  if (t && !asks && kindValue() !== "message" && !state.answering) setKind("message");
  const blocked = !t || !!t.key.pending;
  $("body").disabled = blocked;
  $("media-picker").disabled = blocked || state.sending || !state.answering;
  $("send").disabled = blocked || state.files.some(file => file.nativeReading || file.nativeError) || state.sending || deviceAgentMissing();
  $("kind").disabled = blocked || !!state.answering;
  $("body").placeholder = !t ? "" : t.key.pending ? "Sending is blocked until you trust the new key" : "Write to " + whoText(t.peer);
  renderTarget();
}

function grow() {
  const t = $("body");
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight, window.innerHeight * 0.4) + "px";
}

async function send(ev, retry) {
  ev?.preventDefault();
  if (!retry && state.dm) { await sendDM(); return; }
  let t = retry?.t || state.data;
  if (state.sending || !t || t.key.pending) return; // only a loaded conversation with its trusted device key
  // Everything this send needs is fixed now: switching conversation or a
  // refresh while it is on its way changes none of it.
  let key = retry?.key || state.draftKey, text = retry ? retry.text : mediaDraft.value(), answering = retry ? retry.answering : state.answering, files = retry ? retry.files : answering ? [] : state.files.slice();
  if (!retry && !answering) { $("compose-error").textContent = deviceReadOnly; return; }
  if (answering?.fragment && !text.trim()) {
    $("compose-error").textContent = "Write an answer before sending.";
    return;
  }
  if (answering && (state.draftKey !== key || retry && retry.host !== currentHost ||
      !state.data || !answerMatches(state.data,answering))) {
    $("compose-error").textContent = "This request changed or cannot be answered now. Check the original request.";
    return;
  }
  const group = retry?.group || "";
  const id = retry?.id || sendID(), mentions = retry?.mentions || (state.mentions || []).slice();
  const newTopic = retry ? retry.newTopic : !!topicFresh[t.id];
  const last = sends.merge(key, t.messages).at(-1);
  const topicRoot = retry ? retry.topicRoot : newTopic ? id : last?._topicRoot || "";
  const draft = retry?.draft ? {...retry.draft,id} : { id, to: directBinding(t).host, kind: kindValue(), body: text, reply_to: newTopic?"":last ? last.id : "" };
  const agentID = retry ? draft.agent_id || "" : !answering && draft.kind !== "message" ? state.deviceAgentID || "" : "";
  if (agentID) draft.agent_id = agentID;
  if (!retry && agentID && deviceAgentMissing()) { $("compose-error").textContent = "Selected agent unavailable. Refresh agents or choose a configured agent; your draft stays here."; return; }
  let followup=retry?.followup;
  if(!retry&&!answering&&!newTopic&&draft.kind!=="message"){
    try{followup=currentDirectComposerFollowup(t,agentID,state.overview?.me);}catch(e){
      if(!(e instanceof ComposerRecovery)){ $("compose-error").textContent=e.message;return; }
      const captured=t,host=currentHost,gen=state.gen,thread=state.thread;
      const current=()=>alive&&host===currentHost&&gen===state.gen&&thread===state.thread&&!state.dm&&sameDirectAgent(captured,state.data)&&state.draftKey===key;
      try{const fresh=await api('/api/thread?id='+encodeURIComponent(thread),undefined,host);
        if(!current())return;
        if(!sameDirectAgent(captured,fresh)||directAgentKey(fresh).pending||directAgentKey(fresh).pinned!==directAgentKey(captured).pinned)throw e;
        followup=currentDirectComposerFollowup(fresh,agentID,state.overview?.me);t=fresh;
      }catch(reason){if(current())fill($("compose-error"),reason.message,el('button',{type:'button',class:'text-btn',onclick:()=>void loadThread(false)},'Refresh work status'));return;}
    }
  }
  if(!answering&&draft.kind!=="message"&&!followup&&!agentID){$("compose-error").textContent="Choose a configured agent for new work. Earlier default history stays here; your text and files are kept.";return;}
  const binding=directBinding(t);
  if(!answering&&binding.agent&&(draft.kind!=="message"&&agentID!==binding.id||binding.key!==directAgentKey(t).pinned||directAgentKey(t).pending)){ $("compose-error").textContent="This conversation's original agent or key is unavailable. Start a conversation with a current configured agent; your draft stays here.";return; }
  if(followup)draft.kind=followup.kind;
  const elsewhere = retry ? "" : boundElsewhere();
  if (elsewhere) { $("compose-error").textContent = elsewhere; return; }
  if (!retry && answering && state.files.length) { $("compose-error").textContent = noFilesWhy(); return; }
  if (!retry && files.length && overLimit(files)) { $("compose-error").textContent = overLimit(files); return; }
  // The membership this send is for: its host carries it, and only its own
  // drafts are touched when it is done, wherever the person is by then.
  const host = retry?.host || currentHost, ws = retry?.ws || wsNow(), me=retry?.me || state.overview?.me, receiverSelection = retry ? retry.receiverSelection : state.replyReceiver && { ...state.replyReceiver }, nativeReceiver = retry ? retry.nativeReceiver : !!state.overview?.reply_receivers, nativeSessions = retry ? retry.nativeSessions : !!state.overview?.reply_sessions, receiverContext = retry ? retry.receiverContext : receiverCapture();
  if (typingUI) typingUI.stop();
  if (!retry && newTopic) topicFresh[t.id] = false;
  if (retry) sends.remove(retry.id);
  startSend(key, text, files, null, answering, t, answering ? "answer" : draft.kind, () => { void send(null, {id,key,text,files,answering,t,newTopic,topicRoot,mentions,draft,receiverSelection,nativeReceiver,nativeSessions,receiverContext,followup,host,ws,me}); }, id, "", topicRoot, undefined, "", !!retry);
  if (alive) { syncComposer(); $("compose-error").textContent = ""; }
  try {
    await sends.ready(id);
    let r;
    if (answering) {
      // An earlier send can hold this one while a push withdraws reply rights.
      if (alive && currentHost === host && state.draftKey === key && (!state.data || !answerMatches(state.data,answering,id)))
        throw Error("This request changed while your answer was waiting.");
      await act({ do: "reply", id: answering.id, send_id: id, body: answerBody(answering.fragment, text) }, host);
    } else if(followup) {
      const ids=await preparedFiles(files,host);
      try{const result=await api("/api/request/followup",{id,conv:"",ref:followup.ref,attempt:followup.attempt,body:text,files:ids},host);r={id,state:"queued",detail:result.note};}finally{sentStaged(files);}
      if(topicRoot)sends.move(id,topicRoot);
      announce(r.detail);
    } else {
      if (agentID) {
        const agents = await readAgentCatalog(draft.to, host);
        if (!agents.some(a => a.id === agentID && a.harness && (!binding.key || a.host_key === binding.key))) {
          if (alive && wsNow() === ws && state.draftKey === key) state.targetCatalog = { host: draft.to, agents };
          throw new Error("Selected agent is no longer available on this computer. Nothing sent; no default was chosen.");
        }
      }
      const receiver = await prepareReplyReceiverSelection(receiverSelection, host, ws, nativeReceiver, nativeSessions, receiverContext);
      if (receiver) draft.reply_receiver = receiver;
      if (files.length) draft.files = await preparedFiles(files, host); // a failure here keeps what was handed over, for the retry
      try { r = await api("/api/send", draft, host); } finally { sentStaged(files); }
      if (topicRoot) sends.move(id, topicRoot);
      if (newTopic && alive && wsNow() === ws && state.draftKey === key) void openThread(r.id);
      announce(r.state === "receiver_waiting" ? r.detail || "Waiting for the selected reply host to accept this exact request." : r.state === "queued" ? "Sending…" : "Sent.");
    }
    sends.finish(id, r);
    files.forEach(f => f.url && URL.revokeObjectURL(f.url));
    if (alive && wsNow() === ws) void loadThread();
  } catch (e) {
    failSend(id,key,ws,text,files,null,answering,e.message,mentions,null,followup);
  } finally {
    if (alive && wsNow() === ws) { state.sending = false; syncComposer(); if (state.newVersion) updated(state.newVersion); }
    else { state.sending = false; sentElsewhere(ws); }
  }
}

function kindHint() {
  if (state.dm) {
    const a = state.dmAgent && agentOf(state.dmAgent);
    if (askGone()) {
      $("compose-hint").textContent = (a ? agentName(a) + " cannot be asked now" + (a.state_text ? " (" + a.state_text + ")" : "") : "That agent is no longer in this DM") +
        ". Your text stays here. To send it to " + (state.dmData ? state.dmData.peer.label : "the person") + " instead, remove the agent (×) first.";
      return;
    }
    if (!a && dmHumanGuest()) { $("compose-hint").textContent = guestAuthor() ? "Chat and files. Ctrl+Enter sends." : (state.dmData.guests || []).some(g => g.host_here && g.state === "invited") ? "Join before sending. Your draft stays here." : "Sending is unavailable here. Your draft stays here."; return; }
    $("compose-hint").textContent = humanGroup() && !a ? (state.dmData.frozen ? "Current group audience unavailable. Saved messages remain; nothing can be sent here now." : "") : !a ? ""
      : kindValue() === "task" ? (taskFree(a) ? "It runs on " + a.host.address + " without asking " + (a.host_here ? "you" : a.host.label) + " first."
        : a.host.label + " accepts it first, unless they already allow tasks from your key.") + " Ctrl+Enter sends."
        : (humanGroup() ? "Current group members see what you ask and what it answers. It runs on "
          : dmHumanGuest() ? "Everyone in this conversation sees what you ask and what it answers. " + a.host.label + "'s permissions decide whether it runs, on "
          : (state.dmData.guests || []).some(g => g.state === "active") ? "Everyone in this conversation sees what you ask and what it answers. It runs on "
          : "Both of you see what you ask and what it answers. It runs on ") + a.host.address + ". Ctrl+Enter sends.";
    return;
  }
  if (state.deviceAgentID && !state.answering && kindValue() !== "message") {
    $("compose-hint").textContent = deviceAgentMissing() ? "Selected agent unavailable. Your draft stays here; refresh agents or choose a configured agent."
      : kindValue() === "task" ? "Its owner accepts the task first, unless they already allow tasks from you." : "This agent may answer automatically if its owner approved you.";
    return;
  }
  $("compose-hint").textContent = state.answering
    ? "Your reply answers this " + state.answering.kind + " and takes it over from your responder. Ctrl+Enter sends."
    : {
      message: "",
      question: "Their responder may answer automatically if they approved you.",
      task: "A task runs only if they accept it, once or by standing permission for your key.",
    }[kindValue()];
}

// ---- workspaces ------------------------------------------------------------------------
//
// The host (loader.js) keeps one immutable transport per membership and
// says which one is shown. This page keeps one view per membership: the
// open conversation, drafts, what was seen, presence, a send under way.
// Switching puts the view of the workspace left into the host's state for
// it and takes the next one out; anything asynchronous started before the
// switch belongs to a generation that is over and draws nothing here.
const wsNow = () => currentHost.workspace.id;
const wsAPI = () => (currentHost && currentHost.workspaces) || null;
// savedOf is the view kept for a membership not shown now (null if none).
function savedOf(id) {
  const w = wsAPI();
  if (!w || id === wsNow() && alive) return null;
  try { return w.state(id)[skinKey] || null; } catch (e) { return null; } // disconnected: nothing kept
}
// draftsOf: a membership's drafts, shown or kept; {} for one no longer here.
const draftsOf = (id) => (alive && id === wsNow() ? state.drafts : (savedOf(id) || {}).drafts || {});
function sentElsewhere(id) { const s = savedOf(id); if (s) s.sending = false; }
const viewKeys = ["thread", "dm", "drafts", "lastSeen", "presence", "seenReported", "singlesOpen", "version", "newVersion", "contactView", "contactLimit"];
// workspaceCapture keeps the view shown now for the membership id, in the
// host's state for it (before the selection changes; once).
function workspaceCapture(id, st) {
  // Join/disconnect can capture without switching. Refresh that still-active
  // draft at the actual pre-switch hook; only suppress the switched fallback.
  if (!st || state.capturedFor === id && id !== wsNow()) return;
  keepDraft();
  const view = {};
  for (const k of viewKeys) view[k] = state[k];
  view.scroll = $("timeline").scrollTop;
  st[skinKey] = view;
  state.capturedFor = id;
}
// workspaceSwitched shows the membership selected now: its kept view, or
// a fresh one, loaded over its own host.
// switchWorkspace shows another membership and waits for its view.
async function switchWorkspace(id) {
  const w = wsAPI();
  if (!w || !w.has(id)) throw new Error("That workspace is not on this device.");
  if (w.active() !== id) w.select(id);
  if (state.switching) await state.switching;
}

// ---- push ------------------------------------------------------------------------

// One event stream; each event carries only a change counter. When it
// breaks, say so and wait for the person instead of retrying on a timer.
let stopListen = null; // closes the stream listened to now
function listen() {
  stopListen?.();
  const host = currentHost;
  stopListen = host.listen((event) => {
    if (!alive || currentHost !== host) return;
    if (event.type === 'change') { if(!['typing','presence'].includes(event.hint)){state.contentRevision++;for(const fn of contentSubscribers)fn();} const first = state.seq < 0; state.seq = event.seq; refetch(first); }
    else if (event.type === 'restart') { state.updating = true; $('updating').hidden = false; $('lost').hidden = true; recover(recovery.update); }
    else { typingUI?.disconnect(); $('lost').hidden = false; recover(recovery.missed); }
  });
}

// recovery: waits (ms) between reconnection attempts, bounded. They happen
// only after the stream breaks; otherwise the page never asks.
const recovery = { update: [500, 1000, 2000, 4000, 8000, 15000, 30000], missed: [1000, 3000] };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function recover(schedule) {
  for (const wait of schedule) {
    await pause(wait);
    if (await reconnect()) return;
  }
  if (!alive) return;
  if (state.updating) {
    state.updating = false;
    $("updating").hidden = true;
    $("lost").hidden = false;
    announce("AgentNet did not come back at this address. Run agentnet ui for the address to open, or agentnet update --status.");
  }
}

// reconnect loads the page's data again and listens; it reports success.
async function reconnect() {
  const host = currentHost, gen = state.gen, workspace = wsNow();
  try {
    await loadOverview();
  } catch (e) {
    if (e.status !== 409 || e.message !== "stale or disconnected workspace" || !host.reconnect || state.sending || state.dialogBusy) return false;
    try {
      // Native staged IDs live in the old daemon. Keep text/file metadata,
      // but require explicit reattachment when the host mounts a new root.
      for (const files of [state.files, ...Object.values(state.drafts).map((d) => d.files || [])]) {
        for (const f of files) if (f.staged) { f.staged = ""; f.reattachRequired = true; }
      }
      await host.reconnect(); // identity-checked rebind + remount; no returned host
      if (!alive) return true; // replacement root owns reconnection now
      if (gen !== state.gen || currentHost !== host || wsNow() !== workspace) return false;
      await loadOverview();
      renderPending();
      if (state.files.some((f) => f.reattachRequired)) $("compose-error").textContent = overLimit(state.files);
    } catch (err) { if (alive) announce(err.message); return false; }
  }
  if (gen !== state.gen || wsNow() !== workspace) return false;
  try {
    if (state.thread) await loadThread(false);
    else if (state.dm) await loadDM(false);
  } catch (_) { return false; }
  state.updating = false;
  $("lost").hidden = true;
  if (!state.newVersion) $("updating").hidden = true;
  listen();
  return true;
}

// Reload persistence keeps only part of a draft. Keep every unsent draft
// in memory until the person sends or clears it, including other workspaces,
// and every send until it is stored (its draft is cleared as it begins).
function hasUnsentDrafts() {
  if(answerDrafts.size)return true;
  if([...muteFlights().values()].some(f=>f.phase!=='failed'))return true;
  if ($("dialog").open && $("dialog-body").querySelector(".shared-resource-editor")) return true;
  if(state.scheduleBlocking)return true;
  const pending = (d) => d && (d.text || d.answering || d.reply || d.agent || d.agent_id || d.reply_receiver || d.reply_receiver_host || d.typedFor || (d.files && d.files.length));
  if (sends.unsent() || mediaDraft.hasContent() || state.answering || state.dmReply || state.dmAgent || state.deviceAgentID || state.replyReceiver || state.replyReceiverHost || state.typedFor || state.files.length ||
    Object.values(state.drafts).some(pending) || (state.dialogRestore && $("dialog").open)) return true;
  const w = wsAPI();
  if (w) {
    try {
      for (const { id } of w.list()) {
        if (id === wsNow()) continue;
        const view = w.state(id)[skinKey];
        if (w.state(id)[pendingKey]?.busy || view && Object.values(view.drafts || {}).some(pending)) return true;
      }
    } catch (_) { return true; } // an uninspected saved view must not be discarded
  }
  return false;
}

// updated uses the new daemon now, but reloads its page only when no draft
// can be lost and no send or confirmation is on its way.
function updated(v) {
  state.newVersion = v;
  if (state.sending || state.dialogBusy || reminderFlights().size) return; // retained local intent must survive
  if (hasUnsentDrafts()) {
    $("updating").hidden = false;
    $("updating-text").textContent = "AgentNet was updated to " + v + ". Your unsent drafts stay in this window. Send or clear drafts in every workspace before reloading.";
    $("reload").hidden = false;
    $("reload").disabled = true;
    return;
  }
  $("reload").disabled = false;
  if (keepForReload()) { location.reload(); return; }
  $("updating").hidden = false;
  $("updating-text").textContent = "AgentNet was updated to " + v + ". Reload to use it; this browser could not keep your unsent text for the reload, so copy it first.";
  $("reload").hidden = false;
}

function reloadUpdated() {
  if (state.sending || state.dialogBusy || hasUnsentDrafts()) {
    announce("Send or clear your unsent drafts in every workspace before reloading.");
    return false;
  }
  location.reload();
  return true;
}

const reloadKey = "agentnet." + skinKey + ".reload." + currentHost.workspace.id;

// keepForReload stores unsent text: every conversation's draft, the
// composer, and an open dialog's fields (not its consent boxes).
function keepForReload() {
  keepDraft();
  const drafts = {};
  for (const [k, d] of Object.entries(state.drafts)) {
    drafts[k] = { text: d.text, kind: d.kind, answering: d.answering ? d.answering.id : null, ...(d.answering?.fragment ? { answerFragment:d.answering.fragment } : {}), reply: d.reply ? d.reply.id : null, ...(d.reply?.fragment ? { fragment: d.reply.fragment } : {}), ...(d.reply && d.plain_reply ? { plain_reply: true } : {}), mentions: (d.mentions || []).map(({ start, name, ref }) => ({ start, name, ref })), reply_receiver: d.reply_receiver || null, ...(d.reply_receiver_host ? { reply_receiver_host: d.reply_receiver_host } : {}) };
  }
  const fields = {};
  if (state.dialogRestore && $("dialog").open) {
    for (const f of $("dialog-body").querySelectorAll("input[type=text], textarea, select")) if (f.id) fields[f.id] = f.value;
  }
  const keep = { workspace: wsNow(), drafts, thread: state.thread, dm: state.dm, dialog: state.dialogRestore && $("dialog").open ? state.dialogRestore : null, fields };
  try {
    const text = JSON.stringify(keep);
    sessionStorage.setItem(reloadKey, text);
    return sessionStorage.getItem(reloadKey) === text;
  } catch (e) {
    return false;
  }
}

// restoreAfterReload puts back what keepForReload stored, once.
async function restoreAfterReload() {
  let keep = null;
  try {
    keep = JSON.parse(sessionStorage.getItem(reloadKey) || "null");
    sessionStorage.removeItem(reloadKey);
  } catch (e) { /* nothing kept */ }
  if (!keep) return false;
  if (keep.workspace && keep.workspace !== wsNow()) { // back in the workspace it was kept for, if that is still here
    try { await switchWorkspace(keep.workspace); } catch (e) { return false; }
  }
  for (const [k, d] of Object.entries(keep.drafts || {})) {
    state.drafts[k] = { text: d.text, kind: d.kind, answering: d.answering ? { id: d.answering, fragment:d.answerFragment } : null, reply: d.reply ? { id: d.reply, fragment: d.fragment } : null, plain_reply: !!d.plain_reply, mentions: d.mentions || [], reply_receiver: d.reply_receiver || null };
  }
  if (keep.thread) await openThread(keep.thread,undefined,undefined,false);
  else if (keep.dm) await openDM(keep.dm,undefined,false);
  const r = keep.dialog;
  if (r) {
    const m = r.msg && state.data ? state.data.messages.find((x) => x.id === r.msg) : null;
    if (r.type === "new") newConversationDialog(r.prefill);
    else if (r.type === "person") personDialog();
    else if (r.type === "decline" && m) decide("decline", m, state.data);
    for (const [id, v] of Object.entries(keep.fields || {})) { const f = root.querySelector("#" + CSS.escape(id)); if (f) f.value = v; }
  }
  return true;
}

// refetch loads what the page shows once per burst of changes: changes
// that arrive while it loads cause one more load, not one each.
let loading = false, again = false;
async function refetch(first) {
  if (loading) { again = true; return; }
  loading = true;
  try {
    do {
      again = false;
      const gen = state.gen;
      const landing=state.messageOpening?.waiting&&state.dm?loadDM(false):null;
      landing?.catch(()=>{}); // awaited below; a failed overview (the page being left) must not leave it unhandled
      const o = await loadOverview();
      if(landing)await landing;
      if (gen !== state.gen) break; // the workspace changed: its own switch loads the next view
      if (mentionView || state.contactView === "people" || (state.hub && state.hub.kind === "team")) await loadTeams(); // the change stream said something changed; teams are read again, never polled
      if (state.thread) await loadThread(false);
      else if (state.dm&&!landing) await loadDM(false);
      const pending=state.messageOpening;
      if(pending?.waiting&&!pending.conv&&((state.dmData&&messageTarget(state.dmData.messages||[],pending.ref))||(state.data&&messageTarget(state.data.messages||[],pending.ref))))void openMessage(pending.ref);
          announceChanges(o, first);
      first = false;
    } while (again);
  } catch (e) { /* the next change or the person's return tries again */ }
  loading = false;
}

function announceChanges(o, first) {
  const changed = [];
  for (const t of o.threads) {
    if (!first && state.lastSeen[t.id] !== t.last_at) changed.push(t.peer);
    state.lastSeen[t.id] = t.last_at;
  }
  for (const d of o.dms || []) {
    if (!first && state.lastSeen["dm:" + d.id] !== d.last_at) changed.push(d.peer.label);
    state.lastSeen["dm:" + d.id] = d.last_at;
  }
  if (changed.length) announce("New activity with " + [...new Set(changed)].join(", "));
}

// Main navigation belongs to this skin. Identity and every action still come
// from the same provider on both platforms.
// Four places (owner, 2026-12-20): Chats, Agents, Requests, Settings. People
// is a way to browse Chats, so the Chats rail item stays selected for it.
function railOf(view) { return view === "agents" ? "agents" : "chats"; }
function sectionTitle(view) { return view === "people" ? "People" : view === "agents" ? "Agents" : "Chats"; }
function markRail(active) {
  for (const name of ["chats", "agents"]) {
    $("nav-" + name).classList.toggle("selected", name === active);
    $("nav-" + name).setAttribute("aria-current", name === active ? "page" : "false");
  }
}
function selectSection(section) {
  leaveReadVisit();
  backPath.length = 0;
  keepDraft();
  if (section === "people") loadTeams();
  state.contactView = section === "people" || section === "agents" ? section : "recent";
  state.contactLimit = 20;
  state.query = "";
  $("search").value = "";
  $("section-title").textContent = sectionTitle(state.contactView);
  $("search").placeholder = section === "people" ? "Find people or devices" : section === "agents" ? "Search agents and conversations" : "Search conversations";
  markRail(railOf(state.contactView));
  toggleReview(false);
  root.classList.remove("show-conv");
  rerender();
}

async function editProfilePicture(current, src) {
  const host = currentHost, gen = state.gen;
  if (await openPictureEditor({ into: root, current, src, save: png => api("/api/person/picture", { png }, host) }) && gen === state.gen) { await loadOverview(); renderProfile(state.overview); }
}

function renderProfile(o) {
  const p = o.person;
  if ($("profile-initial")) fill($("profile-initial"), p?.picture_url ? el("img", { src: p.picture_url, alt: "", class: "profile-picture-image" }) : (p ? p.label : o.me.address).charAt(0).toUpperCase());
  fill($("profile-card"), p ? el("div", { class: "profile-card" }, avatar(p.label),
    el("div", {}, el("h3", {}, p.label), p.email && el("p", { class: "hint" }, p.email + " · verified by this workspace"), el("p", { class: "hint" }, "One person, " + plural(devicesOf(p).length, "device", "devices")),
      p.person && el("p", { class: "hint", title: "Person ID: " + p.person }, "@" + p.person.slice(0, 8))))
    : setupChoice());
  fill($("profile-devices"), p ? deviceDisclosure(p, (addr) => { $("settings").close(); openHub({ kind: "device", key: addr }); }) : null,
    p && p.state === "self" && el("button", { type: "button", class: "btn", onclick: () => renamePersonDialog(p) }, "Change display name"),
    p && p.state === "self" && el("button", { type: "button", class: "btn", onclick: () => editProfilePicture(p.picture_url) }, "Choose picture"),
    p && p.state === "self" && p.picture && el("button", { type: "button", class: "btn", onclick: async () => { try { await api("/api/person/picture", { png: "" }); await loadOverview(); renderProfile(state.overview); } catch(e) { dialog({ title: "Picture not removed", body: [el("p", {}, e.message)], ok: "Close", run: async () => {} }); } } }, "Remove picture"),
    p && el("button", { type: "button", class: "btn", onclick: () => { $("settings").close(); devicesDialog(); } }, "Manage your devices"));
}

// Refresh the program list only. Keep unsaved names and folders in place.
function installOptions(harnesses, host, route, update) {
  let generation = 0;
  const links = el("div", { class: "setup-links" });
  const status = el("p", { role: "status", class: "hint" });
  const refresh = el("button", { type: "button", class: "btn", onclick: async () => {
    if (refresh.disabled || currentHost !== host || !links.isConnected) return;
    const read = ++generation;
    refresh.disabled = true;
    status.textContent = "Checking installed programs…";
    try {
      const view = await api(route, undefined, host);
      if (read !== generation || !alive || host !== currentHost || !links.isConnected) return;
      if (!view.harnesses || view.local === false) throw Error("Installed programs unavailable.");
      update(view.harnesses);
      draw(view.harnesses);
      status.textContent = "Programs checked.";
    } catch (e) { if (read === generation) status.textContent = e.message; }
    finally { if (read === generation) refresh.disabled = false; }
  } }, "Check again");
  function draw(list) {
    const install = list.map(h => installLink(root.ownerDocument, h)).filter(Boolean);
    fill(links, install, install.length > 0 && el("p", { class: "hint" }, installHint), install.length > 0 && refresh, status);
  }
  draw(harnesses || []);
  // Saving supersedes any program lookup started in this form.
  async function save(write) {
    const id = ++generation;
    refresh.disabled = true;
    status.textContent = "";
    try { return await write(); }
    finally { if (id === generation) refresh.disabled = false; }
  }
  return { links, save };
}

// renderResponder is the Agent settings: which harness answers here, or
// none, from GET /api/responder; a change goes through POST /api/responder
// and shows exactly what the daemon says back. A browser device has no
// responder and says so. "Installed" is found on this computer's PATH:
// never logged in or working.
async function renderResponder() {
  const box = $("responder");
  const host = currentHost, gen = state.gen, ws = wsNow();
  const currentView = () => gen === state.gen && wsNow() === ws;
  if ((host && host.platform === "browser") || (state.overview && state.overview.device)) {
    fill(box, el("p", { class: "hint" }, "This browser runs nothing: questions and tasks wait for you. Choose an agent on a computer with AgentNet."),ownModelReports());
    fill($("named-agents"));
    return;
  }
  let r;
  try { r = await api("/api/responder", undefined, host); } catch (e) {
    if (!currentView()) return;
    fill(box, el("p", { class: "hint" }, /404/.test(e.message) ? "This AgentNet does not offer agent settings on the page yet: run agentnet help responder on this computer." : e.message));
    await renderNamedAgents("", host, gen);
    return;
  }
  if (!currentView()) return;
  const current = !r.chosen ? "" : r.manual ? "manual" : r.harness;
  const dir = el("input", { type: "text", id: "responder-dir", value: r.dir || "", placeholder: "Folder it works in (absolute path)" });
  const err = el("p", { class: "error", role: "alert" });
  const save = async (value) => {
    const body = value === "manual" ? { manual: true } : { harness: value, dir: dir.value.trim() || undefined };
    err.textContent = "";
    try {
      if (!currentView()) throw new Error("Workspace changed. Reopen Agent settings there.");
      const res = await programsUI.save(() => api("/api/responder", body, host));
      if (!currentView()) return;
      announce(res.note || "Saved.");
      await loadOverview();
      renderResponder();
    } catch (e) { if (currentView()) err.textContent = e.message; }
  };
  const choices = el("div", { class: "responder-choice", role: "radiogroup", "aria-label": "Your agent" });
  const absent = el("p", { class: "hint" }, "No supported agent program was found on this computer's PATH as AgentNet runs it.");
  function programs(list) {
    const selected = choices.querySelector("input:checked")?.value || current;
    const options = [{ value: "manual", label: "No automatic answers: questions and tasks wait for me" },
      ...list.map(h => ({ value: h.name, label: h.name + (h.found ? " · installed" : " · not found on this computer"), disabled: !h.found }))];
    fill(choices, options.map(o =>
      el("label", { class: o.disabled ? "off" : "" }, el("input", { type: "radio", name: "responder", value: o.value, checked: o.value === selected, disabled: o.disabled,
        onchange: () => { if (o.value === "manual") save("manual"); } }), " ", o.label)));
    absent.hidden = list.some(h => h.found);
  }
  programs(r.harnesses || []);
  const programsUI = installOptions(r.harnesses, host, "/api/responder", programs);
  fill(box,
    el("h3", {}, "Answers for you"), ownModelReport(state.overview?.me.address),ownModelReports(),
    el("p", {}, !r.chosen ? "Nothing chosen yet" + (r.problem ? ": " + r.problem : ".") : r.manual ? "No automatic responder: everything waits for you."
      : r.harness + " answers approved questions and runs accepted tasks in " + r.dir + (r.ready ? "." : ". Not ready: " + (r.problem || "check the folder and the program."))),
    choices, programsUI.links,
    el("label", { class: "field-label", for: "responder-dir" }, "Works in"), dir,
    el("p", { class: "hint" }, "Requests from other people start in this folder. Your own sessions stay as they are. Tasks usually change files here, within your normal permissions."),
    el("div", { class: "detail-actions" }, el("button", { type: "button", class: "btn primary", onclick: () => {
      const chosen = box.querySelector('input[name="responder"]:checked');
      if (!chosen || chosen.disabled) { err.textContent = "Choose an agent, or no automatic answers."; return; }
      save(chosen.value);
    } }, "Save")),
    absent,
    err);
  await renderNamedAgents("", host, gen);
}

// The existing installer table and device link keep the installed computer
// under the same person. A link requests admission; it never approves it.
async function renderBrowserApp(box, host, currentView) {
  const section = el("section", {"aria-label":"Connect an agent on your computer"},
    el("p", {}, "Install AgentNet on the computer where your coding agent runs. Add it to your existing person, then choose your agent and working folder in Settings → Agent."));
  const error = el("p", {class:"error",role:"alert"});
  const linked = el("div", {});
  const make = el("button", {type:"button",class:"btn primary",onclick:async()=>{
    if (!currentView() || make.disabled) return;
    make.disabled=true;error.textContent="";
    try {
      const link=await api("/api/device/link",{},host);
      if (!currentView()) return;
      fill(linked, link.app_url && el("a",{href:link.app_url,class:"btn"},"Open this link in AgentNet"),
        el("p",{class:"hint"},"Return here to approve the new computer in Settings → Your devices. Your chats stay with the same person. This one-use link expires at "+new Date(link.expires).toLocaleTimeString()+"."),
        el("details",{},el("summary",{},"App opened without the link?"),el("p",{},"Copy this link and paste it into the installed app:"),el("code",{class:"copy-link"},link.url)));
      make.textContent="Make a new app link";
    } catch(e) { if(currentView())error.textContent=e.message; }
    finally {make.disabled=false;}
  }},"Link the installed app to me");
  section.append(make,linked,error);box.append(section);
  try {
    const app=await api("/api/get-app",undefined,host);if(!currentView())return;
    const mine=(app.platforms||[]).find(p=>p.id===app.detected),others=(app.platforms||[]).filter(p=>p!==mine);
    if(mine)section.insertBefore(el("a",{href:mine.url,class:"btn",rel:"noopener"},"Get AgentNet for "+mine.label),make);
    if(others.length)section.insertBefore(el("details",{},el("summary",{},mine?"Other systems":"Choose your computer"),el("ul",{},...others.map(p=>el("li",{},el("a",{href:p.url,rel:"noopener"},p.label))))),make);
  }catch(e){if(currentView())error.textContent=e.message;}
}

async function renderNamedAgents(note = "", host = currentHost, gen = state.gen, detail = "") {
  const box = $("named-agents"), ws = wsNow();
  const current = () => gen === state.gen && wsNow() === ws;
  let view;
  try { view = await api("/api/agents", undefined, host); }
  catch (e) { if (current()) fill(box, el("p", { class: "hint" }, "Named agent settings unavailable: " + e.message)); return; }
  if (!current()) return;
  if (!view.local) { fill(box, el("p", { class: "hint" }, "Local agent configuration belongs on a native AgentNet computer.")); return; }
  const change = async body => {
    if (!current()) throw new Error("Workspace changed. Reopen Agent settings there.");
    const result = await api("/api/agents", body, host);
    const outcome = result.saved ? result.published ? "Saved on this computer. Agent list updated for others." : "Saved on this computer. Agent list not updated for others. Choose Update agent list to try again." : "Save on this computer not confirmed.";
    if (current()) await renderNamedAgents(outcome, host, gen, result.note || "");
  };
  const edit = entry => {
    const r = entry && entry.responder;
    const harness = el("select", { id: "named-harness" });
    const programs = list => {
      const selected = harness.value || r?.harness;
      fill(harness, el("option", { value: "" }, "Choose installed program"),
        list.map(h => el("option", { value: h.name, disabled: !h.found, selected: selected === h.name }, h.name + (h.found ? " · found" : " · not found"))));
      view.harnesses = list;
    };
    programs(view.harnesses || []);
    const programsUI = installOptions(view.harnesses, host, "/api/agents", programs);
    const dir = el("input", { type: "text", id: "named-dir", value: r && r.dir || "", placeholder: "Absolute working folder" });
    const label = !entry && el("input", { type: "text", id: "named-label", maxlength: "64", autocomplete: "off" });
    const records = (view.agents || []).map(a => a.record);
    dialog({ title: entry ? "Configure " + namedAgentLabel(entry.record.id, view.host, records) : "Create an agent on this computer", ok: "Save agent",
      body: [entry ? el("p", { title: entry.record.id + " · " + view.host }, catalogLabel(entry.record, records)) : [el("label", { for: "named-label", class: "field-label" }, "Agent name"), label],
        el("label", { for: "named-harness", class: "field-label" }, "Local program"), harness, programsUI.links,
        el("label", { for: "named-dir", class: "field-label" }, "Works in"), dir,
        el("p", { class: "hint" }, "Choose the program and folder this agent works in. Saving also tries to make it available to others. Installed program and folder checks do not test sign-in or model availability. Saving does not run the agent."),
        entry && el("p", { class: "hint" }, "Its context files (and any time limit you set) are kept.")],
      run: async () => {
        if (!harness.value || harness.selectedOptions[0]?.disabled || !dir.value.trim() || (!entry && !label.value.trim())) throw new Error("Choose an installed program, an absolute working folder and a display label for a new agent.");
        await programsUI.save(() => change({ action: entry ? "update" : "create", ...(entry ? { id: entry.record.id } : { label: label.value.trim() }), harness: harness.value, dir: dir.value.trim() }));
      } });
  };
  const records = (view.agents || []).map(a => a.record);
  fill(box, el("h3", {}, "Agents on this computer"),
    el("p", { class: "hint" }, "Give each agent a name, program and working folder. Others can choose available agents; you still decide which tasks may run. Program and folder checks do not test sign-in or model availability."),
    note && el("p", { class: "named-agent-outcome", role: "status", title: detail }, note),
    (view.agents || []).map(entry => {
      const r = entry.responder;
      return el("section", { class: "named-agent-card", "aria-label": "Local agent " + namedAgentLabel(entry.record.id, view.host, records) },
        el("strong", { title: entry.record.id + " · " + view.host + " (host-signed agent)" }, namedAgentLabel(entry.record.id, view.host, records)), el("p", {}, "On " + view.host),
        ownModelReport(view.host,entry.record.id),
        el("p", { class: "hint" }, !entry.enabled ? "Disabled on this computer. Earlier messages remain." : r ? "Program: " + r.harness + " · " + r.dir + (r.ready ? " · program/folder checks pass" : " · not ready: " + (r.problem || "check program and folder")) : "Program settings unavailable."),
        r && el("p", { class: "hint" }, (r.timeout_seconds ? "Your time limit: " + r.timeout_seconds + " seconds · " : "") + "Context files: " + ((r.context || []).join(", ") || "none")),
        el("div", { class: "detail-actions" }, el("button", { type: "button", class: "btn", onclick: () => edit(entry) }, "Configure…"),
          entry.enabled && el("button", { type: "button", class: "text-btn", onclick: () => dialog({ title: "Disable " + namedAgentLabel(entry.record.id, view.host, records) + "?", ok: "Disable locally",
            body: [el("p", {}, "Disables this agent on this computer and tries to update the agent list for others. Earlier messages remain. Drafts for this agent keep their recipient.")], run: () => change({ action: "disable", id: entry.record.id }) }) }, "Disable…")));
    }),
    !(view.agents || []).length && el("p", { class: "hint" }, "No agents set up on this computer."),
    el("div", { class: "detail-actions" }, el("button", { type: "button", class: "btn", onclick: () => edit(null) }, "Create agent…"),
      el("button", { type: "button", class: "btn", onclick: async () => { try { await change({ action: "publish" }); } catch (e) { if (current()) fill(box, el("p", { class: "error", role: "alert" }, e.message), el("button", { type: "button", class: "btn", onclick: () => renderNamedAgents("", host, gen) }, "Refresh agents")); } } }, "Update agent list")));
}

// ---- Storage: where files live, how long, what remains (STORAGE1-8) ----
//
// One explicit read of GET /api/storage (the daemon: its five managed
// folders and the Hub's own-usage report; a browser device: its stored
// records and the same Hub report). Shown as the API words it: known
// counts only, "unknown" never zero, file lengths not disk blocks, the
// Hub's quota is the whole server's, never your allowance. Nothing here
// cleans, changes or promises retention.

const bytesText = (n) => (n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KB" : n < 1073741824 ? (n / 1048576).toFixed(1) + " MB" : (n / 1073741824).toFixed(2) + " GB");
const amountText = (u) => (u ? plural(u.files, "file", "files") + " · " + bytesText(u.bytes) : "unknown");

function storageArea(a) {
  return el("li", { class: "storage-area " + (a.status === "available" ? "" : "off") },
    el("div", { class: "storage-line" }, el("strong", {}, a.label), " ", el("span", { class: "tag" }, a.kind === "plaintext" ? "readable files" : "encrypted"),
      el("span", { class: "storage-amount" }, a.usage ? amountText(a.usage) : "unknown")),
    a.reason && el("p", { class: "hint" }, a.reason),
    el("details", { class: "tech" }, el("summary", {}, "Where and how long"),
      el("dl", {}, el("dt", {}, "Folder"), el("dd", { class: "mono" }, a.directory), el("dt", {}, "Kept"), el("dd", {}, a.lifetime))));
}

function storageRemote(r) {
  if (!r || r.status !== "available" || !r.usage) {
    return el("div", { class: "storage-block" }, el("h4", {}, "On your server"),
      el("p", { class: "hint" }, r && r.status === "unsupported" ? (r.reason || "The workspace’s server does not report storage usage.")
        : (r && r.reason) || "Not known now: your server did not answer. What is shown above is this device's own view."));
  }
  const u = r.usage, own = u.own || {}, stored = own.stored || {}, inc = own.incomplete || {};
  const bucket = (b) => plural(b.files || 0, "file", "files") + " · " + bytesText(b.reserved_bytes || 0) + " reserved";
  const pol = u.policy || {};
  const days = (sec) => (sec ? plural(Math.round(sec / 86400), "day", "days") : "");
  return el("div", { class: "storage-block" }, el("h4", {}, "On your server"),
    el("p", {}, "Your encrypted files there: ", el("strong", {}, bucket(stored)), (inc.files ? "; unfinished uploads: " + bucket(inc) : ""), "."),
    el("p", { class: "hint" }, "Reserved bytes are what counts against the server's quota, not disk blocks. The server holds only ciphertext."),
    el("p", {}, "The whole server's quota is " + bytesText(u.quota_bytes) + " for everyone together; that is not your allowance, and what is free for you cannot be told from it. Largest file: " + bytesText(u.max_file_bytes) + "."),
    u.global && el("p", {}, "Everyone on this server (you are an admin): " + bucket(u.global.stored || {}) + (u.global.incomplete && u.global.incomplete.files ? "; unfinished: " + bucket(u.global.incomplete) : "") + "."),
    el("details", { class: "tech" }, el("summary", {}, "How long the server keeps things"),
      el("dl", {},
        el("dt", {}, "Delivered files"), el("dd", {}, pol.delivered_attachments || "unknown"),
        el("dt", {}, "Undelivered files"), el("dd", {}, pol.undelivered_attachments || "unknown"),
        el("dt", {}, "Files never attached"), el("dd", {}, pol.unattached_attachments || "unknown"),
        el("dt", {}, "Messages"), el("dd", {}, pol.message_envelopes || "unknown"),
        el("dt", {}, "Unfinished uploads"), el("dd", {}, (pol.incomplete_uploads || "unknown") + (u.upload_idle_ttl_seconds ? " (idle limit " + Math.round(u.upload_idle_ttl_seconds / 3600) + " h)" : "")),
        el("dt", {}, "Operator cleanup defaults"), el("dd", {}, "Only when the operator runs it: delivered files older than " + (days(pol.manual_delivered_age_default_seconds) || "?") + ", unattached older than " + (days(pol.manual_unattached_age_default_seconds) || "?") + ". Nothing expires by itself."),
        el("dt", {}, "Where"), el("dd", {}, u.location || "the server's data"))));
}

// renderFileStorage mounts the optional provider setup (Settings > File
// storage options): the workspace admin's checklist and public client ids,
// off by default; never a Google login, never a command run. It speaks
// only to the membership shown when the tab opened.
async function renderFileStorage() {
  const box = $("file-storage");
  if (!box) return;
  const host = currentHost;
  fill(box, el("p", { class: "hint" }, "Reading…"));
  try {
    const m = await moduleOf("drivespace-setup");
    if (typeof m.mountFileStorageOptions !== "function") throw new Error("no setup module");
    fill(box);
    const provider = { storageSetup: (r) => api("/api/drive/setup", !r || !r.action || r.action === "status" ? undefined : r, host) };
    await m.mountFileStorageOptions(box, { provider });
  } catch (e) {
    fill(box, el("p", { class: "hint" }, "File storage options are not available on this AgentNet" + (e && e.message ? " (" + e.message + ")" : "") + ". Encrypted attachments work without them."));
  }
}

async function renderStorage() {
  const host = currentHost, gen = state.gen;
  const box = $("storage");
  fill(box, el("p", { class: "hint" }, "Reading…"));
  let v;
  try { v = await api("/api/storage", undefined, host); } catch (e) {
    if (host !== currentHost || gen !== state.gen) return;
    fill(box, el("p", { class: "hint" }, /404/.test(e.message) ? "This AgentNet does not report storage yet." : "Storage could not be read now."),
      el("button", { type: "button", class: "btn", onclick: renderStorage }, "Read again"));
    return;
  }
  if (host !== currentHost || gen !== state.gen) return;
  state.storageAccess = {host,canChangeQuota:v.remote?.usage?.can_change_quota === true};
  const local = v.local || {}, areas = local.areas || [];
  const drafts = state.files.length ? plural(state.files.length, "file", "files") + " waiting in the composer (in memory only)" : "";
  const known = local.known || { files: 0, bytes: 0 };
  fill(box,
    el("div", { class: "storage-block" }, el("h4", {}, "On this " + (local.scope === "browser-device-records" ? "browser" : "computer")),
      el("p", {}, el("strong", {}, amountText(known)), local.complete ? " held by AgentNet here." : " counted; some of it could not be inspected, so the total is not complete."),
      local.location && el("p", { class: "hint" }, local.location + "."),
      drafts && el("p", { class: "hint" }, drafts + "."),
      local.browser && el("p", { class: "hint" }, local.browser),
      el("ul", { class: "storage-areas" }, areas.map(storageArea)),
      local.exclusions && el("p", { class: "hint" }, local.exclusions)),
    storageRemote(v.remote),
    el("div", { class: "detail-actions" }, el("button", { type: "button", class: "btn", onclick: renderStorage }, "Read again")));
}

async function renderAssistantSetup() {
  const root = $("assistant-setup"), host = currentHost, gen = state.gen, ws = wsNow();
  if (!root) return;
  const current = () => gen === state.gen && ws === wsNow() && host === currentHost;
  if (host?.platform === "browser" || !!state.overview?.device) {
    fill(root, el("h3", {}, "Connect an agent on your computer"));
    await renderBrowserApp(root, host, current);
    return;
  }
  try {
    const m = await moduleOf("assistant-setup");
    if (!current()) return;
    await m.mountAssistantSetup({root, suggestedHarness: state.overview?.me?.responder || "", api: (path, body) => api(path, body, host), isCurrent: current, isBrowser: host?.platform === "browser" || !!state.overview?.me?.browser, onChanged: async () => {
      if (!current()) return;
      try { await loadOverview(); if (!current()) return; state.dmNames = {}; if (state.dm) await loadDM(); }
      catch (e) { if (current()) announce("Setup saved; the participant list could not be refreshed: " + e.message); }
    }});
  } catch (e) { if (current()) fill(root, el("p", {class: "hint"}, "Assistant setup unavailable: " + e.message)); }
}
let appControlsRender = 0;
async function renderAppControls() {
  const host = currentHost, gen = state.gen, render = ++appControlsRender;
  const command = $("app-command"), update = $("app-update");
  if (!command || !update) return;
  fill(command); fill(update);
  if (host.platform === "browser" || !host.appStatus || host.appControlsAvailable === false && state.overview?.app !== true) return;
  const current = () => alive && host === currentHost && gen === state.gen && render === appControlsRender && $("settings").open;
  let status;
  try { status = await host.appStatus(); }
  catch (e) {
    if (current() && !/404|not found/i.test(e.message)) fill(update, el("p", {class:"error", role:"alert"}, e.message));
    return;
  }
  if (!current()) return;
  let busy = false, message = "", problem = "", checking = false, checked = null, checkProblem = "";
  const check = async () => {
    if (checking || busy || !host.appCheckUpdate || !current()) return;
    checking = true; checked = null; checkProblem = ""; paint();
    try { const result = await host.appCheckUpdate(); if (current()) checked = result; }
    catch (e) { if (current()) checkProblem = "Couldn’t check for updates: " + e.message; }
    finally { if (current()) { checking = false; paint(); } }
  };
  const act = async (replace) => {
    if (busy || !current()) return;
    busy = true; problem = ""; paint();
    try {
      if (replace) { const v = await host.appReplaceCommand(); if (current()) status = { ...status, ...v }; }
      else { const v = await host.appUpdate(); if (current()) message = v.message; }
    } catch (e) { if (current()) problem = e.message; }
    finally { if (current()) { busy = false; paint(); } }
  };
  const paint = () => {
    if (!current()) return;
    fill(command, el("h3", {}, "AgentNet command for your tools"),
      el("p", {class:"hint wrap-anywhere"}, "Location: " + status.cli_path),
      status.cli_state === "installed" ? el("p", {class:"hint"}, "Your tools can use this copy of AgentNet.") :
      status.cli_state === "custom" ? [el("p", {}, "This command is your own build. Replace it with the app’s copy only if you choose."),
        el("button", {type:"button", class:"btn", disabled:busy || !host.appReplaceCommand, onclick:() => dialog({
          title:"Replace your AgentNet command?", ok:"Replace command",
          body:[el("p", {}, "Your tools will use the app’s version at " + status.cli_path + ". Your existing custom build at this location is replaced.")],
          run:() => act(true)
        })}, "Replace command…")] : el("p", {class:"error", role:"alert"}, status.cli_problem || "The AgentNet command could not be installed."));
    fill(update, el("h3", {}, "Update this computer"),
      el("p", {}, "The app, its AgentNet command and connected tools update together. The app restarts when ready."),
      el("p", {class:"hint"}, "Installed app: " + status.version + "."),
      el("div", {class:"detail-actions"},
        host.appCheckUpdate && el("button", {type:"button", class:"btn", disabled:busy || checking, onclick:check}, checking ? "Checking…" : "Check for updates"),
        el("button", {type:"button", class:"btn", disabled:busy || checking || !status.app_update_supported || !host.appUpdate || (!!checked && checked.state !== "available"), onclick:() => act(false)}, busy ? "Updating…" : "Update AgentNet")),
      checked && el("p", {role:"status"}, checked.state === "available" ? `Version ${checked.latest} is available.` : checked.state === "current" ? `This app matches the latest stable release (${checked.latest}).` : `This app (${checked.version}) is ahead of the latest stable release (${checked.latest}).`),
      checkProblem && el("p", {class:"error", role:"alert"}, checkProblem),
      !status.app_update_supported && el("p", {class:"hint"}, status.problem || "This installation is updated by its package manager."),
      (message || status.update_result) && el("p", {role:"status"}, message || status.update_result),
      problem && el("p", {class:"error", role:"alert"}, problem));
  };
  paint();
}

let refreshConnection = () => {};
function settingsTab(name) {
  appControlsRender++;
  if (name === "profile" || name === "device") renderAppControls();
  if (name === "notifications") { void refreshConnection(); ensureTyping().then(ui => { if (ui) ui.showSettings(); }); }
  if (name === "device") { renderResponder(); renderAssistantSetup(); }
  if (name === "storage") { renderStorage(); renderFileStorage(); }
  for (const key of ["profile", "appearance", "notifications", "device", "storage"]) $("settings-" + key).hidden = key !== name;
  for (const b of root.querySelectorAll("[data-settings]")) {
    const on = b.dataset.settings === name;
    b.setAttribute("aria-selected", String(on)); b.setAttribute("aria-pressed", String(on)); b.tabIndex = on ? 0 : -1;
    if (on && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" }); // the tab row scrolls on a phone: the chosen tab is always in view
  }
}
// tab: the settings section to open (the Settings item opens Appearance; You opens Profile).
function showSettings(tab) {
  toggleReview(false);
  if (state.overview) renderProfile(state.overview);
  settingsTab(typeof tab === "string" ? tab : "profile");
  $("settings").showModal();
}
function setTheme(theme) {
  if (!["system", "light", "dark"].includes(theme)) theme = "system";
  root.dataset.theme = theme;
  for (const b of root.querySelectorAll("[data-theme]")) b.setAttribute("aria-pressed", String(b.dataset.theme === theme));
  try { localStorage.setItem("agentnet-theme", theme); } catch (e) { /* local only */ }
}

function renderInstalledInterfaces() {
  // Installed interfaces sit in the same Interface group as Classic, Comic
  // and Zoom: one choice, whatever package it comes from.
  for (const b of $("interfaces").querySelectorAll("[data-skin]")) b.remove();
  if (currentHost && currentHost.skins.length > 1) {
    const switchTo = (id) => {
      keepDraft();
      if (state.files.length || Object.values(state.drafts).some((d) => d.files && d.files.length)) { announce("Send or remove draft attachments before switching interface."); return; }
      if (!keepForReload()) { announce("Could not save your draft. Finish it before switching interface."); return; }
      const change = () => currentHost.selectSkin(id);
      if (Object.values(state.drafts).some((d) => d.text)) {
        dialog({ title: "Switch interface?", body: [el("p", {}, "Your unsent text will be kept for when you return to this interface. The other interface has its own drafts.")], ok: "Switch", run: async () => change() });
      } else change();
    };
    for (const s of currentHost.skins) {
      $("interfaces").append(el("button", { type: "button", "data-skin": s.id, "aria-pressed": String(ownSkin(s.id)), onclick: () => !ownSkin(s.id) && switchTo(s.id) }, s.name));
    }
  }
}

// ---- wiring ------------------------------------------------------------------------

// start wires the page; the relay's page loads this file after the device
// is ready, when the document has loaded already.
function start() {
  mountLinkActions(root, { el, copy: copyMessageLink, holdGesture, schedule: setTimeout,
    cancel: timer => { globalThis.clearTimeout(timer); timers.delete(timer); }, signal: abort.signal });
  $("conversation-details").addEventListener("click", () => {
    const t = state.dmData || state.data;
    if (!t) return;
    const peer = state.dmData ? humanGroup(t) ? t.title : t.peer.label : state.data.peer;
    const members = humanGroup(t) ? el("section", {class: "conversation-members"}) : null;
    if (members) renderGroupMembers(t, members);
    const past = state.dmData ? t.agents.filter(a => ["dismissed", "declined"].includes(a.state)).map(a => agentCard(a, t)) : [];
    const routing = el("button", {type: "button", class: "btn", onclick: () => { $("dialog").close(); $("routing-settings").showModal(); }}, "Advanced CLI reply routing…");
    const actions = state.data ? el("div", { class: "detail-actions" },
      el("button", { type: "button", class: "btn", onclick: () => approvalDialog(state.data) }, "Question permissions"),
      state.data.task_grant && el("button", { type: "button", class: "btn", onclick: () => revokeDialog(state.data) }, "Task permissions")) : null;
    const guests = state.dmData ? (t.guests || []).map(g => guestCard(g, t)) : [];
    const remove = el("button", { type: "button", class: "btn", onclick: () => { $("dialog").close(); deleteConversationDialog(t); } }, state.dmData ? "Delete conversation…" : "Delete this thread…");
    // The chat's Mute and Project space are here too: a phone hides the header chips.
    const chatControls = state.dmData ? dmNotifyChips(t) : [];
    if (state.dmData && t.peer?.person) chatControls.push(el("button", { type: "button", class: "peer-chip" + (state.driveOpen ? " on" : ""), onclick: () => toggleDrivePanel(t) }, "Project space"));
    for (const b of chatControls) b.addEventListener("click", () => $("dialog").close());
    dialog({ title: peer, body: [state.dmData ? deviceDisclosure(t.peer) : el("p", { class: "mono" }, state.data.key?.pinned || "Key not checked yet"), members, guests, past, actions, el("div",{class:"detail-actions"},linkButtons()), chatControls.length > 0 && el("div", { class: "detail-actions" }, chatControls), routing, remove], ok: "Close", run: async () => {} });
  });
  $("nav-chats").addEventListener("click", () => selectSection("chats"));
  $("nav-agents").addEventListener("click", () => selectSection("agents"));
  // Phones (owner decision 2026-12-04): no "⋯" beside each message. A 200 ms
  // touch hold (as in Comic) or the context menu opens the message's actions;
  // the summary stays in the tab order and shows when it has focus. An open
  // menu closes on Escape, a press outside it, or focus moving elsewhere.
  {
    const on = { signal: abort.signal };
    const keyOf = (target) => {
      const msg = target.closest?.(".msg");
      if (!msg || target.closest("a[href], button, [role=button], .message-spoiler, summary, input, textarea, select, .edit-box, .react-pick")) return null;
      return msg.querySelector(":scope .foot > .msg-menu") ? msg : null;
    };
    const menuAt = msg => root.contains(msg) && msg.getClientRects().length ? msg.querySelector(":scope .foot > .msg-menu") : null;
    const menuOf = (target) => { const id = keyOf(target); return id == null ? null : menuAt(id); };
    const closeOthers = (keep) => { for (const d of root.querySelectorAll(".msg-menu[open]")) if (d !== keep && !d.contains(keep)) d.open = false; };
    const openMenu = (d) => { closeOthers(d); d.open = true; d.querySelector(".menu-items button:not([hidden]):enabled")?.focus({ preventScroll: true }); };
    const msgKey = (t) => t.closest?.(".msg");
    const hold = holdGesture({ resolve: menuAt, show: (d) => { closeOthers(d); if (!d.open) navigator.vibrate?.(8); d.open = true; }, hide: (d) => { d.open = false; },
      focus: (d) => d.querySelector(".menu-items button:not([hidden]):enabled")?.focus({ preventScroll: true }), schedule: setTimeout, cancel: (timer) => { globalThis.clearTimeout(timer); timers.delete(timer); } });
    let tap;
    root.addEventListener("pointerdown", e => {
      tap = null;
      if (!e.isPrimary) { inlineQuote?.cancel(); return; }
      closeOthers(e.target);
      if (inlineQuote?.panel.contains(e.target)) return;
      const msg = e.pointerType === "touch" && keyOf(e.target);
      const source = msg && menuAt(msg)?.inlineSource;
      if (source && source.body.contains(e.target) && Intl.Segmenter && root.ownerDocument.caretPositionFromPoint) {
        if (inlineQuote?.body === source.body && inlineQuote.hold(e)) { hold.down(e,null); return; }
        tap = {source, x:e.clientX, y:e.clientY, time:e.timeStamp, id:e.pointerId};
      }
      inlineQuote?.cancel();
      hold.down(e, msg || null);
    }, on);
    // The finger may leave the skin (or a redraw remove what it touched): its end is watched on the window.
    const win = root.ownerDocument.defaultView, capture = { capture: true, signal: abort.signal };
    win.addEventListener("pointermove", e => {
      if (tap && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8) tap = null;
      hold.move(e);
    }, capture);
    win.addEventListener("pointerup", e => {
      hold.up(e);
      if (tap?.id === e.pointerId && e.timeStamp-tap.time < 200 && tap.source.body.isConnected)
        inlineQuote = armInlineQuote(tap.source,tap.y);
      tap = null;
    }, capture);
    win.addEventListener("pointercancel", e => { tap = null; hold.cancelled(e); }, capture);
    // Focus leaving the held message cancels its hold. Where focus goes is relatedTarget when the
    // browser names it (Tab to Copy text: native focus has not landed yet). Without one, it is read
    // once the running script ends: a redraw that removes the focused control and refocuses its
    // replacement in the same message has not left it.
    root.addEventListener("focusout", (e) => {
      const from = msgKey(e.target);
      if (from == null) return;
      if (e.relatedTarget) hold.left(from, msgKey(e.relatedTarget));
      // A press closes the open menu, and the browser then drops focus from its hidden button: nobody moved it.
      else if (e.target.closest(".msg-menu:not([open]) > .menu-items")) return;
      else queueMicrotask(() => { const now = root.getRootNode().activeElement; hold.left(from, now ? msgKey(now) : null); });
    }, on);
    // The browser's own long press comes later and would select the word under the finger, which
    // then passes for a chosen Quote. Stop it as it starts; text selected before stays selected.
    root.addEventListener("selectstart", (e) => {
      const at = e.target.nodeType === Node.TEXT_NODE ? e.target.parentElement : e.target;
      if (at && (hold.active() && keyOf(at) || inlineQuote?.body.contains(at))) e.preventDefault();
    }, on);
    root.addEventListener("mousedown", (e) => hold.suppressMouseFocus(e), capture);
    root.addEventListener("click", (e) => { if (hold.swallows(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, capture);
    root.addEventListener("contextmenu", (e) => {
      if (e.shiftKey) return;
      const d = menuOf(e.target);
      if (!d) return;
      e.preventDefault(); if (!hold.active() && !inlineQuote?.body.contains(e.target) && !d.open) openMenu(d);
    }, on);
    root.addEventListener("keydown", (e) => {
      const d = e.key === "Escape" && e.target.closest?.(".msg-menu[open]");
      if (d) { e.preventDefault(); d.open = false; d.querySelector("summary").focus(); }
    }, on);
    // A finger still down owns its menu; after the lift, focus landing in the held message is not focus moving away.
    root.addEventListener("focusin", (e) => { if (!hold.keeps(msgKey(e.target))) closeOthers(e.target); }, on);
  }
  // MEL-824: the active Chats or Agents item hides/shows the desktop list column
  // (a capture listener on the rail, so it runs before the handlers above).
  const listColumn = listPanel({ grid: root.querySelector(".app"), side: root.querySelector(".side"), toggles: [$("nav-chats"), $("nav-agents")], reveals: [$("review-btn")], shows: [$("review")],
    key: manifest.id + ".listPanel", storage: () => root.ownerDocument.defaultView.localStorage, signal: abort.signal });
  // Profile is the first Settings section, so Settings opens on it.
  $("settings-btn").addEventListener("click", () => showSettings("profile"));
  $("settings-tabs").addEventListener("keydown", (e) => {
    const tabs = [...root.querySelectorAll("[data-settings]")];
    const i = tabs.indexOf((root.getRootNode().activeElement || null));
    if (i < 0 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowLeft" ? -1 : 1) + tabs.length) % tabs.length;
    settingsTab(tabs[next].dataset.settings); tabs[next].focus();
  });
  $("settings-close").addEventListener("click", () => $("settings").close());
  on($("settings"), "close", () => { if (!$("settings").open) appControlsRender++; });
  for (const b of root.querySelectorAll("[data-settings]")) b.addEventListener("click", () => settingsTab(b.dataset.settings));
  for (const b of root.querySelectorAll("[data-theme]")) b.addEventListener("click", () => setTheme(b.dataset.theme));
  $("settings-notifications").append($("notify-line"));
  refreshConnection = androidConnection(host.android, $("settings-notifications"));
  const refreshOpenConnection = () => {
    if (alive && $("settings").open && !$("settings-notifications").hidden) void refreshConnection();
  };
  if (host.android?.onVisibility) cleanups.push(host.android.onVisibility(visible => { if (visible) refreshOpenConnection(); }));
  if (host.android?.onConnectionChange) cleanups.push(host.android.onConnectionChange(refreshOpenConnection));
  renderInstalledInterfaces();
  if (currentHost.onSkinsChange) cleanups.push(currentHost.onSkinsChange(renderInstalledInterfaces));
  if (currentHost.manageLocalSkins) cleanups.push(currentHost.manageLocalSkins($("local-interfaces")) || (() => {}));
  if (currentHost.controls) {
    $("settings-appearance").append(el("button", {type:"button",class:"btn",onclick:e=>currentHost.controls?.open(e.currentTarget)}, "AgentNet controls"));
    cleanups.push(currentHost.controls.claim(root));
  }
  let theme = "system";
  try { theme = localStorage.getItem("agentnet-theme") || theme; } catch (e) { /* default */ }
  setTheme(theme);
  const field = $("body"), parent = field.parentNode, next = field.nextSibling;
  parent.insertBefore(formattingField(field, { el, root, signal: abort.signal, floating: true, browser: currentHost.platform === "browser", refs: () => state.mentions || [],
    scope: () => JSON.stringify([state.gen, state.draftKey, topicSelections[state.dm], topicFresh[state.dm]]),
    write(value, refs) {
      state.mentions = refs; state.mentionText = value;
      grow(); noteTyping(); closeMentions(); keepDraft();
    },
  }), next);
  $("composer").addEventListener("submit", send);
  $("stashes").addEventListener("click", () => openStashes());
  $("body").setAttribute("aria-keyshortcuts", "Control+S Meta+S");
  $("body").addEventListener("keydown", e => {
    if (!alive || host.savedReadOnly || e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.ctrlKey === e.metaKey || e.altKey || e.shiftKey ||
        !(e.code === "KeyS" || e.key.toLowerCase() === "s") || root.querySelector("dialog[open]")) return;
    e.preventDefault();
    if (e.repeat || state.sending) return;
    if (stashOccupied()) void saveStash(); else openStashes();
  });
  $("body").addEventListener("input", () => { $("stash-status").textContent = ""; grow(); });
  $("body").addEventListener("input", noteTyping);
  $("body").addEventListener("input", e => { trackMentions(e.isComposing ? undefined : e.target.selectionStart); showMentions(); });
  $("body").addEventListener("keydown", mentionKey);
  $("mention-button").addEventListener("click", openMentionPicker);
  $("routing-close").addEventListener("click", () => $("routing-settings").close());
  on(root, "pointerdown", e => { if (mentionView && !$("mentions").contains(e.target) && e.target !== $("body") && e.target !== $("mention-button")) closeMentions(); });
  $("body").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("composer").requestSubmit(); }
  });
  $("kind").addEventListener("change", () => { kindHint(); renderTarget(); });
  kindHint();
  $("replying-cancel").addEventListener("click", cancelReply);
  // Files: chosen, pasted (an image in the clipboard) or dropped on the composer.
  $("attach").addEventListener("click", () => $("file-input").click());
  $("file-input").addEventListener("change", () => { addFiles([...$("file-input").files]); $("file-input").value = ""; });
  // A box that takes no files still recovers clipboard text (WPS cells).
  $("body").addEventListener("paste", (e) => pastedFiles(e, files => addFiles(files, true), filesAllowed()));
  bindFileDrop($("composer"), filesAllowed, addFiles, text => { $("compose-error").textContent = text; });
  $("review-btn").addEventListener("click", () => toggleReview());
  $("new-btn").addEventListener("click", () => newConversationDialog());
  $("search").addEventListener("input", () => { state.query = $("search").value; rerenderContacts(); });
  $("search").addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("search").value) { e.preventDefault(); clearSearch(); }
    if (e.key === "Enter") { const first = $("conv-list").querySelector(".result"); if (first) first.click(); }
  });
  on(root, "keydown", (e) => {
    if (e.key === "Escape" && !$("review").hidden) { toggleReview(false); $("review-btn").focus(); return; }
    if (e.key === "/" && !$("settings").open && !$("dialog").open && !$("routing-settings").open && !e.target.closest("input, textarea, select")) {
      e.preventDefault();
      listColumn.reveal();
      $("search").focus();
      return;
    }
  });
  $("back").addEventListener("click", backOneLevel);

  $("hub-back").addEventListener("click", () => state.hubUp && openHub(state.hubUp));
  $("dialog-form").addEventListener("submit", (e) => { if (e.submitter !== $("dialog-cancel")) e.preventDefault(); });
  for (const [id, what] of [["sim-arrival", "arrival"], ["sim-finish", "finish"]]) {
    $(id).addEventListener("click", async () => {
      try { await api("/api/simulate", { what }); } catch (e) { announce(e.message); }
    });
  }
  $("reconnect").addEventListener("click", async () => {
    if (!(await reconnect())) announce("Still not connected. If the daemon restarted, run agentnet ui for the new address.");
  });
  $("reload").addEventListener("click", reloadUpdated);
  $("dialog").addEventListener("close", () => { state.dialogRestore = null; if(scheduleContainer&&$("dialog").contains(scheduleContainer)){scheduleUI?.close();$("composer").append(scheduleContainer);} });
  on(window, "focus", () => { // a missed change is caught when the person comes back
    if (!$("lost").hidden) return;
    refetch(false);
  });
  // What the person has in front of them, reported when it changes.
  on($("timeline"), "scroll", () => { if (state.dm) olderHistory.scroll($("timeline")); visibleRead?.watcher.evaluate(); reportSeen(); });
  on(document, "visibilitychange", () => {visibleRead?.watcher.evaluate();reportSeen();});
  on(window, "focus", () => {visibleRead?.watcher.evaluate();reportSeen();});
  // A desktop alert's click opens this page on its conversation (#conv=ID,
  // from the daemon), or changes only the fragment of a tab already open
  // on it: taken once and removed from the address, either way.
  on(window, 'beforeunload', (e) => {
    keepForReload();
    if (state.scheduleBlocking || state.sending || state.files.length || Object.values(state.drafts).some(d => d.files?.length)) {
      e.preventDefault(); e.returnValue = '';
    }
  });
  const startupControls = currentHost.platform === 'android' ? [...root.children].filter(child => !child.inert) : [];
  for (const child of startupControls) child.inert = true;
  const ready = loadOverview().then(async (o) => {
    if (!alive) return;
    showClassic();
    const clicked = state.clickedAtStart;
    state.clickedAtStart = null;
    if (clicked) {
      await (startupPending ? openStartupDestination(clicked) : openClicked(clicked));
      return;
    }
    const saved = wsAPI()?.state(wsNow())[skinKey];
    if (saved) {
      for (const k of viewKeys) if (saved[k] !== undefined) state[k] = saved[k];
      markRail(railOf(state.contactView)); $("section-title").textContent = sectionTitle(state.contactView);
      if (saved.thread) await openThread(saved.thread,undefined,undefined,false); else if (saved.dm) await openDM(saved.dm,undefined,false);
      // Ordinary entry chooses unread/end; saved pixels cannot override it.
      return;
    }
    if (await restoreAfterReload()) return; // back after an update, with what was unsent
    // Open the latest conversation; reports are not conversations.
    const first = o.threads.find((t) => !t.notice_only && (t.count > 1 || t.review || t.running || t.waiting)) ||
      o.threads.find((t) => !t.notice_only);
    const dm = (o.dms || [])[0];
    const wide = !state.thread && !state.dm && window.matchMedia("(min-width: 761px)").matches;
    if (wide && dm && (!first || new Date(dm.last_at) > new Date(first.last_at))) {
      if (dm.last_id) await openDMMessage(dm.id, {id:dm.last_id, conv:dm.id},false);
      else await openDM(dm.id,undefined,false);
    }
    else if (wide && first) await openThread(first.id,undefined,undefined,false);
  }).catch(() => { if (alive) $("lost").hidden = false; }).finally(async()=>{
    // Only the most recent startup destination can release the controls.
    let opening;
    do { opening = startupOpen; await opening?.catch(() => {}); } while (opening !== startupOpen);
    startupPending = false;
    releaseStartupWait = null;
    clearColdLanding();
    for (const child of startupControls) child.inert = false;
  });
  listen();
  return ready;
}
const ready = start();
ready.then(()=>{if(alive){state.scheduleReady=true;setupOutboxNav();syncScheduleControls();}});
const stop = () => {
  keepDraft();
  if (wsAPI()?.state) workspaceCapture(wsNow(), wsAPI().state(wsNow()));
  alive = false; state.gen++; state.pendingTopicDismiss = {}; sends.dispose();
  if (pending.changed === pendingChanged) pending.changed = null;
  if (pending.accepted === pendingAccepted) pending.accepted = null;
  stopListen?.(); typingUI?.destroy(); abort.abort();
  for (const dispose of cleanups) dispose();
  for (const timer of timers) globalThis.clearTimeout(timer);
  releaseOpened(); closeMentions();
  for (const box of root.querySelectorAll(".edit-box")) box.cleanupEdit?.();
  for (const draft of [state, ...Object.values(state.drafts)]) for (const f of draft.files || []) if (f.url) URL.revokeObjectURL(f.url);
  root.replaceChildren();
};
stop.ready = ready;
return stop;

}

// ---- the desktop list column (gallery-owned; kept in this entry because a
// package holds at most 32 files and visible-rows.mjs is AgentNet's vendored
// shared copy). The same block is in Classic and Holonet.
// The desktop list column (MEL-822/824), the standalone counterpart of
// AgentNet's Comic list-panel: pressing the active list rail item hides the
// column and pressing it again brings it back; a separator on its edge
// resizes it by mouse and keyboard. The column stays mounted while hidden
// (inert, aria-hidden, held at its width), so its scroll, search and the open
// conversation beside it are untouched. Width and hidden state belong to this
// browser only (localStorage under the skin's own key, never the Host API).
// Phones (narrow) keep their layout: nothing here applies below the
// breakpoint.
//
// The skin's CSS owns the track: it reads --list-width (unset = the skin's
// own default) and [data-list-hidden] on the grid, and [data-hidden] on the
// column. This module only measures, clamps and stores.
const LIST_COLUMN = Object.freeze({ min: 240, max: 480, conversation: 440, step: 16, bigStep: 48 });

const cssPx = (v) => parseFloat(v) || 0;

function listPanel({ grid, side, toggles, reveals = [], shows = [], key, storage, narrow = "(max-width: 760px)", signal, id = "list-panel" }) {
  const view = grid.ownerDocument.defaultView;
  const mq = view.matchMedia(narrow);
  const saved = (() => { try { const v = JSON.parse(storage().getItem(key) || "{}"); return { width: Number.isFinite(v.width) ? v.width : null, hidden: v.hidden === true }; } catch { return { width: null, hidden: false }; } })();
  let width = saved.width === null ? null : Math.round(Math.min(LIST_COLUMN.max, Math.max(LIST_COLUMN.min, saved.width)));
  let hidden = saved.hidden;
  const save = () => { try { storage().setItem(key, JSON.stringify(width === null ? { hidden } : { width, hidden })); } catch { /* this browser only */ } };

  side.id ||= id;
  side.dataset.part = "list-panel";
  const sep = grid.ownerDocument.createElement("div");
  for (const [k, v] of Object.entries({ role: "separator", "aria-orientation": "vertical", "aria-label": "Resize the list", "aria-controls": side.id, tabindex: "0", "data-part": "list-resize", title: "Drag or use the arrow keys to resize. Double-click to reset." })) sep.setAttribute(k, v);
  side.append(sep);

  // room: the widest the column may be here, leaving the conversation its share.
  const room = () => {
    const cs = view.getComputedStyle(grid);
    const inner = grid.clientWidth - cssPx(cs.paddingLeft) - cssPx(cs.paddingRight) - cssPx(cs.columnGap);
    return Math.round(Math.max(LIST_COLUMN.min, Math.min(LIST_COLUMN.max, inner - LIST_COLUMN.conversation)));
  };
  const clamp = (w) => Math.round(Math.min(room(), Math.max(LIST_COLUMN.min, w)));
  const shown = () => Math.round(side.getBoundingClientRect().width);
  const live = (w) => { if (w === null) grid.style.removeProperty("--list-width"); else grid.style.setProperty("--list-width", w + "px"); };
  const aria = () => {
    if (mq.matches || hidden) return;
    sep.setAttribute("aria-valuemin", LIST_COLUMN.min); sep.setAttribute("aria-valuemax", room()); sep.setAttribute("aria-valuenow", shown());
  };
  const sync = () => {
    const desktop = !mq.matches, off = desktop && hidden;
    if (off && !side.hasAttribute("data-hidden")) side.style.setProperty("--list-held", shown() + "px");
    side.toggleAttribute("data-hidden", off);
    grid.toggleAttribute("data-list-hidden", off);
    side.inert = off;
    if (off) side.setAttribute("aria-hidden", "true"); else side.removeAttribute("aria-hidden");
    for (const t of toggles) {
      if (desktop && t.getAttribute("aria-current") === "page") {
        t.setAttribute("aria-expanded", String(!hidden)); t.setAttribute("aria-controls", side.id);
        t.title = hidden ? "Show the list" : "Hide the list";
      } else { t.removeAttribute("aria-expanded"); t.removeAttribute("aria-controls"); t.removeAttribute("title"); }
    }
    aria();
  };
  const setHidden = (h) => { if (h === hidden) return; hidden = h; save(); sync(); };
  const commit = (w) => { width = w; live(w); save(); aria(); };

  // Capture on the rail runs before the items' own handlers: the active list
  // item only hides/shows (its section, search and scroll stay as they are);
  // any other item, and Activity, shows a hidden list and then does its job.
  const opts = { capture: true, signal };
  const rails = new Set([...toggles, ...reveals].map((b) => b.parentElement.closest("nav") || b.parentElement));
  for (const rail of rails) rail.addEventListener("click", (e) => {
    if (mq.matches) return;
    const item = e.target.closest?.("button");
    if (!item) return;
    if (toggles.includes(item)) {
      if (item.getAttribute("aria-current") === "page") { e.stopPropagation(); setHidden(!hidden); return; }
      setHidden(false);
    } else if (reveals.includes(item) && hidden) {
      setHidden(false);
      if (item.getAttribute("aria-expanded") === "true") e.stopPropagation(); // already open: only show it
    }
  }, opts);

  // Mouse: the grid follows the pointer through the CSS variable; the width
  // is stored once, on release.
  let drag = null;
  sep.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); sep.focus();
    sep.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, w: shown(), now: shown() };
    grid.toggleAttribute("data-list-resizing", true);
  }, { signal });
  sep.addEventListener("pointermove", (e) => { if (!drag) return; drag.now = clamp(drag.w + e.clientX - drag.x); live(drag.now); sep.setAttribute("aria-valuenow", drag.now); }, { signal });
  const up = () => { const d = drag; drag = null; grid.removeAttribute("data-list-resizing"); if (d && d.now !== d.w) commit(d.now); };
  for (const kind of ["pointerup", "pointercancel", "lostpointercapture"]) sep.addEventListener(kind, up, { signal });
  sep.addEventListener("dblclick", () => commit(null), { signal });
  sep.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? LIST_COLUMN.bigStep : LIST_COLUMN.step, w = shown();
    const next = e.key === "ArrowLeft" ? w - step : e.key === "ArrowRight" ? w + step : e.key === "Home" ? LIST_COLUMN.min : e.key === "End" ? room() : null;
    if (next === null) return;
    e.preventDefault();
    commit(clamp(next));
  }, { signal });

  const observer = new view.ResizeObserver(() => aria());
  observer.observe(grid);
  const current = new view.MutationObserver(sync);
  for (const t of toggles) current.observe(t, { attributes: true, attributeFilter: ["aria-current"] });
  mq.addEventListener("change", sync, { signal });
  // Something opened inside the hidden column without the rail (Activity from a
  // notification or after an unread review): show the column, and give focus
  // to what was opened, which could not take it while the column was inert.
  const opened = new view.MutationObserver(() => {
    if (mq.matches || !hidden) return;
    const shown = shows.find((n) => !n.hidden);
    if (!shown) return;
    setHidden(false);
    const active = grid.getRootNode().activeElement;
    if (!active || active === grid.ownerDocument.body || !grid.contains(active)) [...shown.querySelectorAll("button, [tabindex]")].find((n) => n.checkVisibility())?.focus();
  });
  for (const n of shows) opened.observe(n, { attributes: true, attributeFilter: ["hidden"] });
  signal?.addEventListener("abort", () => { observer.disconnect(); current.disconnect(); opened.disconnect(); });
  live(width);
  sync();
  return {
    // reveal: show a hidden list before something inside it takes focus.
    reveal() { if (!mq.matches) setHidden(false); },
    get hidden() { return !mq.matches && hidden; },
  };
}
