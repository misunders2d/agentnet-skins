import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const collection = process.env.AGENTNET_COLLECTION_CANDIDATE || path.resolve(import.meta.dirname, '..');

test('MEL-930 topicNeedsYouItems returns exact locally actionable items with authorized resolve only', async () => {
  for (const skin of ['classic', 'holonet', 'zoom']) {
    const mod = await import(path.join(collection, 'skins', skin, 'src', 'topics.mjs'));
    const conv = 'a'.repeat(64);
    const topicA = '1'.repeat(32);
    const topicB = '2'.repeat(32);
    const view = {
      id: conv,
      seq: 5,
      older: true,
      messages: [
        { id: 'm1', dir: 'in', kind: 'question', state: 'needs_human', topic: topicA, body: 'Needs human choice', actions: ['reply', 'resolve'], state_text: 'Needs you: missing account' },
        { id: 'm2', dir: 'in', kind: 'task', state: 'awaiting', topic: topicA, body: 'Task approval', actions: ['accept', 'decline'], state_text: 'Needs you: tasks run only if you accept them' },
        { id: 'm3', dir: 'out', kind: 'question', state: 'delivered', exec: { host: 'atlas/phone', state: 'needs_human' }, topic: topicA, body: 'Remote host item', actions: ['continue'], state_text: 'Needs you: remote' },
        { id: 'm4', dir: 'out', kind: 'question', state: 'delivered', exec: { host: 'atlas/desk', state: 'needs_human', stale: true }, topic: topicA, body: 'Stale item', actions: ['resolve'], state_text: 'Needs you: stale' },
        { id: 'm5', dir: 'out', kind: 'question', state: 'delivered', exec: { host: 'atlas/desk', state: 'running' }, topic: topicA, body: 'Running job', actions: ['cancel'], state_text: 'Working' },
        { id: 'm6', dir: 'in', kind: 'question', state: 'needs_human', topic: topicB, body: 'Sibling topic item', actions: ['resolve'], state_text: 'Needs you: sibling' },
        { id: 'm7', dir: 'in', kind: 'question', state: 'needs_human', topic: '', body: 'Main item', actions: ['resolve'], state_text: 'Needs you: main issue' },
        { id: 'm8', dir: 'in', kind: 'question', state: 'needs_human', topic: topicA, body: 'Continue only', actions: ['continue'], state_text: 'Needs you: continue only' },
        { id: 'm9', dir: 'in', kind: 'answer', state: 'stored', topic: topicA, body: 'Proposal confirm only', actions: ['do_it'], state_text: 'Proposal ready' },
        { id: 'm10', dir: 'in', kind: 'question', state: 'needs_human', topic: topicA, body: 'Live actions cleared', actions: [], state_text: 'Needs you: cleared live' },
        { id: 'm11', dir: 'in', kind: 'message', state: 'answered', topic: topicA, body: 'Non-decision answered', actions: ['reply'], state_text: 'Answered' },
        { id: 'm12', dir: 'out', kind: 'question', state: 'delivered', exec: { host: 'atlas/phone', state: 'needs_human' }, topic: topicA, body: 'Remote with stale resolve', actions: ['resolve'], state_text: 'Needs you: remote phone' },
      ],
    };
    const overview = {
      seq: 5,
      me: { address: 'atlas/desk' },
      needs_you: [
        { conv, id: 'm1', reason: 'agent_needs_human', why: 'Missing region choice', actions: ['reply', 'resolve'] },
        { conv, id: 'm2', reason: 'agent_awaiting', why: 'Confirm task run', actions: ['accept', 'decline'] },
        { conv, id: 'm3', reason: 'agent_needs_human', why: 'On phone', decide_on: 'atlas/phone', actions: ['continue'] },
        { conv, id: 'm4', reason: 'agent_needs_human', why: 'Old run', stale: true, actions: ['resolve'] },
        { conv, id: 'm5', reason: 'agent_running', why: 'Still working', actions: ['cancel'] },
        { conv, id: 'm6', reason: 'agent_needs_human', why: 'In topic B', actions: ['resolve'] },
        { conv, id: 'm7', reason: 'agent_needs_human', why: 'In main', actions: ['resolve'] },
        { conv, id: 'm8', reason: 'agent_needs_human', why: 'Continue only', actions: ['continue'] },
        { conv, id: 'm9', reason: 'agent_needs_human', why: 'Proposal only', actions: ['do_it'] },
        { conv, id: 'm10', reason: 'agent_needs_human', why: 'Stale overview while live actions []', actions: ['resolve'] },
        { conv, id: 'm12', reason: 'agent_needs_human', why: 'Remote host', decide_on: 'atlas/phone', actions: ['resolve'] },
        { conv, id: 'm_off', reason: 'agent_needs_human', why: 'Offscreen local decision', actions: ['resolve'] },
        { conv, id: 'm_off_cont', reason: 'agent_needs_human', why: 'Offscreen continue only', actions: ['continue'] },
      ],
      review: [
        { id: 'd1', peer: 'briar/desk', kind: 'question', why: 'Approve question', excerpt: 'Direct Q', notice: false },
        { id: 'd2', peer: 'briar/desk', kind: 'message', why: 'Report notice', excerpt: 'Notice', notice: true },
        { id: 'd3', peer: 'briar/desk', kind: 'task', why: 'Running task', excerpt: 'Run', reason: 'agent_running' },
      ],
    };

    const inA = mod.topicNeedsYouItems({ conv, topic: topicA, pendingIDs: ['m1', 'm2', 'm10', 'm_off', 'm_off_cont'], view, overview });
    assert.deepEqual(inA.map(x => [x.id, x.reason, x.canResolve]), [
      ['m1', 'Missing region choice', true],
      ['m2', 'Confirm task run', false],
      ['m_off', 'Offscreen local decision', true],
    ], skin + ' topic A exact local actionable items (excludes continue, do_it, live [], remote, stale, running, non-decision)');

    // Frozen DM never lists locally actionable items.
    const frozenInA = mod.topicNeedsYouItems({ conv, topic: topicA, pendingIDs: ['m1', 'm_off'], view: { ...view, frozen: 'Paused' }, overview });
    assert.deepEqual(frozenInA, [], skin + ' frozen DM returns no actionable items');

    const inMain = mod.topicNeedsYouItems({ conv, topic: '', view, overview });
    assert.deepEqual(inMain.map(x => [x.id, x.reason, x.canResolve]), [
      ['m7', 'In main', true],
    ], skin + ' Main exact local actionable items');

    // Direct unopened topic: overview.review has no actions array -> canResolve MUST stay false.
    const directUnopened = mod.topicNeedsYouItems({ peer: 'briar/desk', topic: 'd1', pendingIDs: ['d1'], view: null, overview });
    assert.deepEqual(directUnopened.map(x => [x.id, x.reason, x.canResolve]), [
      ['d1', 'Approve question', false],
    ], skin + ' unopened direct topic never invents resolve');

    // Direct loaded topic with live actions [] never falls back to stale overview.review.
    const directCleared = mod.topicNeedsYouItems({
      peer: 'briar/desk', topic: 'd1', pendingIDs: ['d1'],
      view: { id: 'd1', seq: 5, messages: [{ id: 'd1', dir: 'in', kind: 'question', state: 'needs_human', actions: [] }] },
      overview,
    });
    assert.deepEqual(directCleared, [], skin + ' loaded direct topic with actions [] ignores stale overview.review');
  }
});

test('MEL-930 & MEL-938 standalone rendered invite scope, deferred file warning and per-topic Needs you', { skip: !process.env.AGENTNET_CHROMIUM }, async t => {
  const { chromium } = require(process.env.AGENTNET_PLAYWRIGHT || path.join(collection, 'node_modules/playwright'));
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://fixture').pathname;
    if (p === '/') {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>MEL-930/938 fixture</title><link rel="icon" href="data:,"><style>body{margin:0}#skin{height:100vh}</style><div id="skin"></div>');
      return;
    }
    const m = /^\/(classic|holonet|zoom)\/([^/]+)$/.exec(p);
    if (!m) { res.writeHead(404).end(); return; }
    try {
      const [, skin, file] = m;
      let data = file === 'manifest.mjs'
        ? 'export default ' + fs.readFileSync(path.join(collection, 'skins', skin, 'skin.json'), 'utf8')
        : fs.readFileSync(path.join(collection, 'skins', skin, 'src', file));
      if (file === 'entry.mjs') {
        const needle = skin === 'zoom' ? '\nstart();' : 'const ready = start();';
        assert(data.toString().includes(needle));
        const expose = 'globalThis.fixture={state,topicSelections,topicUI,topicMetadata,inviteDialog,inviteHumanDialog,openTopicNeedsItem,resolveTopicNeedsItem,flatTopicScope:typeof flatTopicScope==="function"?flatTopicScope:null};' + (skin === 'zoom' ? '' : 'const ready=Promise.resolve();');
        data = data.toString().replace(needle, expose);
      }
      res.setHeader('Content-Type', file.endsWith('.css') ? 'text/css' : 'text/javascript');
      res.end(data);
    } catch (e) { res.writeHead(404).end(String(e)); }
  });

  let browser;
  try {
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ headless: true, executablePath: process.env.AGENTNET_CHROMIUM });
    const skins = (process.env.AGENTNET_TEST_SKINS || 'classic,holonet,zoom').split(',');
    const widths = (process.env.AGENTNET_TEST_WIDTHS || '1280,390').split(',').map(Number);

    for (const skin of skins) {
      for (const width of widths) {
        await t.test(`${skin} ${width}`, async () => {
          const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
          const page = await context.newPage();
          const errors = [];
          page.setDefaultTimeout(5000);
          page.on('pageerror', e => errors.push(e.message));
          await context.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
          try {
            await page.goto(origin);
            const result = await page.evaluate(async skin => {
              const shadow = document.querySelector('#skin').attachShadow({ mode: 'open' });
              const sheet = new CSSStyleSheet();
              sheet.replaceSync(await (await fetch('/' + skin + '/style.css')).text());
              shadow.adoptedStyleSheets = [sheet];
              const app = document.createElement('div');
              app.className = 'skin-root';
              app.style.cssText = 'display:block;height:100%;overflow:auto;visibility:visible';
              shadow.append(app);

              const me = { person: '1'.repeat(32), label: 'Atlas', state: 'self', address: 'atlas/desk', fingerprint: 'a'.repeat(64), devices: [] };
              const casey = { person: '2'.repeat(32), label: 'Casey', state: 'pinned', address: 'casey/desk', fingerprint: 'b'.repeat(64), devices: [] };
              const guest = { address: 'morgan/desk', label: 'Morgan', presence: 'connected' };
              const mainID = 'a'.repeat(64), secID = 'b'.repeat(64), topicID = '4'.repeat(32);
              const agentID = '9'.repeat(32);

              const mainDM = {
                id: mainID, kind: 'dm', role: 'member', peer: casey, members: [me, casey], agents: [], guests: [],
                main_topic: { id: '', conv: mainID, title: 'Daily ops', auto_title: 'Main kickoff', renamed: true, count: 1, state: 'active' },
                topics: [],
                messages: [{ id: '1'.repeat(32), lid: '1'.repeat(32), dir: 'out', from: me.address, kind: 'message', body: 'Main note', at: '2026-10-06T12:00:00Z', attachments: [{ name: 'plan.pdf', size: 100 }] }],
              };
              const secDM = {
                id: secID, seq: 1, kind: 'dm', role: 'member', peer: casey, members: [me, casey], agents: [], guests: [],
                main_topic: { id: '', conv: secID, title: 'Sprint review', auto_title: 'Sprint review', renamed: false, count: 2, state: 'active' },
                topics: [{ id: topicID, conv: secID, title: 'API spec', state: 'active', count: 6, last: 'Need schema sign-off', last_at: '2026-10-06T12:10:00Z', unread: 0, pending_ids: ['3'.repeat(32), '5'.repeat(32), '6'.repeat(32), '7'.repeat(32), '8'.repeat(32)] }],
                messages: [
                  { id: '2'.repeat(32), lid: '2'.repeat(32), dir: 'out', from: me.address, kind: 'message', body: 'Sprint file', at: '2026-10-06T12:01:00Z', attachments: [{ name: 'sprint.png', size: 200 }] },
                  { id: '3'.repeat(32), lid: '3'.repeat(32), dir: 'in', from: casey.address, topic: topicID, kind: 'question', state: 'needs_human', body: 'Approve schema?', at: '2026-10-06T12:05:00Z', actions: ['reply', 'resolve'], job_detail: 'Need schema sign-off', state_text: 'Needs you: missing schema sign-off' },
                  { id: '5'.repeat(32), lid: '5'.repeat(32), dir: 'in', from: casey.address, topic: topicID, kind: 'task', state: 'awaiting', body: 'Deploy task', at: '2026-10-06T12:06:00Z', actions: ['accept', 'decline'], job_detail: 'Accept task on this computer', state_text: 'Needs you: accept before running' },
                  { id: '6'.repeat(32), lid: '6'.repeat(32), dir: 'out', from: me.address, topic: topicID, kind: 'question', state: 'delivered', exec: { host: 'atlas/phone', state: 'needs_human' }, body: 'Remote only', at: '2026-10-06T12:07:00Z', actions: ['continue'], state_text: 'Needs you: remote' },
                  { id: '7'.repeat(32), lid: '7'.repeat(32), dir: 'in', from: casey.address, topic: topicID, kind: 'answer', state: 'stored', body: 'Proposal only', at: '2026-10-06T12:08:00Z', actions: ['do_it'], state_text: 'Proposal' },
                  { id: '8'.repeat(32), lid: '8'.repeat(32), dir: 'out', from: me.address, topic: topicID, kind: 'question', state: 'delivered', exec: { host: me.address, state: 'needs_human', stale: true }, body: 'Stale local', at: '2026-10-06T12:09:00Z', actions: ['resolve'], state_text: 'Needs you: stale' },
                  { id: 'e'.repeat(32), lid: 'e'.repeat(32), dir: 'in', from: casey.address, topic: topicID, kind: 'question', state: 'needs_human', body: 'Live actions empty', at: '2026-10-06T12:09:30Z', actions: [], state_text: 'Needs you: cleared' },
                ],
              };
              const overview = {
                version: 'fixture', seq: 1, topic_list: true, agents: true,
                me: { address: me.address, fingerprint: me.fingerprint, agent: true },
                person: me, people: [casey], peers: [],
                dms: [
                  { id: mainID, kind: 'dm', role: 'member', peer: casey, created: '2026-01-01T00:00:00Z', count: 1, title: 'Daily ops', last_at: '2026-10-06T12:00:00Z', unread: 0 },
                  { id: secID, kind: 'dm', role: 'member', peer: casey, created: '2026-02-01T00:00:00Z', count: 7, title: 'Sprint review', last_at: '2026-10-06T12:10:00Z', unread: 0 },
                ],
                threads: [], review: [], held: [], quarantine: [], links: [], reminders: [],
                agent_devices: [me.address], directory: { current: true, members: [guest] },
                needs_you: [
                  { conv: secID, id: '3'.repeat(32), reason: 'agent_needs_human', why: 'Need schema sign-off', actions: ['reply', 'resolve'] },
                  { conv: secID, id: '5'.repeat(32), reason: 'agent_awaiting', why: 'Accept task on this computer', actions: ['accept', 'decline'] },
                  { conv: secID, id: '6'.repeat(32), reason: 'agent_needs_human', why: 'Decide on phone', decide_on: 'atlas/phone', actions: ['continue'] },
                  { conv: secID, id: '8'.repeat(32), reason: 'agent_needs_human', why: 'Stale item', stale: true, actions: ['resolve'] },
                  { conv: secID, id: 'e'.repeat(32), reason: 'agent_needs_human', why: 'Old overview row', actions: ['resolve'] },
                ],
              };
              const posts = [];
              let holdAct = false, failNextAct = false, releaseAct = null;
              const host = {
                version: 1, platform: 'daemon', workspace: { id: 'mel930-938' },
                listen: () => () => {}, onOpen() {},
                api: async (route, body) => {
                  if (body !== undefined) {
                    posts.push({ route, body });
                    if (route === '/api/dm/guest/check') return { ready: true, text: 'App compatible.' };
                    if (route === '/api/act') {
                      if (holdAct) await new Promise(r => { releaseAct = r; });
                      if (failNextAct) { failNextAct = false; throw new Error('503 temporary resolve failure'); }
                      const target = secDM.messages.find(m => m.id === body.id);
                      if (target) { target.state = 'resolved'; target.actions = []; }
                      overview.needs_you = overview.needs_you.filter(n => n.id !== body.id);
                      overview.seq += 1;
                      secDM.seq = overview.seq;
                      return { note: 'Marked as handled. No reply was sent.' };
                    }
                    return { note: 'Done.' };
                  }
                  if (route === '/api/overview') return structuredClone(overview);
                  if (route === '/api/dm?id=' + mainID) return structuredClone(mainDM);
                  if (route === '/api/dm?id=' + secID) return structuredClone(secDM);
                  if (route.startsWith('/api/topics?')) return { topics: structuredClone(secDM.topics), matched: 1, next: '' };
                  if (route.startsWith('/api/agents')) return { host: me.address, agents: [{ record: { v: 1, id: agentID, host: me.address, host_key: me.fingerprint, label: 'Ledger', harness: 'pi' }, enabled: true }], sessions: [] };
                  if (route.startsWith('/api/typing')) return { current: false, supported: false, send: false, scopes: [] };
                  return {};
                },
              };

              const mod = await import('/' + skin + '/entry.mjs');
              await mod.mount(app, host);
              fixture.state.overview = overview;

              // --- MEL-938: renamed Main DM scope & deferred file warning in inviteDialog ---
              fixture.state.dm = mainID;
              fixture.state.dmData = mainDM;
              fixture.topicSelections[mainID] = '';
              fixture.topicUI.update({ conv: mainID }, mainDM.topics, '', fixture.flatTopicScope ? fixture.flatTopicScope(mainDM) : null, fixture.topicMetadata(mainDM));
              const mainBarText = app.querySelector('.topics-bar').textContent;

              fixture.inviteDialog(mainDM);
              const dlg = app.querySelector('#dialog');
              const mainScopeText = dlg.querySelector('[data-invite-scope]').textContent;
              // Select message with file BEFORE picking a host/agent: warning & consent MUST stay hidden.
              const shareCb = dlg.querySelector('input[name="agent-share"]');
              shareCb.checked = true; shareCb.dispatchEvent(new Event('change'));
              const prematureAgentFileWarning = {
                consentHidden: dlg.querySelector('input[name="agent-file-consent"]').closest('label').hidden,
                warningHidden: dlg.querySelector('[data-invite-file-warning]').hidden,
              };
              // Now pick host & agent -> warning & consent appear!
              const hostRadio = dlg.querySelector('input[name="agent-host"][value="atlas/desk"]');
              hostRadio.checked = true; hostRadio.dispatchEvent(new Event('change'));
              await new Promise(r => setTimeout(r, 20));
              const agentSelect = dlg.querySelector('#invite-agent');
              agentSelect.value = agentID; agentSelect.dispatchEvent(new Event('change'));
              const afterRouteAgentFileWarning = {
                consentHidden: dlg.querySelector('input[name="agent-file-consent"]').closest('label').hidden,
                warningHidden: dlg.querySelector('[data-invite-file-warning]').hidden,
                warningText: dlg.querySelector('[data-invite-file-warning]').textContent,
              };
              dlg.close();

              // --- MEL-938: secondary DM root scope & exact bound conv ID in inviteHumanDialog ---
              fixture.state.dm = secID;
              fixture.state.dmData = secDM;
              fixture.topicSelections[secID] = '';
              fixture.inviteHumanDialog(secDM);
              const secScopeText = dlg.querySelector('[data-invite-scope]').textContent;
              const guestShare = dlg.querySelector('input[name="guest-share"]');
              guestShare.checked = true; guestShare.dispatchEvent(new Event('change'));
              const prematureHumanWarning = {
                consentHidden: dlg.querySelector('input[name="guest-file-consent"]').closest('label').hidden,
                warningHidden: dlg.querySelector('[data-invite-file-warning]').hidden,
              };
              const guestInput = dlg.querySelector('#guest-host');
              guestInput.value = 'morgan/desk'; guestInput.dispatchEvent(new Event('input'));
              const afterRouteHumanWarning = {
                consentHidden: dlg.querySelector('input[name="guest-file-consent"]').closest('label').hidden,
                warningHidden: dlg.querySelector('[data-invite-file-warning]').hidden,
              };
              dlg.querySelector('input[name="guest-file-consent"]').click();
              const warningClearedAfterConsent = dlg.querySelector('[data-invite-file-warning]').hidden;
              dlg.querySelector('#dialog-ok').click();
              await new Promise(r => setTimeout(r, 30));
              const guestInvitePost = posts.find(p => p.route === '/api/dm/guest/invite');
              if (dlg.open) dlg.close();

              // --- MEL-930: per-topic Needs you with open / reason / authorized resolve only ---
              fixture.topicSelections[secID] = topicID;
              fixture.topicUI.update({ conv: secID }, secDM.topics, topicID, fixture.flatTopicScope ? fixture.flatTopicScope(secDM) : null, fixture.topicMetadata(secDM));
              const needsBarBtn = app.querySelector('[data-topic-needs-btn]');
              const barHasNeedsBtn = !!needsBarBtn && /Needs you \(2\)/.test(needsBarBtn.textContent);
              // Open All topics dialog and verify exact items in API spec topic.
              const allBtn = [...app.querySelectorAll('.topics-bar button')].find(b => /^All(?: topics)?/.test(b.textContent));
              allBtn.click();
              await new Promise(r => setTimeout(r, 30));
              const topicsDlg = app.querySelector('.topics-list');
              const needsItems = [...topicsDlg.querySelectorAll('[data-topic-needs-item]')].map(el => ({
                id: el.getAttribute('data-topic-needs-item'),
                reason: el.querySelector('.topic-needs-reason')?.textContent,
                hasOpen: !!el.querySelector('[data-topic-needs-open]'),
                hasResolve: !!el.querySelector('[data-topic-needs-resolve]'),
              }));
              // Click Mark as handled on authorized item -> All topics closes, #dialog opens and is NOT inert!
              topicsDlg.querySelector('[data-topic-needs-resolve="' + '3'.repeat(32) + '"]').click();
              const resolveDialogOpen = dlg.open && !dlg.inert;
              const resolveDialogBody = dlg.querySelector('#dialog-body').textContent;

              // --- MEL-930 stale/permission-change guard before submit ---
              const liveTarget = () => fixture.state.dmData.messages.find(m => m.id === '3'.repeat(32));
              const serverTarget = () => secDM.messages.find(m => m.id === '3'.repeat(32));
              const savedActions = [...liveTarget().actions];
              liveTarget().actions = ['reply']; // resolve permission removed live before submit
              serverTarget().actions = ['reply'];
              const actCountBeforeStale = posts.filter(p => p.route === '/api/act').length;
              dlg.querySelector('#dialog-ok').click();
              await new Promise(r => setTimeout(r, 15));
              const staleGuard = {
                dialogStillOpen: dlg.open,
                errorText: dlg.querySelector('#dialog-error').textContent,
                noActSent: posts.filter(p => p.route === '/api/act').length === actCountBeforeStale,
              };
              dlg.close();
              liveTarget().actions = [...savedActions];
              serverTarget().actions = [...savedActions];
              fixture.topicUI.repaint();

              // --- MEL-930 delayed + failed resolve: immediate local clear, then failure recovery preserving item 5 ---
              allBtn.click();
              await new Promise(r => setTimeout(r, 30));
              app.querySelector('.topics-list [data-topic-needs-resolve="' + '3'.repeat(32) + '"]').click();
              holdAct = true; failNextAct = true;
              dlg.querySelector('#dialog-ok').click();
              const barSyncImmediate = app.querySelector('[data-topic-needs-btn]')?.textContent || '';
              await Promise.resolve();
              const immediateWhileDelayed = {
                dialogClosed: !dlg.open,
                barText: barSyncImmediate,
              };
              await new Promise(r => setTimeout(r, 20));
              holdAct = false; releaseAct?.(); releaseAct = null;
              await new Promise(r => setTimeout(r, 30));
              const afterFailRecovery = {
                barText: app.querySelector('[data-topic-needs-btn]')?.textContent || '',
              };

              // --- MEL-930 delayed + newer synced state wins while in-flight, then successful resolve ---
              allBtn.click();
              await new Promise(r => setTimeout(r, 30));
              app.querySelector('.topics-list [data-topic-needs-resolve="' + '3'.repeat(32) + '"]').click();
              holdAct = true; failNextAct = false;
              dlg.querySelector('#dialog-ok').click();
              const clearedBeforeNewerSync = app.querySelector('[data-topic-needs-btn]')?.textContent || '';
              // Newer synced state arrives with higher seq + updated detail while resolve is still in-flight!
              secDM.seq = 2; overview.seq = 2;
              fixture.state.dmData.seq = 2;
              fixture.state.overview.seq = 2;
              liveTarget().job_detail = 'Updated human choice needed';
              serverTarget().job_detail = 'Updated human choice needed';
              fixture.topicUI.update({ conv: secID }, fixture.state.dmData.topics, topicID, fixture.flatTopicScope ? fixture.flatTopicScope(fixture.state.dmData) : null, fixture.topicMetadata(fixture.state.dmData));
              const afterNewerSyncInFlight = app.querySelector('[data-topic-needs-btn]')?.textContent || '';
              // Release the in-flight resolve -> server marks it resolved and refreshes to seq 3 -> count drops to 1 (item 5 preserved).
              holdAct = false; releaseAct?.(); releaseAct = null;
              await new Promise(r => setTimeout(r, 40));
              const afterConfirmedResolve = {
                barText: app.querySelector('[data-topic-needs-btn]')?.textContent || '',
              };
              const resolvePost = posts.filter(p => p.route === '/api/act').at(-1);

              await mod.unmount(app);
              return {
                mainBarText, mainScopeText, prematureAgentFileWarning, afterRouteAgentFileWarning,
                secScopeText, prematureHumanWarning, afterRouteHumanWarning, warningClearedAfterConsent,
                guestInvitePost, barHasNeedsBtn, needsItems, resolveDialogOpen, resolveDialogBody,
                staleGuard, immediateWhileDelayed, afterFailRecovery, clearedBeforeNewerSync,
                afterNewerSyncInFlight, afterConfirmedResolve, resolvePost,
              };
            }, skin);

            // MEL-938 assertions
            assert.match(result.mainBarText, /Daily ops/, 'topic bar shows renamed Main title');
            assert.match(result.mainScopeText, /Only this topic: Daily ops/);
            assert.match(result.mainScopeText, /Whole conversation/);
            assert.deepEqual(result.prematureAgentFileWarning, { consentHidden: true, warningHidden: true });
            assert.equal(result.afterRouteAgentFileWarning.consentHidden, false);
            assert.equal(result.afterRouteAgentFileWarning.warningHidden, false);
            assert.match(result.afterRouteAgentFileWarning.warningText, /1 file/);

            assert.match(result.secScopeText, /Only this topic: Sprint review/);
            assert.match(result.secScopeText, /Whole conversation.*Sprint review.*not other conversations with Casey/);
            assert.deepEqual(result.prematureHumanWarning, { consentHidden: true, warningHidden: true });
            assert.deepEqual(result.afterRouteHumanWarning, { consentHidden: false, warningHidden: false });
            assert.equal(result.warningClearedAfterConsent, true);
            assert.equal(result.guestInvitePost.body.conv, 'b'.repeat(64), 'invite binds exact secondary conversation ID');

            // MEL-930 assertions
            assert.equal(result.barHasNeedsBtn, true, 'topic bar exposes open topic Needs you count');
            assert.deepEqual(result.needsItems, [
              { id: '3'.repeat(32), reason: 'Need schema sign-off', hasOpen: true, hasResolve: true },
              { id: '5'.repeat(32), reason: 'Accept task on this computer', hasOpen: true, hasResolve: false },
            ], 'only exact locally actionable items shown; resolve only when authorized');
            assert.equal(result.resolveDialogOpen, true, 'resolve confirmation dialog opens un-inert');
            assert.match(result.resolveDialogBody, /No reply is sent and the request is not run again/);
            assert.match(result.resolveDialogBody, /sync to participants and your other devices/);
            assert.doesNotMatch(result.resolveDialogBody, /on this device/i);
            assert.equal(result.staleGuard.dialogStillOpen, true, 'stale confirmation stays open with error');
            assert.match(result.staleGuard.errorText, /changed/i);
            assert.equal(result.staleGuard.noActSent, true, 'stale confirmation never sends /api/act');
            assert.equal(result.immediateWhileDelayed.dialogClosed, true, 'resolve closes dialog immediately before response');
            assert.match(result.immediateWhileDelayed.barText, /Needs you \(1\)/, 'resolve immediately clears one warning while preserving item 5');
            assert.match(result.afterFailRecovery.barText, /Needs you \(2\)/, 'failed resolve recovers cleared warning');
            assert.match(result.clearedBeforeNewerSync, /Needs you \(1\)/, 'immediate clear before newer sync');
            assert.match(result.afterNewerSyncInFlight, /Needs you \(2\)/, 'newer synced state supersedes in-flight local dismissal');
            assert.match(result.afterConfirmedResolve.barText, /Needs you \(1\)/, 'confirmed resolve keeps unrelated pending item 5');
            assert.deepEqual(result.resolvePost, { route: '/api/act', body: { do: 'resolve', id: '3'.repeat(32) } });

            assert.deepEqual(errors, []);
          } finally {
            await context.close();
          }
        });
      }
    }
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(r => server.close(r));
  }
});
