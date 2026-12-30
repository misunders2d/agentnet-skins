import { maskSpoilers } from './link-text.mjs';
import {holdChoices,pagedChoices,placeChoices} from './choices.mjs';
// Shared skin source, copied into each independent package at build time.
// Host API v1 only: no provider, storage, transport or global document access.
export const TOPIC_UI = Object.freeze({barMax:4,pageSize:50,undoDelay:6000});

/** Move exactly one message through the existing topic organization review. */
export function moveOneTopic({ el, dialog, api, conv, view, message, current, moved, freshID }) {
 const preview = el("p", {class:"quote"}, maskSpoilers(message.text || message.body || "") || "Message with files");
 const select = el("select", {"aria-label":"Destination topic"},
  el("option", {value:"new"}, "A new topic"),
  conv && el("option", {value:"main"}, "Main flow"));
 const input = el("input", {"aria-label":"New topic name", maxLength:"120"});
 const title = el("label", {}, "New topic name", input);
 const status = el("p", {role:"status", class:"hint"});
 const topics = new Set();
 const addTopics = rows => {
  for (const row of rows) {
   if (topics.has(row.id)) continue;
   topics.add(row.id);
   select.append(el("option", {value:row.id}, row.title || "Untitled topic"));
  }
 };
 const matchesAgent = row => row.id !== view.topic?.id && row.agent_host === view.topic?.agent_host &&
  row.agent_key === view.topic?.agent_key && (row.agent_id || "") === (view.topic?.agent_id || "");
 const more = el("button", {type:"button", class:"text-btn", hidden:true}, "Load more topics");
 let next = "";
 const load = async () => {
  more.disabled = true;
  const query = new URLSearchParams({peer:view.peer, limit:"200", agent_id:view.topic?.agent_id || ""});
  if (view.topic?.agent_host) query.set("agent_host", view.topic.agent_host);
  if (view.topic?.agent_key) query.set("agent_key", view.topic.agent_key);
  if (next) query.set("before", next);
  try {
   const page = await api("/api/topics?" + query);
   if (!current() || !select.isConnected) return;
   addTopics((page.topics || []).filter(matchesAgent));
   next = page.next || "";
   more.hidden = !next;
   status.textContent = "";
  } catch (error) {
   if (!current() || !select.isConnected) return;
   status.textContent = error.message;
   more.hidden = false;
  } finally { more.disabled = false; }
 };
 more.addEventListener("click", load);
 select.addEventListener("change", () => { title.hidden = select.value !== "new"; });
 if (conv) addTopics((view.topics || []).filter(t => t.state === "active" && t.id !== message.topic));
 const controls = el("fieldset", {}, el("label", {}, "Destination", select), title, more);
 dialog({title:"Move to topic", body:[preview, controls, status],
  focus:select, ok:"Review move", run:async () => {
   if (!current()) throw Error("This conversation changed. Open the move again.");
   const destination = select.value;
   const name = input.value.trim();
   if (destination === "new" && !name) throw Error("Enter a new topic name.");
   const label = destination === "new" ? name : select.selectedOptions[0].textContent;
   controls.disabled = true;
   status.textContent = "Checking move…";
   let review;
   try {
    review = await api("/api/topic/organization/preview", {
     conv, ...(!conv ? {peer:view.peer} : {}), ids:[message.id],
     topic:destination === "new" ? freshID : destination === "main" ? "" : destination,
     ...(destination === "new" ? {new:true,title:name} : destination === "main" ? {main:true} : {}),
    });
   } finally { status.textContent = ""; controls.disabled = false; }
   if (!current() || !select.isConnected) return;
   const progress = el("p", {role:"status", class:"hint"});
   dialog({title:"Review move", body:[el("p", {}, "Move one message to “" + label + "”?"), preview, progress],
    ok:"Move message", run:async () => {
     if (!current()) throw Error("This conversation changed. Open the move again.");
     progress.textContent = "Moving…";
     try {
      await api("/api/topic/organization/apply", review);
     } finally { progress.textContent = ""; }
     if (current()) moved();
    }});
  }});
 if (!conv) { status.textContent = "Loading topics…"; void load(); }
}
const DECISION_ACTIONS = new Set(['resolve','accept','accept_always','decline','reply','approve']);
const NEEDS_YOU_REASONS = new Set(['agent_needs_human','agent_awaiting','agent_interrupted']);
const hasLocalDecision = actions => Array.isArray(actions) && actions.some(a => DECISION_ACTIONS.has(a));
const cleanReason = text => String(text || '').replace(/^Needs you:\s*/i, '').trim();

export function topicNeedsMessageKey(m) {
 return JSON.stringify([m.id, m.dir, m.from, m.target, m.pid, m.state, m.detail, m.job_detail, m.exec, m.continuation, m.attention, m.actions, m.deleted]);
}

function isLocalDecisionMessage(m, isThread) {
 if (!m || m.deleted) return false;
 const actions = Array.isArray(m.actions) ? m.actions : [];
 if (!hasLocalDecision(actions)) return false;
 const st = m.dir === 'in' ? m.state : m.exec?.stale ? '' : m.exec?.state;
 if (st === 'needs_human' || st === 'held' || st === 'awaiting') return true;
 if (st === 'interrupted') return m.kind === 'question' || m.kind === 'task';
 return !!isThread && m.dir === 'out' && actions.includes('resolve');
}

function isDismissedItem(dismissed, { conv = '', peer = '', id = '', version = '', viewSeq = 0, overviewSeq = 0, offscreen = false }) {
 const d = dismissed && id ? dismissed[id] : null;
 if (!d) return false;
 if (conv ? d.conv !== conv : (!!d.conv || d.peer !== peer)) return false;
 if (!offscreen) {
  if (d.offscreen) return false;
  if ((viewSeq || 0) > (d.viewSeq || 0)) return false;
  return d.version === version;
 }
 if (conv) {
  if (!d.offscreen) return false;
  if ((viewSeq || 0) > (d.viewSeq || 0)) return false;
  if ((overviewSeq || 0) > (d.seq || 0)) return false;
  return d.version === version;
 }
 if ((overviewSeq || 0) > (d.seq || 0)) return false;
 return d.version === version;
}

/** Exact locally actionable Needs you items for one topic (MEL-930).
 *  Aligned with AgentNet Conversation.topics.tsx: only current local decisions,
 *  never continue/do_it/retry-only, remote needs_human, stale, frozen, or old
 *  overview rows when live message actions are explicitly empty.
 *  Authorized resolve is true only when live actions explicitly include "resolve". */
export function topicNeedsYouItems({ conv = '', peer = '', topic = '', pendingIDs = [], view = null, overview = null, dismissed = null } = {}) {
 const items = [], seen = new Set(), exactPending = new Set(Array.isArray(pendingIDs) ? pendingIDs : []);
 if (conv) {
  const topicID = topic || '';
  const matchingView = view && (!view.id || view.id === conv) ? view : null;
  if (matchingView?.frozen || (!matchingView && overview?.dms?.find(d => d && d.id === conv)?.frozen)) return items;
  const loadedIDs = new Set((matchingView?.messages || []).filter(m => m && m.id).map(m => m.id));
  const convNeeds = (overview?.needs_you || []).filter(c => c && c.conv === conv);
  const byID = new Map(convNeeds.filter(c => c.id).map(c => [c.id, c]));
  const viewNewer = !!(matchingView?.seq && overview?.seq && matchingView.seq > overview.seq);
  for (const m of matchingView?.messages || []) {
   if (!m || !m.id || (m.topic || '') !== topicID || m.event || m.topic_event || m.deleted || m.excerpt_pid) continue;
   const ci = byID.get(m.id);
   if (ci && !viewNewer && (ci.decide_on || ci.stale)) continue;
   if (m.dir === 'out' && m.exec?.host && overview?.me?.address && m.exec.host !== overview.me.address) continue;
   if (!isLocalDecisionMessage(m, false)) continue;
   const version = topicNeedsMessageKey(m);
   if (isDismissedItem(dismissed, { conv, id: m.id, version, viewSeq: matchingView?.seq || 0, overviewSeq: overview?.seq || 0, offscreen: false })) continue;
   const reason = cleanReason(m.job_detail || (!viewNewer ? ci?.why : '') || m.state_text);
   const raw = m.edited ? (typeof m.text === 'string' ? m.text : '') : (m.body || '');
   items.push({ id: m.id, conv, peer: '', topic: topicID, reason, excerpt: maskSpoilers(raw || (!viewNewer ? ci?.excerpt : '') || ''), canResolve: m.actions.includes('resolve'), version, offscreen: false });
   seen.add(m.id);
  }
  if (!matchingView || matchingView.older) {
   for (const c of convNeeds) {
    if (!c.id || seen.has(c.id) || loadedIDs.has(c.id)) continue;
    if (c.decide_on || c.stale || !NEEDS_YOU_REASONS.has(c.reason) || !hasLocalDecision(c.actions)) continue;
    if (!exactPending.has(c.id)) continue;
    const version = JSON.stringify(c);
    if (isDismissedItem(dismissed, { conv, id: c.id, version, viewSeq: matchingView?.seq || 0, overviewSeq: overview?.seq || 0, offscreen: true })) continue;
    items.push({ id: c.id, conv, peer: '', topic: topicID, reason: cleanReason(c.why), excerpt: maskSpoilers(c.excerpt || ''), canResolve: c.actions.includes('resolve'), version, offscreen: true });
    seen.add(c.id);
   }
  }
  return items;
 }
 if (!peer || !topic) return items;
 const threadView = view && (view.id === topic || view.topic?.id === topic) ? view : null;
 const loadedIDs = new Set((threadView?.messages || []).filter(m => m && m.id).map(m => m.id));
 const reviews = (overview?.review || []).filter(r => r && !r.notice && !r.stale && !r.decide_on && (!r.reason || r.reason === 'held' || NEEDS_YOU_REASONS.has(r.reason)) && r.peer === peer);
 const byID = new Map(reviews.map(r => [r.id, r]));
 const viewNewer = !!(threadView?.seq && overview?.seq && threadView.seq > overview.seq);
 for (const m of threadView?.messages || []) {
  if (!m || !m.id || m.deleted || (m.kind === 'message' && m.status === 'review_notice' && !m.reply_to)) continue;
  if (!isLocalDecisionMessage(m, true)) continue;
  const version = topicNeedsMessageKey(m);
  if (isDismissedItem(dismissed, { conv: '', peer, id: m.id, version, viewSeq: threadView?.seq || 0, overviewSeq: overview?.seq || 0, offscreen: false })) continue;
  const r = byID.get(m.id);
  const raw = m.edited ? (typeof m.text === 'string' ? m.text : '') : (m.body || '');
  items.push({ id: m.id, conv: '', peer, topic, reason: cleanReason(m.detail || (!viewNewer ? r?.why : '') || m.state_text), excerpt: maskSpoilers(raw || (!viewNewer ? r?.excerpt : '') || ''), canResolve: m.actions.includes('resolve'), version, offscreen: false });
  seen.add(m.id);
 }
 if (!threadView || threadView.older) {
  for (const r of reviews) {
   if (!r.id || seen.has(r.id) || loadedIDs.has(r.id) || (r.id !== topic && !exactPending.has(r.id))) continue;
   const version = JSON.stringify(r);
   if (isDismissedItem(dismissed, { conv: '', peer, id: r.id, version, viewSeq: threadView?.seq || 0, overviewSeq: overview?.seq || 0, offscreen: true })) continue;
   items.push({ id: r.id, conv: '', peer, topic, reason: cleanReason(r.why), excerpt: maskSpoilers(r.excerpt || ''), canResolve: false, version, offscreen: true });
   seen.add(r.id);
  }
 }
 return items;
}

const unreadFirst=(a,b)=>Number(b.unread>0)-Number(a.unread>0)||Date.parse(b.last_at||'')-Date.parse(a.last_at||'')||String(b.topic??b.id).localeCompare(String(a.topic??a.id))||String(a.conv||a.peer||'').localeCompare(String(b.conv||b.peer||''));
export function topicControls(root,{api,choose,chooseRoot,fresh,changed,announce,isFresh=()=>false,openItem=null,resolveItem=null}) {
 const doc=root.ownerDocument,win=doc.defaultView,bar=doc.createElement('nav');bar.className='topics-bar';bar.setAttribute('aria-label','Topics');
 const zoom=root.querySelector('#zoom');if(zoom)zoom.before(bar);else root.querySelector('.conv-head').after(bar);
 const node=(tag,text='',props={})=>{const n=doc.createElement(tag);if(text)n.textContent=text;Object.assign(n,props);return n;};
 const button=(text,fn)=>node('button',text,{type:'button',className:'an-hit',onclick:e=>{if(!dead)return fn(e);}});
 let scope={},topics=[],current='',all=null,timer=null,seq=0,dead=false,person=null,views={},personStamp='',personSeq=0,personReady=false,refreshList=null,refreshOpenPanel=null,meta={},contentStamp='';
 const barNodes=new Map(),barStable=holdChoices(bar,{key:t=>t.id,onChange:()=>paint()});
 const openExact=item=>{if(openItem)return openItem(item);if(person&&item.conv)return chooseRoot(item.conv,item.topic||'');return choose(item.topic||'');};
 const liveOverview=()=>typeof meta.getOverview==='function'?meta.getOverview():meta.overview;
 const liveDismissed=()=>typeof meta.getDismissed==='function'?meta.getDismissed():meta.dismissed||null;
 const viewFor=conv=>{
  if(conv){const live=typeof meta.getView==='function'?meta.getView(conv):null;if(live&&live.id===conv)return live;return views[conv]||(meta.view?.id===conv?meta.view:null);}
  return (typeof meta.getView==='function'?meta.getView(''):null)||meta.view||null;
 };
 const needsForTopic=t=>{
  if(person&&t.conv!==undefined)return topicNeedsYouItems({conv:t.conv,topic:t.topic||'',pendingIDs:t.native?.pending_ids||t.main?.pending_ids||t.pending_ids||[],view:viewFor(t.conv),overview:liveOverview(),dismissed:liveDismissed()});
  if(scope.conv)return topicNeedsYouItems({conv:scope.conv,topic:t.root?'':(t.topic??t.id??''),pendingIDs:t.pending_ids||[],view:viewFor(scope.conv),overview:liveOverview(),dismissed:liveDismissed()});
  return topicNeedsYouItems({peer:t.peer||scope.peer||'',topic:t.id||'',pendingIDs:t.pending_ids||[],view:viewFor(''),overview:liveOverview(),dismissed:liveDismissed()});
 };
 const needsCountFor=t=>{
  const list=needsForTopic(t);
  if(list.length)return list.length;
  if(scope.conv||person)return 0;
  const v=viewFor('');
  if(v&&(v.id===t.id||v.topic?.id===t.id))return 0;
  return t.review||0;
 };
 const needsBadge=n=>n?(n===1?' · Needs you':' · '+n+' need you'):'';
 const buildNeedsNodes=(items,afterOpen=null)=>items.map(item=>{
  const wrap=node('div','',{className:'topic-needs-item'});
  wrap.setAttribute('data-topic-needs-item',item.id);
  wrap.append(node('span',item.reason||'Needs your attention',{className:'topic-needs-reason'}));
  const openBtn=button('Open',()=>{afterOpen?.();void openExact(item);});
  openBtn.className='text-btn an-hit';openBtn.setAttribute('data-topic-needs-open',item.id);
  wrap.append(openBtn);
  if(item.canResolve&&resolveItem){
   const resBtn=button('Mark as handled',()=>{afterOpen?.();void resolveItem(item);});
   resBtn.className='text-btn an-hit';resBtn.setAttribute('data-topic-needs-resolve',item.id);
   wrap.append(resBtn);
  }
  return wrap;
 });
 const flatEntries=()=>personTopicEntries(person.roots,views,person.main).map(t=>({...t,last_at:t.native?.last_at||views[t.conv]?.main_topic?.last_at||t.root.last_at||'',unread:t.topic?t.native?.unread||0:views[t.conv]?.main_topic?.unread??t.root.scopes?.find(s=>!s.topic)?.unread??0}));
 const request=async(what,ids,counts)=>{
  if(!person)return api('/api/topic/'+what,{...scope,id:'',ids,counts});
  const selected=flatEntries().filter(t=>ids.includes(t.key)&&t.native),groups=new Map();
  for(const t of selected){const group=groups.get(t.conv)||{ids:[],counts:{}};group.ids.push(t.topic);group.counts[t.topic]=counts[t.key];groups.set(t.conv,group);}
  const results=await Promise.all([...groups].map(([conv,g])=>api('/api/topic/'+what,{conv,id:'',...g})));
  return {note:results.map(r=>r.note).filter(Boolean).join(' ')};
 };
 function close(){if(timer)win.clearTimeout(timer);timer=null;all?.cleanup?.();all?.remove();all=null;refreshList=null;refreshOpenPanel=null;seq++;}
 function openNeedsPanel(getItems,title){
  const items=typeof getItems==='function'?getItems():getItems;
  if(dead||!items.length)return;close();
  all=node('section','',{className:'topics-list topic-needs-dialog'});all.setAttribute('role','dialog');all.setAttribute('aria-modal','true');all.setAttribute('aria-label','Needs you in this topic');
  const restore=root.getRootNode().activeElement,siblings=[...root.children].filter(n=>!n.inert),popup=all;
  const finish=()=>{if(dead||all!==popup)return;close();restore?.focus?.();};
  const closeBtn=button('Close',finish);
  const body=node('div','',{className:'topic-needs'});body.setAttribute('data-topic-needs-you','');
  const fillBody=list=>{body.replaceChildren(...buildNeedsNodes(list,finish));};
  fillBody(items);
  refreshOpenPanel=()=>{if(dead||all!==popup)return;const next=typeof getItems==='function'?getItems():[];if(!next.length){finish();return;}fillBody(next);};
  popup.append(node('h2','Needs you'+(title?' · '+title:'')),closeBtn,body);
  root.append(popup);for(const n of siblings)n.inert=true;bar.inert=true;
  const keydown=e=>{if(dead||all!==popup)return;if(e.key==='Escape'){e.preventDefault();finish();}if(e.key==='Tab'){const focus=[...popup.querySelectorAll('button,input')].filter(n=>!n.disabled&&!n.hidden),i=focus.indexOf(root.getRootNode().activeElement);if(e.shiftKey&&i===0){e.preventDefault();focus.at(-1)?.focus?.();}else if(!e.shiftKey&&i===focus.length-1){e.preventDefault();focus[0]?.focus?.();}}};
  popup.addEventListener('keydown',keydown);
  popup.cleanup=()=>{popup.removeEventListener('keydown',keydown);for(const n of siblings)n.inert=false;bar.inert=false;};
  closeBtn.focus();
 }
 async function list(){
  if(dead)return;close();const version=seq;
  all=node('section','',{className:'topics-list'});all.setAttribute('role','dialog');all.setAttribute('aria-modal','true');all.setAttribute('aria-label','All topics');
  const restore=root.getRootNode().activeElement,siblings=[...root.children].filter(n=>!n.inert),popup=all;
  const finish=()=>{if(dead||all!==popup)return;close();restore?.focus?.();};
  const control=(text,fn)=>button(text,e=>{if(all===popup)return fn(e);});
  const search=node('input','',{type:'search',placeholder:'Search topics'});search.setAttribute('aria-label','Search topics');
  const clear=control('Clear search',()=>{search.value='';reset();});
  const filters=node('div','',{className:'topics-actions'}),names=node('div','',{className:'topics-actions'}),renamePanel=node('form'),rows=node('ul','',{className:'topics-rows'}),actions=node('div','',{className:'topics-actions'}),status=node('p','',{className:'hint'}),retry=control('Try again',()=>page.retry()),more=control('Show more',()=>page.more());
  renamePanel.hidden=true;
  status.setAttribute('role','status');rows.setAttribute('aria-label','Active topics');
  popup.append(node('h2','All topics'),control('Close',finish),search,clear,filters,names,renamePanel,actions,status,retry,rows,more,node('p',scope.conv?'Done and Reopen are shared. Conversation topic names change for everyone with access. Main and device names, Archive and Delete for me stay personal.':'Names, Done and Archive sync across your linked devices. Delete for me leaves others’ copies.',{className:'hint'}));
  root.append(popup);for(const n of siblings)n.inert=true;bar.inert=true;
  const flat=!!person;let filter='active',selected=new Set(),counts=new Map(),busy=false,confirming=false,note='',cards=new Map(),queryScope='',editing=null;
  const stable=holdChoices(rows,{key:t=>t.id,onChange:()=>render()});
  const page=pagedChoices({key:t=>t.id,onChange:()=>render(),pageSize:TOPIC_UI.pageSize,load:async(before,limit,query)=>{
   const captured=JSON.parse(query);
   if(flat){const p=await flatPage(captured.state,captured.q);return {rows:p.topics,total:p.topics.length,next:''};}
   const q=new URLSearchParams({...scope,...(meta.binding?.agent?{agent_host:meta.binding.host,agent_key:meta.binding.key,agent_id:meta.binding.id}:{}),...(captured.q?{q:captured.q}:{state:captured.state}),limit:String(limit),...(before?{before}:{})});
   const p=await api('/api/topics?'+q);return{rows:p.topics||[],total:p.matched,next:p.next,content:p.content,seq:p.seq};
  }});
  const filterButtons=['active','done','archived'].map(f=>{const b=control(f[0].toUpperCase()+f.slice(1),()=>{filter=f;reset();});filters.append(b);return b;});
  if(scope.conv||person)names.append(control('Rename Main…',e=>renameTopic({conv:person?.main||scope.conv,root:true,title:views[person?.main||scope.conv]?.main_topic?.title||'Main flow'},e.currentTarget)));
  function renameTopic(t,restore,present=()=>true){
   if(busy||confirming||dead||all!==popup)return;
   const route=flat?{conv:t.conv,peer:'',id:t.topic||'',...(!t.topic?{root:true}:{})}:scope.conv?{conv:scope.conv,peer:'',id:t.root?'':t.id,...(t.root?{root:true}:{})}:{peer:t.peer||scope.peer||'',id:t.id};
   const shared=!!route.conv&&!route.root,captured=JSON.stringify(scope),edit={};editing=edit;stable.select(true);
   const valid=()=>!dead&&all===popup&&seq===version&&JSON.stringify(scope)===captured&&editing===edit&&present();
   const input=node('input','',{value:t.title||'',maxLength:64,autocomplete:'off'}),automatic=node('input','',{type:'checkbox',className:'an-hit'}),error=node('p','',{className:'error'}),buttons=node('div','',{className:'topics-actions'});
   input.setAttribute('aria-label','Topic name');automatic.setAttribute('aria-label',shared?'Use automatic title for everyone':'Use automatic title');error.setAttribute('role','alert');
   const cancel=()=>{if(editing!==edit)return;editing=null;renamePanel.replaceChildren();renamePanel.hidden=true;stable.select(selected.size>0);restore?.focus?.();};
   const save=control('Save name',async()=>{
    if(!valid()){error.textContent='The workspace changed. Reopen this topic.';return;}
    const title=automatic.checked?'':input.value.trim();if(!automatic.checked&&(!title||title.length>64)){error.textContent='Give the topic a name of up to 64 characters, or choose its automatic title.';return;}
    busy=true;save.disabled=true;input.disabled=true;automatic.disabled=true;
    try{const result=await api('/api/topic/rename',{...route,title});if(!valid())return;note=result.note||'Topic name saved.';announce(note);cancel();await changed();if(!dead&&all===popup){page.retry();render();}}
    catch(reason){if(valid())error.textContent=reason?.message||'The topic name could not be saved.';}
    finally{busy=false;if(valid()){save.disabled=false;automatic.disabled=false;input.disabled=automatic.checked;}}
   });
   automatic.onchange=()=>{input.disabled=automatic.checked||busy;};
   renamePanel.onsubmit=e=>{e.preventDefault();if(!busy)void save.onclick(e);};
   renamePanel.replaceChildren(node('h3','Rename topic'),node('p',shared?'This name changes for everyone with access to this topic. Resetting restores the automatic title for everyone.':'The name syncs across your linked devices. Other people keep their own names.'),node('label','Name'),input,node('label',shared?'Use automatic title for everyone':'Use automatic title'),automatic,error,buttons);
   buttons.append(control('Cancel name change',cancel),save);renamePanel.hidden=false;input.focus();
  }
  function renderActions(){
   if(confirming)return;actions.replaceChildren();if(!selected.size)return;
   actions.append(node('span',selected.size+' selected'),control('Cancel selection',()=>{selected.clear();counts.clear();stable.release();render();}));
   for(const [what,label]of [['delete','Delete for me'],['done','Mark done'],['archive','Archive']]){const b=control(label,()=>confirm(what,label));b.disabled=busy;actions.append(b);}
  }
  function render(){
   if(dead||all!==popup)return;
   const p=page.state;filterButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(['active','done','archived'][i]===filter)));
   rows.setAttribute('aria-label',filter[0].toUpperCase()+filter.slice(1)+' topics');rows.setAttribute('aria-busy',String(p.loading));
   status.textContent=note||p.error||(p.loading?'Loading…':!p.rows.length?'No '+(search.value.trim()?'matching':filter)+' topics.':'');status.setAttribute('role',p.error?'alert':'status');
   status.classList.toggle('sr-only',!!(p.loading&&p.rows.length));
   retry.hidden=!p.error;more.hidden=!p.next;more.disabled=p.loading;clear.hidden=!search.value;
   const choices=stable.update(p.rows),keep=new Set(),nodes=[];
   for(const {row:t,present} of choices){
    let card=cards.get(t.id);
    if(!card){const row=node('li','',{className:'topic-row'}),check=node('input','',{type:'checkbox',className:'an-hit'}),go=control('',()=>{}),summary=node('small'),preview=node('small'),needs=node('div','',{className:'topic-needs',hidden:true}),rename=control('',e=>{if(card.present)renameTopic(card.topic,e.currentTarget,()=>card.present);});needs.setAttribute('data-topic-needs-you','');row.setAttribute('data-topic-id',t.id);row.append(check,go,summary,preview,needs,rename);card={row,check,go,summary,preview,needs,rename};cards.set(t.id,card);
     check.onchange=()=>{if(dead||all!==popup||!card.present)return;const t=card.topic;if(check.checked){if(!selected.has(t.id))counts.set(t.id,t.count);selected.add(t.id);}else{selected.delete(t.id);counts.delete(t.id);}stable.select(selected.size>0);renderActions();};
     go.onclick=()=>{if(dead||all!==popup||!card.present)return;const t=card.topic;stable.release();finish();flat?chooseRoot(t.conv,t.topic):choose(t.id);};
    }
    const needsItems=present?needsForTopic(t):[],needsCount=present?needsCountFor(t):0;
    card.topic=t;card.present=present;card.check.checked=selected.has(t.id);card.check.disabled=!present||busy||confirming||flat&&!t.native;card.check.setAttribute('aria-label','Select '+(t.title||'Untitled topic'));
    card.go.textContent=(t.title||'Untitled topic')+' · '+t.state;card.go.setAttribute('aria-disabled',String(!present));
    card.rename.textContent='Rename topic '+(t.title||'Untitled topic')+'…';card.rename.disabled=!present||busy||confirming;
    card.summary.textContent=present?(t.count||0)+(t.count===1?' message':' messages')+needsBadge(needsCount)+(t.unread?' · '+t.unread+' unread':'')+(t.guests?' · '+t.guests+(t.guests===1?' guest':' guests'):''):'No longer available';card.preview.textContent=maskSpoilers(t.last||'');
    card.needs.hidden=!present||!needsItems.length;
    card.needs.replaceChildren(...(present&&needsItems.length?buildNeedsNodes(needsItems,()=>{stable.release();finish();}):[]));
    keep.add(t.id);nodes.push(card.row);
   }
   for(const id of cards.keys())if(!keep.has(id))cards.delete(id);placeChoices(rows,nodes);renderActions();
  }
  function confirm(what,label){
   confirming=true;const ids=[...selected],covered=Object.fromEntries(ids.map(id=>[id,counts.get(id)]));actions.replaceChildren(node('p',label+' '+ids.length+' topics? '+(what==='delete'?'Other people keep their copies. People chats: your devices; agent chats: this device.':what==='done'&&scope.conv?'Shared with everyone.':'On your linked devices.')));
   const cancel=()=>{if(timer)win.clearTimeout(timer);timer=null;confirming=false;note='Cancelled; nothing changed.';render();};
   actions.append(control('Cancel',cancel),control('Confirm',()=>{
    actions.replaceChildren(control('Undo',cancel));note='Will apply in six seconds.';status.textContent=note;
    timer=win.setTimeout(async()=>{timer=null;if(dead||all!==popup||seq!==version)return;busy=true;note='Applying…';status.textContent=note;actions.replaceChildren();try{const r=await request(what,ids,covered);if(dead||all!==popup)return;selected.clear();counts.clear();stable.release();announce(r.note);await changed();if(dead||all!==popup)return;note=r.note;confirming=false;page.retry();}catch{if(all===popup){note='These topics couldn’t change. Try again.';confirming=false;}}finally{busy=false;if(all===popup)render();}},TOPIC_UI.undoDelay);
   }));
  }
  function sync(){const q=search.value.trim(),key=JSON.stringify({state:q?'':filter,q});if(key!==queryScope){queryScope=key;stable.reset();selected.clear();counts.clear();}page.update(key,contentStamp,true);}
  function reset(){if(dead||all!==popup)return;note='';if(timer)win.clearTimeout(timer);timer=null;confirming=false;sync();render();}
  refreshList=()=>{if(!busy)sync();};refreshOpenPanel=()=>{if(!dead&&all===popup)render();};search.oninput=reset;
  const keydown=e=>{if(dead||all!==popup)return;if(e.key==='Escape'){e.preventDefault();finish();}if(e.key==='Tab'){const focus=[...popup.querySelectorAll('button,input')].filter(n=>!n.disabled&&!n.hidden),i=focus.indexOf(root.getRootNode().activeElement);if(e.shiftKey&&i===0){e.preventDefault();focus.at(-1)?.focus?.();}else if(!e.shiftKey&&i===focus.length-1){e.preventDefault();focus[0]?.focus?.();}}};popup.addEventListener('keydown',keydown);
  popup.cleanup=()=>{popup.removeEventListener('keydown',keydown);page.stop();stable.stop();cards.clear();for(const n of siblings)n.inert=false;bar.inert=false;};
  popup.querySelector('button').focus();sync();
 }
 async function flatPage(state,q){
  const captured=person,version=personSeq,visit=seq;if(!captured||dead)return{topics:[],next:''};
  const loaded=await Promise.all(captured.roots.map(async r=>[r.id,r.id===scope.conv&&captured.view?captured.view:await api('/api/dm?id='+encodeURIComponent(r.id))]));
  if(dead||seq!==visit||!person||person.main!==captured.main||version!==personSeq)return{topics:[],next:''};
  views=Object.fromEntries(loaded);personReady=true;paint();const words=q.toLowerCase().split(/\s+/).filter(Boolean);
  return{topics:flatEntries().filter(t=>(q||t.state===state)&&words.every(w=>(t.title+' '+maskSpoilers(t.native?.auto_title||'')+' '+t.last).toLowerCase().includes(w))).sort(unreadFirst).map(t=>({...t,id:t.key})),next:''};
 }
 function paint(){
  if(dead)return;const nodes=[],keep=new Set(),put=(id,text,click)=>{let b=barNodes.get(id);if(!b){b=button(text,()=>{if(barNodes.get(id)===b)return b.run?.();});barNodes.set(id,b);}b.textContent=text;b.run=click;keep.add(id);nodes.push(b);return b;};
  let entries=person?flatEntries():topics,picked=[],mainUnread=meta.mainUnread??(person?views[person.main]?.main_topic?.unread??person.roots.find(r=>r.id===person.main)?.scopes?.find(s=>!s.topic)?.unread:undefined);
  const mainConv=person?.main||scope.conv||'',mainView=viewFor(mainConv);
  const mainTopicObj=mainView?.main_topic;
  const mainLabel=(mainTopicObj?.renamed&&mainTopicObj.title?mainTopicObj.title:meta.mainRenamed&&meta.mainTitle?meta.mainTitle:'').slice(0,40)||(root.clientWidth<700?'Main':'Main flow');
  const mainNeeds=mainConv?topicNeedsYouItems({conv:mainConv,topic:'',pendingIDs:mainTopicObj?.pending_ids||[],view:mainView,overview:liveOverview(),dismissed:liveDismissed()}):[];
  // A chat with only its main topic shows just New topic (owner, 2026-12-20: no topics bar until a 2nd topic).
  if(!isFresh()&&!current&&!entries.length&&!mainNeeds.length&&!((meta.unreadTotal??0)>(mainUnread||0))){const fb=put('new','New topic',fresh);fb.setAttribute('aria-label','New topic');fb.setAttribute('aria-pressed','false');for(const id of barNodes.keys())if(!keep.has(id))barNodes.delete(id);placeChoices(bar,nodes);return;}
  const main=scope.conv||person?put('main',mainLabel+needsBadge(mainNeeds.length)+(mainUnread?' · '+mainUnread+' unread':''),()=>{barStable.release();person?chooseRoot(person.main,''):choose('');}):null;
  if(main){main.setAttribute('aria-pressed',String(person?scope.conv===person.main&&!current&&!isFresh():!current&&!isFresh()));main.dataset.needsYou=mainNeeds.length?String(mainNeeds.length):'';}
  if(person){const selected=entries.find(t=>t.conv===scope.conv&&t.topic===current);picked=selected?[{...selected,id:selected.key}]:[];}
  else{const rank=(a,b)=>Number(needsCountFor(b)>0)-Number(needsCountFor(a)>0)||unreadFirst(a,b);picked=[...topics].filter(t=>t.state==='active'||t.id===current||needsCountFor(t)>0).sort(rank).slice(0,TOPIC_UI.barMax);const opened=topics.find(t=>t.id===current);if(opened&&!picked.includes(opened)){if(picked.length)picked[picked.length-1]=opened;else picked.push(opened);}}
  for(const {row:t,present}of barStable.update(picked)){const nc=present?needsCountFor(t):0;const b=put('topic:'+t.id,(t.title||'Untitled').slice(0,40)+needsBadge(nc)+(t.unread?' · '+t.unread+' unread':''),()=>{if(!present)return;barStable.release();person?chooseRoot(t.conv,t.topic):choose(t.id);});b.className='topic-chip an-hit';b.title=t.title+' · '+t.state;b.setAttribute('aria-pressed',String((person?t.conv===scope.conv&&t.topic===current:current===t.id)&&!isFresh()));b.setAttribute('aria-disabled',String(!present));b.dataset.needsYou=nc?String(nc):'';}
  const openNeedsFor=()=>{const curEntries=person?flatEntries():topics;const curTopic=person?curEntries.find(t=>t.conv===scope.conv&&t.topic===current):topics.find(t=>t.id===current);if(curTopic)return needsForTopic(curTopic);const mc=person?.main||scope.conv||'',mv=viewFor(mc);return mc&&!current?topicNeedsYouItems({conv:mc,topic:'',pendingIDs:mv?.main_topic?.pending_ids||[],view:mv,overview:liveOverview(),dismissed:liveDismissed()}):[];};
  const openTopic=person?entries.find(t=>t.conv===scope.conv&&t.topic===current):topics.find(t=>t.id===current);
  const openNeeds=openTopic?needsForTopic(openTopic):scope.conv&&!current?mainNeeds:[];
  if(openNeeds.length&&!isFresh()){
   const nb=put('needs','Needs you ('+openNeeds.length+')',()=>openNeedsPanel(openNeedsFor,openTopic?.title||mainLabel));
   nb.className='topic-needs-btn an-hit';nb.setAttribute('data-topic-needs-btn','');
  }
  const pickedIDs=new Set(picked.map(t=>t.id));
  const hiddenNeeds=(person?entries.map(e=>({...e,id:e.key})):topics).filter(t=>!pickedIDs.has(t.id)&&needsCountFor(t)>0).length;
  const total=meta.unreadTotal??(person?person.roots.reduce((n,r)=>n+(r.unread||0),0):undefined),other=typeof total==='number'?Math.max(0,total-(mainUnread||0)-picked.reduce((n,t)=>n+(t.unread||0),0)):0;
  put('all',(root.clientWidth<700?'All':'All topics')+(person?(personReady?' ('+entries.length+')':''):' ('+topics.length+')')+(hiddenNeeds?' · '+hiddenNeeds+' needs you':'')+(other?' · '+other+' unread in other topics':''),()=>void list());
  const freshButton=put('new',root.clientWidth<700?'+ New':'New topic',fresh);freshButton.setAttribute('aria-label','New topic');freshButton.setAttribute('aria-pressed',String(isFresh()));
  const t=topics.find(t=>t.id===current);if(t)put('state',t.state==='active'?(root.clientWidth<700?'Done':'Mark done'):'Reopen',async()=>{try{const r=await api('/api/topic/'+(t.state==='active'?'done':'reopen'),{...scope,id:t.id,count:t.count});if(dead)return;announce(r.note);await changed();}catch{if(!dead)announce('This topic couldn’t change. Try again.');}});
  for(const id of barNodes.keys())if(!keep.has(id))barNodes.delete(id);placeChoices(bar,nodes);
 }
 function update(nextScope,nextTopics,id,nextPerson=null,nextMeta={}){
  if(dead)return;const scopeChanged=JSON.stringify([scope,meta.binding])!==JSON.stringify([nextScope,nextMeta.binding])||person?.main!==nextPerson?.main;if(scopeChanged){close();barStable.reset();}
  scope={...nextScope};topics=nextTopics||[];current=id||'';person=nextPerson;meta=nextMeta;
  const stamp=person?JSON.stringify([person.main,person.roots.map(r=>[r.id,r.count,r.last_at,r.unread]),person.view?.topics,person.view?.main_topic]):'';
  if(person){views[scope.conv]=person.view;if(stamp!==personStamp){personStamp=stamp;personReady=false;personSeq++;}}
  else{personStamp='';personSeq++;personReady=false;views={};}
  const revision=meta.revision??JSON.stringify([topics,stamp]);if(contentStamp!==revision){contentStamp=revision;refreshList?.();}paint();refreshOpenPanel?.();
 }
 return{update,repaint(){paint();refreshOpenPanel?.();},viewFor,show(visible){bar.hidden=!visible;if(!visible)close();},stop(){if(dead)return;dead=true;close();barStable.stop();barNodes.clear();bar.remove();}};
}

// Presentation only. Every entry retains its signed root and native topic route.
// Names never combine identities; guest-only rooms stay outside a person's chat.
export function personRoots(overview, dm) {
  const person = dm?.peer?.person;
  if (!person || dm.kind === 'group' || dm.role && dm.role !== 'member') return [];
  return (overview?.dms || []).filter(d => d.peer?.person === person && d.kind !== 'group' && (!d.role || d.role === 'member'));
}
export function orderedPersonRoots(roots) {
  return [...roots].sort((a,b) => (a.created || '').localeCompare(b.created || '') || a.id.localeCompare(b.id));
}
// Initial Main uses immutable creation order and the populated preference. Pin its exact
// root in the persisted workspace preference; sync/activity never reroutes it.
export function personMainRoot(roots) {
  const ranked=orderedPersonRoots(roots);
  return (ranked.find(r=>r.count>0) || ranked[0])?.id || '';
}
export function mainPreferences(workspace, storage) {
  const key='agentnet.messenger.mains.'+workspace;
  let saved={};
  try { saved=JSON.parse(storage()?.getItem(key) || '{}'); } catch { /* UI preference only */ }
  return (roots,person)=>{
    const eligible=roots.filter(r=>r.peer?.person===person&&r.kind!=='group'&&(!r.role||r.role==='member'));
    if(!person||!eligible.length)return '';
    let id=saved?.[person];
    if(typeof id!=='string'||!eligible.some(r=>r.id===id)) {
      id=personMainRoot(eligible);
      saved={...saved,[person]:id};
      try { storage()?.setItem(key,JSON.stringify(saved)); } catch { /* UI preference only */ }
    }
    return id;
  };
}
export function personTopicEntries(roots, views, main = '') {
  const entries=[];
  for(const root of orderedPersonRoots(roots)) {
    const view=views[root.id], topics=view?.topics || [], messages=view?.messages?.filter(m=>!m.topic && !m.topic_event && !m.event);
    const count=messages ? messages.length : root.count;
    const text=m=>m?.deleted ? 'Message deleted' : maskSpoilers(m?.edited ? m.text || '' : m?.body || '');
    const body=messages ? text(messages[0]) : undefined;
    const named=view?.main_topic;
    const title=(named?.renamed ? named.title : maskSpoilers(named?.title || '')) || (count ? body || maskSpoilers(root.title || '') || 'Untitled topic' : 'Empty topic');
    if(root.id !== main && (!view || count > 0 || !topics.length)) entries.push({key:root.id+':',conv:root.id,topic:'',title,last:messages ? text(messages.at(-1)) : maskSpoilers(root.last || ''),count,
      unread:messages ? messages.filter(m=>m.unread).length : Math.max(0,(root.unread || 0)-topics.reduce((n,t)=>n+(t.unread || 0),0)),state:view?.main_topic?.state || 'active',guests:root.guests || 0,root,main:view?.main_topic});
    for(const native of topics) entries.push({key:root.id+':'+native.id,conv:root.id,topic:native.id,title:(native.renamed ? native.title : maskSpoilers(native.title || '')) || 'Untitled topic',last:maskSpoilers(native.last || ''),count:native.count,
      unread:native.unread || 0,state:native.state || 'active',guests:root.guests || 0,root,native});
  }
  return entries;
}
