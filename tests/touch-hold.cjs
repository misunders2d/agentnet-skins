// hold: a real touch press held for 400 ms (Chromium touch events, as a finger sends them), shared by
// touch.cjs and message-formatting.cjs. Scrolled into view first like a tap, and only where the
// element is on screen and on top at that point.
// The target is keyed by its stable message id, so a redraw before the press finds that same
// message again (up to 3 lookups). The press waits for a quiet fixture: no pushed change from the
// daemon for 6 s (each one refetches and redraws the whole chat) and the message the same node for 1 s.
// The daemon sends bursts of history changes ("h"), under 3.5 s apart, until they end; 6 s without one
// means the burst is over. Adding a device (browser-provider.cjs) likely triggers them; that cause is
// not proven. The clock bounds the wait (180 s).
// One press only: a redraw that replaces the held message during the press is returned as a failure
// message (the caller decides how to report it), never retried. Covered and off-screen are thrown.
// during(), when given, runs while the finger is still down after 300 ms.

// trackPushes: the pushed changes (EventSource messages) the page receives, with their arrival time.
async function trackPushes(page){
 const pushes=[],net=await page.context().newCDPSession(page);await net.send('Network.enable');
 net.on('Network.eventSourceMessageReceived',e=>pushes.push({at:Date.now(),event:e.eventName,data:String(e.data).slice(0,80)}));
 return pushes;}
async function steady(page,pushes,loc,label){
 const end=Date.now()+180000;
 while(Date.now()<end){
  const since=Date.now()-(pushes.at(-1)?.at||0);if(since<6000){await page.waitForTimeout(Math.min(6000-since,end-Date.now()));continue;}
  const start=Date.now(),kept=await loc.evaluate(n=>new Promise(resolve=>{const scope=n.getRootNode();let done=false;const end=v=>{if(done)return;done=true;observer.disconnect();clearTimeout(timer);resolve(v);};
   const observer=new MutationObserver(()=>{if(!n.isConnected)end(false);});observer.observe(scope,{childList:true,subtree:true});const timer=setTimeout(()=>end(n.isConnected),1000);}));
  if(kept&&!pushes.some(p=>p.at>=start))return;
 }
 const t=Date.now();throw Error(label+': the chat kept being redrawn or pushed changes kept arriving; last pushes (ms ago): '+JSON.stringify(pushes.slice(-12).map(p=>(t-p.at)+' '+p.event+' '+p.data)));}
async function hold(page,pushes,loc,label,during){let at,held;
 const cdp=await page.context().newCDPSession(page); // set up before the hit test: nothing awaits between it and the press
 try{
 for(let attempt=1;;attempt++){try{await steady(page,pushes,loc,label);
  held=await loc.elementHandle(); // scroll, measure and press this exact node; a redraw meanwhile is detected
  await held.scrollIntoViewIfNeeded(); // a finger touches what is on screen, as a tap scrolls first
  at=await held.evaluate(n=>{const root=n.getRootNode();if(!n.isConnected||!root.elementFromPoint)throw Error('detached by a redraw');
   const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+Math.min(r.height/2,20),top=root.elementFromPoint(x,y);
   return {x,y,rect:{left:Math.round(r.left),top:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)},view:{width:innerWidth,height:innerHeight},
    onScreen:x>=0&&y>=0&&x<innerWidth&&y<innerHeight,hit:!!top&&(top===n||n.contains(top)),top:top?top.outerHTML.slice(0,300):null};});break;}
  catch(e){await held?.dispose();held=undefined;if(attempt<3&&/not attached|detached/i.test(e.message)){await page.waitForTimeout(300);continue;}throw e;}} // a redraw before the press: the same message, found again by its id
 const where=' at x='+Math.round(at.x)+', y='+Math.round(at.y)+' (element rect '+JSON.stringify(at.rect)+', window '+at.view.width+'x'+at.view.height+')';
 try{
  if(!at.onScreen)throw Error(label+' is off-screen where it is held'+where);
  if(!at.hit)throw Error(label+' is covered where it is held'+where+': '+at.top);
  const pressed=Date.now();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:at.x,y:at.y}]});if(during){await page.waitForTimeout(300);await during();}else await page.waitForTimeout(400);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  if(await held.evaluate(n=>n.isConnected))return null;
  return label+': a redraw replaced the held message during the press'+where+' (pushed changes meanwhile: '+JSON.stringify(pushes.filter(p=>p.at>=pressed).map(p=>p.event+' '+p.data))+')';
 }finally{await held.dispose();}
 }finally{await cdp.detach();}}
module.exports={trackPushes,steady,hold};
