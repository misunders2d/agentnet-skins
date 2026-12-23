// Ephemeral presentation shared only by Review and topics. No host/storage/read work.
export const LIST_CHANGED = 'The list changed while loading. Try again.';

export function holdChoices(root, {key, onChange}) {
  let dead=false, pointer=false, focus=false, selected=false, order=[], known=new Map();
  const hold=(kind,value)=>{
    const old=kind==='pointer'?pointer:kind==='focus'?focus:selected;
    if(dead||old===value)return;
    if(kind==='pointer')pointer=value;else if(kind==='focus')focus=value;else selected=value;
    onChange();
  };
  const events={pointerenter:()=>hold('pointer',true),pointerover:()=>hold('pointer',true),pointermove:()=>hold('pointer',true),pointerdown:()=>hold('pointer',true),pointerleave:()=>hold('pointer',false),pointercancel:()=>hold('pointer',false),focusin:()=>hold('focus',true),focusout:e=>{if(!root.contains(e.relatedTarget))hold('focus',false);}};
  for(const [name,fn] of Object.entries(events))root.addEventListener(name,fn);
  return {
    update(rows){
      const latest=new Map(rows.map(row=>[key(row),row]));
      if(!(pointer||focus||selected))order=[...latest.keys()];
      else {const had=new Set(order);for(const id of latest.keys())if(!had.has(id))order.push(id);}
      const choices=order.map(id=>({row:latest.get(id)||known.get(id),present:latest.has(id)})).filter(c=>c.row);
      known=new Map(choices.map(c=>[key(c.row),c.row]));
      return choices;
    },
    select:value=>hold('selected',!!value),
    release(){if(dead)return;const held=pointer||focus||selected;pointer=focus=selected=false;if(held)onChange();},
    reset(){pointer=focus=selected=false;order=[];known.clear();},
    stop(){dead=true;for(const [name,fn] of Object.entries(events))root.removeEventListener(name,fn);order=[];known.clear();}
  };
}

// Refill the displayed prefix from the top on content changes. One request at a
// time, one coalesced pending refill, opaque cursors, at most200 rows/request.
export function pagedChoices({load,key,onChange,pageSize=50}) {
  let dead=false,enabled=false,scope='',revision,epoch=0,running=false,queued=false,pending=null;
  let state={rows:[],total:0,next:'',loading:false,error:''};
  const publish=next=>{state=next;onChange(state);};
  const request=(more=false)=>{
    if(dead||!enabled)return;
    pending={epoch:++epoch,scope,target:more?state.rows.length+pageSize:Math.max(state.rows.length,pageSize),more};
    if(!queued){queued=true;queueMicrotask(()=>{queued=false;void pump();});}
  };
  const pump=async()=>{
    if(running||dead)return;running=true;
    try {while(pending&&!dead){
      const ask=pending;pending=null;
      const valid=()=>!dead&&enabled&&ask.epoch===epoch&&ask.scope===scope;
      if(!valid())continue;
      const prior=state;publish({...state,loading:true,error:''});
      try {
        const rows=ask.more?[...prior.rows]:[],seen=new Set(rows.map(key));
        let after=ask.more?prior.next:'',next='',total=prior.total,stamp,stamped=false;
        const cursors=new Set(after?[after]:[]),bound=Math.ceil(ask.target/Math.min(pageSize,200))+1;
        for(let n=0;n<bound;n++){
          const page=await load(after,Math.min(200,Math.max(pageSize,ask.target-rows.length)),ask.scope);
          if(!valid())break;
          const current=page.content??page.seq;
          if(stamped&&current!==stamp)throw Error(LIST_CHANGED);
          stamped=true;stamp=current;total=page.total;next=page.next||'';
          for(const row of page.rows||[])if(!seen.has(key(row))){seen.add(key(row));rows.push(row);}
          if(next&&(next===after||cursors.has(next)))throw Error(LIST_CHANGED);
          if(!next||rows.length>=ask.target)break;
          cursors.add(next);after=next;
          if(n===bound-1)throw Error(LIST_CHANGED);
        }
        if(valid())publish({rows,total,next,loading:false,error:''});
      } catch(error){if(valid())publish({...state,loading:false,error:error?.message===LIST_CHANGED?LIST_CHANGED:'This list couldn’t load. Try again.'});}
    }} finally {running=false;}
  };
  return {
    get state(){return state;},
    update(nextScope,nextRevision,on=true){
      if(dead||enabled===on&&scope===nextScope&&revision===nextRevision)return;
      const changed=scope!==nextScope;enabled=on;scope=nextScope;revision=nextRevision;++epoch;pending=null;
      if(!enabled||changed)publish({rows:[],total:0,next:'',loading:false,error:''});
      if(enabled)request();
    },
    more(){if(!running&&!pending&&state.next)request(true);},
    retry(){request();},
    stop(){dead=true;enabled=false;++epoch;pending=null;}
  };
}

// Preserve keyed DOM nodes/focus when only scalar text/counts change.
export function placeChoices(root,nodes) {
  const keep=new Set(nodes);
  for(const child of [...root.children])if(!keep.has(child))child.remove();
  nodes.forEach((node,i)=>{if(root.children[i]!==node)root.insertBefore(node,root.children[i]||null);});
}

const messageMarkup = new WeakMap();

export function messageContext(view) {
  if (!view) return "";
  const { peer, role, frozen, members, guests, agents, key, task_grant, question_target, task_target } = view;
  return JSON.stringify([peer, role, frozen, members, guests, agents, key, task_grant, question_target, task_target]);
}

// Keep unchanged messages connected through background updates. Compare the
// projection as well as the rendered UI: an action's binding can change
// without changing its label.
export function placeMessageRows(root, nodes, sameView, messages) {
  const key = row => row.dataset.mid || (row.id.startsWith("m-") ? row.id.slice(2) : "");
  const sources = new Map((messages || []).map(message => [message.id, message]));
  const previous = new Map(sameView ? Array.from(root.children, row => [key(row), row]) : []);
  const active = root.getRootNode().activeElement;
  const result = nodes.map(row => {
    const id = key(row);
    const message = sources.get(id);
    if (!message || message._local) return row;
    const render = messageMarkup.get(row) ?? { html: row.outerHTML, source: JSON.stringify(message) };
    const old = previous.get(id);
    const saved = old && messageMarkup.get(old);
    if (saved?.html === render.html && saved.source === render.source && reviveFiles(old, row)) return old;
    messageMarkup.set(row, render);
    // Reading the message a person jumped to redraws it: its highlight stays.
    if (old?.classList.contains("flash")) row.classList.add("flash");
    return row;
  });
  placeChoices(root, result);
  if (active && root.contains(active) && root.getRootNode().activeElement !== active) {
    active.focus({ preventScroll: true });
  }
}

// Attach media only for rows that won reconciliation. Building a candidate
// row must leave the connected video player and file fetch state in place.
export function messageFileSlot(el, mount) {
  const slot = el("span", { "data-message-file-slot": "" });
  slot.mount = () => { const node = mount(); node.setAttribute("data-message-file", ""); slot.replaceWith(node); };
  return slot;
}

// A retained row keeps its live media. Media retired while the row stayed
// (Review or Outbox released the player) takes the candidate's slot in the
// same place, so connectMessageFiles mounts it again inside the kept row.
// Rows render identical markup, so slots and mounted media pair in order.
function reviveFiles(old, row) {
  if (!old.querySelector("[data-message-file-retired]")) return true;
  const mounted = old.querySelectorAll("[data-message-file]"), slots = row.querySelectorAll("[data-message-file-slot]");
  if (slots.length !== mounted.length) return false;
  mounted.forEach((node, i) => { if (node.hasAttribute("data-message-file-retired")) node.replaceWith(slots[i]); });
  return true;
}

export function connectMessageFiles(view) {
  for (const slot of view?.querySelectorAll("[data-message-file-slot]") || []) slot.mount();
}

// Keep the request bound to the view that offered it. An older response
// must not cover a page already delivered by a host change event.
export function historyPaging({ el, current, host, send, redraw }) {
  const offsets = new WeakMap();
  const displayed = new WeakMap();
  let operation;
  const oldest = view => view?.messages?.[0]?.id;
  const matching = (view, owner) => operation && operation.owner === owner &&
    operation.id === view?.id && operation.oldest === oldest(view) &&
    operation.from === view?.history_older;

  async function request(view, owner) {
    if (current()?.id !== view.id || host() !== owner) return;
    if (matching(view, owner) && operation.state === "loading") return;
    const next = { owner, id: view.id, oldest: oldest(view), from: view.history_older, state: "loading" };
    operation = next;
    redraw();
    try {
      next.state = (await send(view.id, owner)).history_older;
    } catch {
      next.state = "failed";
    }
    if (operation === next && matching(current(), host())) redraw();
  }

  return {
    row(view, directory) {
      const owner = host(), status = matching(view, owner) ? operation.state : view.history_older;
      if (!status) return null;
      const waiting = directory?.current === false && directory.status !== "not_listed";
      const label = status === "unavailable" ? "Earlier messages are no longer on the server." :
        status === "loading" ? (waiting ? "Waiting for connection to load earlier messages…" : "Loading earlier messages…") :
        status === "failed" ? "Couldn't load earlier messages." : "";
      return el("li", { class: "hint", "data-part": "older-history", "data-state": status },
        label && el("span", { role: "status" }, label),
        (status === "available" || status === "failed") && el("button", {
          type: "button", class: "btn", onclick: () => request(view, owner),
        }, status === "failed" ? "Try again" : "Earlier messages"));
    },
    scroll(scroller) {
      const top = scroller.scrollTop, previous = offsets.get(scroller);
      offsets.set(scroller, top);
      if (previous !== undefined && top < previous &&
          top <= Math.max(80, Math.min(480, scroller.clientHeight * 0.75))) {
        scroller.querySelector('[data-part="older-history"][data-state="available"] button')?.click();
      }
    },
    anchor(scroller, view) {
      if (!scroller) return null;
      const prior = displayed.get(scroller), owner = host();
      displayed.set(scroller, { owner, id: view.id, oldest: oldest(view) });
      if (!prior?.oldest || prior.owner !== owner || prior.id !== view.id ||
          prior.oldest === oldest(view) || !view.messages?.some(m => m.id === prior.oldest)) return null;
      const row = scroller.querySelector('[id^="m-"]');
      return row ? { id: row.id, offset: row.getBoundingClientRect().top - scroller.getBoundingClientRect().top } : null;
    },
    restore(scroller, anchor, view) {
      displayed.set(scroller, { owner: host(), id: view.id, oldest: oldest(view) });
      const row = anchor && scroller.querySelector("#" + CSS.escape(anchor.id));
      if (row) scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - anchor.offset;
      offsets.set(scroller, scroller.scrollTop);
      return !!row;
    },
  };
}
