import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const collection = process.env.AGENTNET_COLLECTION_CANDIDATE || path.resolve(import.meta.dirname, '..');

test('MEL-913 standalone skins edit message attachments with base_rev, pending, cancel, failure/retry and safeguards', { skip: !process.env.AGENTNET_CHROMIUM }, async t => {
  const { chromium } = require(process.env.AGENTNET_PLAYWRIGHT || path.join(collection, 'node_modules/playwright'));
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://fixture').pathname;
    if (p === '/') {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>MEL-913 fixture</title><link rel="icon" href="data:,"><style>body{margin:0}#skin{height:100vh}</style><div id="skin"></div>');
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
        const expose = skin === 'zoom'
          ? 'globalThis.fixture={state,editInPlace,shownText,bodyOf,fileChips,restoreTimelineEdits,Zoom};'
          : 'globalThis.fixture={state,editInPlace,shownText,bodyOf,fileChips,dmMsg,renderMsg,fillTimeline,restoreTimelineEdits};const ready=Promise.resolve();';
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

              const createdURLs = [], revokedURLs = [];
              const origCreate = URL.createObjectURL.bind(URL), origRevoke = URL.revokeObjectURL.bind(URL);
              URL.createObjectURL = b => { const u = origCreate(b); createdURLs.push(u); return u; };
              URL.revokeObjectURL = u => { revokedURLs.push(u); origRevoke(u); };

              const me = { person: '1'.repeat(32), label: 'Atlas', state: 'self', address: 'atlas/desk', fingerprint: 'a'.repeat(64), devices: [] };
              const peer = { person: '2'.repeat(32), label: 'Briar', state: 'pinned', address: 'briar/desk', fingerprint: 'b'.repeat(64), devices: [] };
              const conv = 'c'.repeat(64);
              const overview = {
                version: 'fixture', seq: 1, me: { address: me.address, fingerprint: me.fingerprint, agent: false },
                person: me, people: [peer], peers: [], dms: [{ id: conv, kind: 'dm', peer, title: 'Briar', count: 3 }],
                threads: [], review: [], needs_you: [], held: [], quarantine: [], links: [], reminders: [],
                agent_devices: [], files: { max_count: 8, max_file: 1024 * 1024, max_message: 4 * 1024 * 1024 },
              };
              const posts = [], staged = [], discards = [], fileReads = [];
              const makePNG = async color => {
                const c = document.createElement('canvas'); c.width = 4; c.height = 4;
                const ctx = c.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, 4, 4);
                return new Uint8Array(await (await fetch(c.toDataURL('image/png'))).arrayBuffer());
              };
              const pngRev1 = await makePNG('#ff0000');
              const pngRev2 = await makePNG('#0000ff');
              // Ensure exact same byte length for same-name/same-size replacement check.
              const pngLen = Math.max(pngRev1.length, pngRev2.length);
              const padPNG = b => { const out = new Uint8Array(pngLen); out.set(b); return out; };
              const imgBytesByRev = { 1: padPNG(pngRev1), 2: padPNG(pngRev2) };
              const txtBytesByRev = { 1: new TextEncoder().encode('REV-ONE!'), 2: new TextEncoder().encode('REV-TWO!') };
              let previewMsgRev = 1;
              let platform = 'daemon', stageSeq = 0, failNextEdit = false, holdEdit = null, releaseEdit = null, holdStage = false, releaseStage = null;
              let currentDM = {
                id: conv, kind: 'dm', role: 'member', peer, members: [me, peer], agents: [], guests: [], topics: [],
                messages: [
                  {
                    id: '1'.repeat(32), lid: '1'.repeat(32), dir: 'out', from: me.address, kind: 'question',
                    body: 'Check [@Briar](agentnet:person/' + peer.person + ') draft', at: '2026-10-10T10:00:00Z',
                    revision: 2, edited: true, text: 'Check [@Briar](agentnet:person/' + peer.person + ') draft',
                    attachments: [{ index: 0, name: 'spec.pdf', size: 120, openable: true }, { index: 1, name: 'old.png', size: 240, openable: true }],
                    can: ['react', 'edit', 'delete'],
                  },
                  {
                    id: '2'.repeat(32), lid: '2'.repeat(32), dir: 'out', from: me.address, kind: 'message',
                    body: '', at: '2026-10-10T10:05:00Z', revision: 0,
                    attachments: [{ index: 0, name: 'only.png', size: 180, openable: true }],
                    can: ['react', 'edit', 'delete'],
                  },
                  {
                    id: '3'.repeat(32), lid: '3'.repeat(32), dir: 'in', from: peer.address, kind: 'message',
                    body: 'Not yours', at: '2026-10-10T10:06:00Z', can: ['react'],
                  },
                ],
              };
              const host = {
                version: 1, get platform() { return platform; }, workspace: { id: 'mel913' },
                listen: () => () => {}, onOpen() {},
                file: async (id, index, dir) => {
                  fileReads.push({ id, index, dir, rev: previewMsgRev });
                  if (index === 0) return { bytes: imgBytesByRev[previewMsgRev], image: 'image/png' };
                  return { bytes: txtBytesByRev[previewMsgRev] };
                },
                stage: async file => {
                  staged.push({ name: file.name, size: file.size, platform });
                  if (holdStage) {
                    holdStage = false;
                    await new Promise(r => { releaseStage = r; });
                  }
                  if (platform === 'browser') return Object.freeze({ workspace: 'mel913', name: file.name, size: file.size, arrayBuffer: () => file.arrayBuffer() });
                  return 'staged-' + (++stageSeq);
                },
                api: async (route, body) => {
                  if (body === undefined) {
                    if (route.startsWith('/api/dm?')) return structuredClone(currentDM);
                    if (route.startsWith('/api/typing')) return { current: false, supported: false, send: false, scopes: [] };
                    return overview;
                  }
                  if (route === '/api/upload/discard') { discards.push(body); return { ok: true }; }
                  if (route === '/api/message/edit') {
                    posts.push(body);
                    if (holdEdit) await new Promise(r => { releaseEdit = r; });
                    if (failNextEdit) { failNextEdit = false; throw new Error('503 temporary edit failure'); }
                    const target = currentDM.messages.find(x => x.id === body.id);
                    if (target) {
                      target.edited = true;
                      target.revision = (target.revision || 0) + 1;
                      if (target.revision_key) target.revision_key = target.revision_key + '-next-' + target.revision;
                      if (body.text) target.text = body.text; else delete target.text; // simulate Go json:"text,omitempty"
                      if (Array.isArray(body.files)) {
                        const prev = target.attachments || [];
                        target.attachments = body.files.map((spec, idx) => ('keep' in spec)
                          ? { ...prev[spec.keep], index: idx }
                          : { index: idx, name: typeof spec.file === 'string' ? spec.file + '.bin' : spec.file.name, size: typeof spec.file === 'string' ? 50 : spec.file.size, openable: true });
                      }
                    }
                    return { note: 'Edited.' };
                  }
                  return {};
                },
              };

              const mod = await import('/' + skin + '/entry.mjs');
              await mod.mount(app, host);
              for (const child of app.children) child.hidden = true;
              const stageEl = document.createElement('section');
              stageEl.style.cssText = 'padding:12px;box-sizing:border-box;width:100%';
              app.append(stageEl);

              fixture.state.overview = overview;
              fixture.state.dm = conv;
              fixture.state.dmData = currentDM;

              const mountBubble = msg => {
                let row;
                if (skin === 'zoom') {
                  fixture.Zoom.msg = msg.id;
                  row = fixture.Zoom.dmMessage();
                } else {
                  row = fixture.dmMsg(msg, currentDM, null);
                }
                stageEl.replaceChildren(row);
                return skin === 'zoom' ? row : row.querySelector('.bubble');
              };

              const setFiles = (input, files) => {
                const dt = new DataTransfer();
                for (const f of files) dt.items.add(f);
                input.files = dt.files;
                input.dispatchEvent(new Event('change'));
              };

              // 1. Go omitempty empty-text edited message never resurrects old body.
              const emptyEdited = fixture.shownText({ body: 'Old body', edited: true, revision: 1 });

              // 2. Non-editable message cannot open editor.
              const b3 = mountBubble(currentDM.messages[2]);
              fixture.editInPlace(currentDM.messages[2], conv, b3);
              const nonEditableBlocked = !b3.querySelector('.edit-box');

              // 3. Frozen DM cannot open editor.
              currentDM.frozen = 'Paused';
              const bFrozen = mountBubble(currentDM.messages[0]);
              fixture.editInPlace(currentDM.messages[0], conv, bFrozen);
              const frozenBlocked = !bFrozen.querySelector('.edit-box');
              delete currentDM.frozen;

              // 4. Open editable message with 2 existing attachments + agent safeguard hint + Cancel cleanup.
              const b1 = mountBubble(currentDM.messages[0]);
              fixture.editInPlace(currentDM.messages[0], conv, b1);
              const initialAttachments = [...b1.querySelectorAll('.edit-files .file-name')].map(n => n.textContent);
              const agentHint = b1.querySelector('.edit-box .hint')?.textContent || '';
              const addInput = b1.querySelectorAll('.edit-box input[type="file"]')[0];
              setFiles(addInput, [new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'preview.png', { type: 'image/png' })]);
              const urlsAfterAdd = createdURLs.length;
              [...b1.querySelectorAll('.edit-box button')].find(b => b.textContent === 'Cancel').click();
              const restoredAfterCancel = !!b1.querySelector('.body') && !b1.querySelector('.edit-box') && !b1.querySelector('.files, .zoom-files').hidden;
              const urlsRevokedOnCancel = revokedURLs.length === urlsAfterAdd;

              // 5. Text-only edit with untouched attachments omits `files`, preserves mention, sends base_rev.
              fixture.editInPlace(currentDM.messages[0], conv, b1);
              const ta1 = b1.querySelector('.edit-box textarea');
              ta1.value = 'Updated @Briar draft';
              ta1.dispatchEvent(new Event('input'));
              b1.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 20));
              const textOnlyPost = posts.at(-1);

              // 6. Add, remove, replace without changing text + immediate pending + failure keeps draft + retry re-stages.
              const b1b = mountBubble(currentDM.messages[0]);
              fixture.editInPlace(currentDM.messages[0], conv, b1b);
              // Remove first (spec.pdf), replace second (old.png) with photo.png, add doc.pdf
              b1b.querySelector('[aria-label="Remove spec.pdf"]').click();
              const replaceBtn = b1b.querySelector('[aria-label="Replace old.png"]');
              const [addIn2, repIn2] = b1b.querySelectorAll('.edit-box input[type="file"]');
              replaceBtn.click();
              setFiles(repIn2, [new File(['imgdata'], 'photo.png', { type: 'image/png' })]);
              setFiles(addIn2, [new File(['pdfdata'], 'doc.pdf', { type: 'application/pdf' })]);
              holdEdit = true; failNextEdit = true;
              const saveBtn = b1b.querySelector('.edit-box .btn.primary');
              const cancelBtn = [...b1b.querySelectorAll('.edit-box button')].find(b => b.textContent === 'Cancel');
              saveBtn.click();
              const immediatePending = {
                boxPending: b1b.querySelector('.edit-box').dataset.pending,
                saveDisabled: saveBtn.disabled,
                cancelDisabled: cancelBtn.disabled,
                statusText: b1b.querySelector('.edit-status').textContent,
              };
              await new Promise(r => setTimeout(r, 20));
              holdEdit = false; releaseEdit?.();
              await new Promise(r => setTimeout(r, 20));
              const afterFail = {
                alertText: b1b.querySelector('.edit-box [role="alert"]').textContent,
                stillOpen: !!b1b.querySelector('.edit-box'),
                keptNames: [...b1b.querySelectorAll('.edit-files .file-name')].map(n => n.textContent),
                saveEnabled: !saveBtn.disabled,
                stagedBeforeRetry: staged.length,
              };
              saveBtn.click();
              await new Promise(r => setTimeout(r, 30));
              const afterRetry = {
                stagedAfterRetry: staged.length,
                firstPost: posts.at(-2),
                retryPost: posts.at(-1),
              };

              // 7. Files-only message edit (no .body) + browser provider staged object + remove-all empty refusal.
              platform = 'browser';
              const b2 = mountBubble(currentDM.messages[1]);
              fixture.editInPlace(currentDM.messages[1], conv, b2);
              const filesOnlyOpened = !!b2.querySelector('.edit-box');
              b2.querySelector('[aria-label="Remove only.png"]').click();
              b2.querySelector('.edit-box .btn.primary').click();
              const emptyRefusal = b2.querySelector('.edit-box [role="alert"]').textContent;
              const postsBeforeEmptyRefusal = posts.length;
              const [addIn3] = b2.querySelectorAll('.edit-box input[type="file"]');
              setFiles(addIn3, [new File(['browser-bytes'], 'snap.png', { type: 'image/png' })]);
              b2.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const browserFilesOnlyPost = posts.at(-1);

              // 8. Clear text while keeping existing attachment: failure keeps cleared caption + retry succeeds with files: [{ keep: 0 }, ...].
              const b2keep = mountBubble(currentDM.messages[0]);
              fixture.editInPlace(currentDM.messages[0], conv, b2keep);
              const taClear = b2keep.querySelector('.edit-box textarea');
              taClear.value = '';
              taClear.dispatchEvent(new Event('input'));
              failNextEdit = true;
              b2keep.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 25));
              const clearCaptionAfterFail = {
                stillOpen: !!b2keep.querySelector('.edit-box'),
                textareaValue: b2keep.querySelector('.edit-box textarea')?.value,
                alertText: b2keep.querySelector('.edit-box [role="alert"]')?.textContent || '',
              };
              b2keep.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const clearTextKeepFilesPost = posts.at(-1);
              const clearedCaptionShown = fixture.shownText(currentDM.messages[0]);
              const b2keepReopen = mountBubble(currentDM.messages[0]);
              fixture.editInPlace(currentDM.messages[0], conv, b2keepReopen);
              const reopenedClearedTextarea = b2keepReopen.querySelector('.edit-box textarea')?.value;
              [...b2keepReopen.querySelectorAll('.edit-box button')].find(b => b.textContent === 'Cancel').click();

              // 9. Remove all attachments with non-empty text sends files: [].
              const b2b = mountBubble(currentDM.messages[1]);
              fixture.editInPlace(currentDM.messages[1], conv, b2b);
              const ta2 = b2b.querySelector('.edit-box textarea');
              ta2.value = 'Now text only';
              ta2.dispatchEvent(new Event('input'));
              b2b.querySelector('[aria-label="Remove snap.png"]').click();
              b2b.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const removeAllPost = posts.at(-1);

              // 10. Device thread message (conv === "", m.files) edits attachments and preserves dir/id without conv.
              platform = 'daemon';
              const devMsg = {
                id: '4'.repeat(32), dir: 'out', from: me.address, author: { label: 'You' }, kind: 'message',
                body: 'Device note', at: '2026-10-10T10:10:00Z', revision: 1,
                files: [{ index: 0, name: 'dev.txt', size: 42, openable: true }],
                can: ['edit', 'delete'],
              };
              const bDev = skin === 'zoom'
                ? (() => {
                    fixture.state.dm = null; fixture.state.dmData = null;
                    fixture.state.peer = peer.address;
                    fixture.state.data = { peer: { address: peer.address, label: peer.label }, messages: [devMsg] };
                    fixture.Zoom.msg = devMsg.id;
                    const r = fixture.Zoom.message();
                    stageEl.replaceChildren(r);
                    return r;
                  })()
                : (() => {
                    const r = fixture.renderMsg(devMsg, { messages: [devMsg] }, null);
                    stageEl.replaceChildren(r);
                    return r.querySelector('.bubble');
                  })();
              fixture.editInPlace(devMsg, '', bDev);
              const devInitialFiles = [...bDev.querySelectorAll('.edit-files .file-name')].map(n => n.textContent);
              const [devAddIn] = bDev.querySelectorAll('.edit-box input[type="file"]');
              setFiles(devAddIn, [new File(['extra'], 'dev2.txt', { type: 'text/plain' })]);
              bDev.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const devThreadPost = posts.at(-1);

              // 11. restoreMessageEdits keeps active edit box across same-revision refresh and cleans up on revision bump.
              const { captureMessageEdits, restoreMessageEdits } = await import('/' + skin + '/text-formatting.mjs');
              fixture.state.dm = conv; fixture.state.dmData = currentDM;
              const bLive = mountBubble(currentDM.messages[0]);
              fixture.editInPlace(currentDM.messages[0], conv, bLive);
              const [liveAdd] = bLive.querySelectorAll('.edit-box input[type="file"]');
              setFiles(liveAdd, [new File([new Uint8Array([137, 80, 78, 71])], 'live.png', { type: 'image/png' })]);
              const urlsBeforeLiveRefresh = createdURLs.length;
              const liveDraftBox = bLive.querySelector('.edit-box');
              const captured = captureMessageEdits(stageEl);
              const refreshedSame = mountBubble(currentDM.messages[0]);
              restoreMessageEdits(captured, stageEl);
              const preservedAcrossRefresh = refreshedSame.querySelector('.edit-box') === liveDraftBox && refreshedSame.querySelector('.files, .zoom-files').hidden === true;
              const capturedAgain = captureMessageEdits(stageEl);
              const bumpedMsg = { ...currentDM.messages[0], revision: (currentDM.messages[0].revision || 0) + 1 };
              currentDM.messages[0] = bumpedMsg;
              mountBubble(bumpedMsg);
              restoreMessageEdits(capturedAgain, stageEl);
              const cleanedOnRevisionBump = !stageEl.querySelector('.edit-box') && revokedURLs.length === urlsBeforeLiveRefresh;

              // 12. Same name/size replacement after revision never reuses stale image preview or stale download cache.
              const revMsg = {
                id: '5'.repeat(32), lid: '5'.repeat(32), dir: 'out', from: me.address, kind: 'message',
                body: '', at: '2026-10-10T10:12:00Z', revision: 1, edited: true,
                attachments: [
                  { index: 0, name: 'same.png', size: pngLen, openable: true },
                  { index: 1, name: 'same.txt', size: 8, openable: true },
                ],
                can: ['edit'],
              };
              previewMsgRev = 1;
              stageEl.replaceChildren(fixture.fileChips(revMsg, revMsg.attachments));
              stageEl.querySelector('[data-file-open="' + revMsg.id + ':0"]').click();
              await new Promise(r => setTimeout(r, 40));
              const viewer1 = app.querySelector('.file-viewer');
              const img1Src = viewer1?.querySelector('.file-preview')?.src || '';
              const img1Bytes = img1Src ? [...new Uint8Array(await (await fetch(img1Src)).arrayBuffer())] : [];
              viewer1?.close();
              stageEl.querySelector('[data-file-open="' + revMsg.id + ':1"]').click();
              await new Promise(r => setTimeout(r, 30));
              const dl1Href = stageEl.querySelector('.file-download')?.href || '';

              // Bump revision with exact same file names and byte sizes.
              previewMsgRev = 2;
              const revMsg2 = { ...revMsg, revision: 2 };
              stageEl.replaceChildren(fixture.fileChips(revMsg2, revMsg2.attachments));
              const txtOpenVisibleAtRev2 = !stageEl.querySelector('[data-file-open="' + revMsg.id + ':1"]').hidden;
              stageEl.querySelector('[data-file-open="' + revMsg.id + ':0"]').click();
              await new Promise(r => setTimeout(r, 40));
              const viewer2 = app.querySelector('.file-viewer');
              const img2Src = viewer2?.querySelector('.file-preview')?.src || '';
              const img2Bytes = img2Src ? [...new Uint8Array(await (await fetch(img2Src)).arrayBuffer())] : [];
              viewer2?.close();
              stageEl.querySelector('[data-file-open="' + revMsg.id + ':1"]').click();
              await new Promise(r => setTimeout(r, 30));
              const dl2Href = stageEl.querySelector('.file-download')?.href || '';
              const sameNameSizeReplacement = {
                imgFetchedFresh: fileReads.filter(r => r.index === 0).map(r => r.rev),
                imgChanged: img1Src !== img2Src && JSON.stringify(img1Bytes) !== JSON.stringify(img2Bytes),
                txtOpenVisibleAtRev2,
                dlChanged: !!dl1Href && !!dl2Href && dl1Href !== dl2Href,
              };

              // 13. Same numeric revision + same name/size + changed opaque revision_key invalidates preview, video & download caches.
              const tieMsg1 = {
                id: '6'.repeat(32), lid: '6'.repeat(32), dir: 'out', from: me.address, kind: 'message',
                body: 'Same text', text: 'Same text', at: '2026-10-10T10:15:00Z', revision: 1, revision_key: 'rk-tie-a', edited: true,
                attachments: [
                  { index: 0, name: 'same.png', size: pngLen, openable: true },
                  { index: 1, name: 'same.txt', size: 8, openable: true },
                  { index: 2, name: 'clip.mp4', size: 1024, openable: true },
                ],
                can: ['react', 'edit', 'delete'],
              };
              const mountSlots = rootEl => {
                for (const s of rootEl.querySelectorAll('[data-message-file-slot]')) s.mount();
              };
              const readsBeforeTie = fileReads.length;
              previewMsgRev = 1;
              stageEl.replaceChildren(fixture.fileChips(tieMsg1, tieMsg1.attachments));
              mountSlots(stageEl);
              const vidNode1 = stageEl.querySelector('.file-video, .inline-video');
              // Re-render with identical revision_key reuses cached video node.
              stageEl.replaceChildren(fixture.fileChips(tieMsg1, tieMsg1.attachments));
              mountSlots(stageEl);
              const vidNodeSameKey = stageEl.querySelector('.file-video, .inline-video');
              const tieImgBtn1RevKey = stageEl.querySelector('[data-file-open="' + tieMsg1.id + ':0"]')?.dataset.fileRevKey || '';
              stageEl.querySelector('[data-file-open="' + tieMsg1.id + ':0"]').click();
              await new Promise(r => setTimeout(r, 40));
              const tieViewer1 = app.querySelector('.file-viewer');
              const tieImg1Src = tieViewer1?.querySelector('.file-preview')?.src || '';
              const tieImg1Bytes = tieImg1Src ? [...new Uint8Array(await (await fetch(tieImg1Src)).arrayBuffer())] : [];
              // Leave tieViewer1 open to verify fileChips closes stale viewer on revision_key change.
              stageEl.querySelector('[data-file-open="' + tieMsg1.id + ':1"]').click();
              await new Promise(r => setTimeout(r, 30));
              const tieDl1Href = stageEl.querySelector('.file-download')?.href || '';
              const tieDl1Text = tieDl1Href ? await (await fetch(tieDl1Href)).text() : '';

              previewMsgRev = 2;
              const tieMsg2 = { ...tieMsg1, revision_key: 'rk-tie-b' };
              stageEl.replaceChildren(fixture.fileChips(tieMsg2, tieMsg2.attachments));
              mountSlots(stageEl);
              const vidNode2 = stageEl.querySelector('.file-video, .inline-video');
              const staleViewerClosedOnKeyChange = !tieViewer1?.open && !app.querySelector('.file-viewer');
              const tieTxtOpenVisible = !stageEl.querySelector('[data-file-open="' + tieMsg1.id + ':1"]').hidden;
              stageEl.querySelector('[data-file-open="' + tieMsg1.id + ':0"]').click();
              await new Promise(r => setTimeout(r, 40));
              const tieViewer2 = app.querySelector('.file-viewer');
              const tieImg2Src = tieViewer2?.querySelector('.file-preview')?.src || '';
              const tieImg2Bytes = tieImg2Src ? [...new Uint8Array(await (await fetch(tieImg2Src)).arrayBuffer())] : [];
              tieViewer2?.close();
              stageEl.querySelector('[data-file-open="' + tieMsg1.id + ':1"]').click();
              await new Promise(r => setTimeout(r, 30));
              const tieDl2Href = stageEl.querySelector('.file-download')?.href || '';
              const tieDl2Text = tieDl2Href ? await (await fetch(tieDl2Href)).text() : '';
              const sameRevChangedKeyCache = {
                tieImgBtn1RevKey,
                staleViewerClosedOnKeyChange,
                imgReads: fileReads.slice(readsBeforeTie).filter(r => r.index === 0).map(r => r.rev),
                imgChanged: tieImg1Src !== tieImg2Src && JSON.stringify(tieImg1Bytes) !== JSON.stringify(tieImg2Bytes),
                vidReusedSameKey: !!vidNode1 && vidNode1 === vidNodeSameKey,
                vidInvalidatedNewKey: !!vidNode1 && !!vidNode2 && vidNode1 !== vidNode2,
                tieTxtOpenVisible,
                dlChanged: !!tieDl1Href && !!tieDl2Href && tieDl1Href !== tieDl2Href,
                dlTexts: [tieDl1Text, tieDl2Text],
              };

              // 14. base_revision_key in save payload + stale editor draft safety on same-rev revision_key refresh & reload.
              const keyedMsg = {
                id: '7'.repeat(32), lid: '7'.repeat(32), dir: 'out', from: me.address, kind: 'message',
                body: 'Keyed base', text: 'Keyed base', at: '2026-10-10T10:16:00Z', revision: 1, revision_key: 'rk-open-1', edited: true,
                attachments: [{ index: 0, name: 'same.png', size: pngLen, openable: true }],
                can: ['react', 'edit', 'delete'],
              };
              currentDM.messages.push(keyedMsg);
              fixture.state.dmData = currentDM;
              const bKeyed = mountBubble(keyedMsg);
              fixture.editInPlace(keyedMsg, conv, bKeyed);
              const taKeyed = bKeyed.querySelector('.edit-box textarea');
              taKeyed.value = 'Keyed updated';
              taKeyed.dispatchEvent(new Event('input'));
              bKeyed.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const keyedSavePost = posts.at(-1);

              // Same revision, same text, same attachment name/size, changed revision_key during live refresh.
              const staleRefreshMsg = {
                id: '8'.repeat(32), lid: '8'.repeat(32), dir: 'out', from: me.address, kind: 'message',
                body: 'Tie text', text: 'Tie text', at: '2026-10-10T10:17:00Z', revision: 1, revision_key: 'rk-refresh-a', edited: true,
                attachments: [{ index: 0, name: 'same.png', size: pngLen, openable: true }],
                can: ['react', 'edit', 'delete'],
              };
              currentDM.messages.push(staleRefreshMsg);
              fixture.state.dmData = currentDM;
              const bStale = mountBubble(staleRefreshMsg);
              fixture.editInPlace(staleRefreshMsg, conv, bStale);
              const taStale = bStale.querySelector('.edit-box textarea');
              taStale.value = 'Unsaved user caption';
              taStale.dispatchEvent(new Event('input'));
              const [staleAdd] = bStale.querySelectorAll('.edit-box input[type="file"]');
              setFiles(staleAdd, [new File(['carried-data'], 'carried.txt', { type: 'text/plain' })]);
              const capturedStale = captureMessageEdits(stageEl);
              const staleIdx = currentDM.messages.findIndex(x => x.id === staleRefreshMsg.id);
              const staleRefreshMsgB = { ...staleRefreshMsg, revision_key: 'rk-refresh-b' };
              currentDM.messages[staleIdx] = staleRefreshMsgB;
              fixture.state.dmData = currentDM;
              const bStaleNext = mountBubble(staleRefreshMsgB);
              fixture.restoreTimelineEdits(capturedStale, stageEl, null, currentDM);
              const postsBeforeBlockedSave = posts.length;
              const staleBox = bStaleNext.querySelector('.edit-box');
              staleBox?.querySelector('.btn.primary')?.click();
              await new Promise(r => setTimeout(r, 20));
              const staleRefreshState = {
                boxStale: staleBox?.dataset.stale,
                bodyVisibleForReview: !!bStaleNext.querySelector('.body') && !bStaleNext.querySelector('.body').hidden,
                filesVisibleForReview: !!bStaleNext.querySelector('.files, .zoom-files') && !bStaleNext.querySelector('.files, .zoom-files').hidden,
                draftPreserved: staleBox?.querySelector('textarea')?.value,
                saveDisabled: !!staleBox?.querySelector('.btn.primary')?.disabled,
                reloadVisible: !!staleBox?.querySelector('[data-edit-reload-latest]') && !staleBox?.querySelector('[data-edit-reload-latest]').hidden,
                alertText: staleBox?.querySelector('[role="alert"]')?.textContent || '',
                blockedOldPost: posts.length === postsBeforeBlockedSave,
              };
              staleBox.querySelector('[data-edit-reload-latest]').click();
              await new Promise(r => setTimeout(r, 30));
              const reloadedBox = bStaleNext.querySelector('.edit-box');
              const reloadedState = {
                notStale: !reloadedBox?.dataset.stale,
                saveEnabled: !reloadedBox?.querySelector('.btn.primary')?.disabled,
                draftCarried: reloadedBox?.querySelector('textarea')?.value,
                filesCarried: [...(reloadedBox?.querySelectorAll('.edit-files .file-name') || [])].map(n => n.textContent),
                newRevKey: reloadedBox?.editSource?.revisionKey,
              };
              reloadedBox.querySelector('.btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const reloadedSavePost = posts.at(-1);

              // 15. Same-rev revision_key change during host.stage aborts submit, discards staged file, preserves draft.
              const stageRaceMsg = {
                id: '9'.repeat(32), lid: '9'.repeat(32), dir: 'out', from: me.address, kind: 'message',
                body: 'Stage base', text: 'Stage base', at: '2026-10-10T10:18:00Z', revision: 1, revision_key: 'rk-stage-a', edited: true,
                attachments: [{ index: 0, name: 'same.png', size: pngLen, openable: true }],
                can: ['react', 'edit', 'delete'],
              };
              currentDM.messages.push(stageRaceMsg);
              fixture.state.dmData = currentDM;
              const bRace = mountBubble(stageRaceMsg);
              fixture.editInPlace(stageRaceMsg, conv, bRace);
              const taRace = bRace.querySelector('.edit-box textarea');
              taRace.value = 'Draft during stage race';
              taRace.dispatchEvent(new Event('input'));
              const [raceAdd] = bRace.querySelectorAll('.edit-box input[type="file"]');
              setFiles(raceAdd, [new File(['race-bytes'], 'race.pdf', { type: 'application/pdf' })]);
              const postsBeforeRace = posts.length;
              const discardsBeforeRace = discards.length;
              holdStage = true;
              bRace.querySelector('.edit-box .btn.primary').click();
              await new Promise(r => setTimeout(r, 20));
              const raceIdx = currentDM.messages.findIndex(x => x.id === stageRaceMsg.id);
              currentDM.messages[raceIdx] = { ...stageRaceMsg, revision_key: 'rk-stage-b' };
              fixture.state.dmData = currentDM;
              releaseStage?.();
              await new Promise(r => setTimeout(r, 30));
              const raceBox = bRace.querySelector('.edit-box');
              const stageRaceState = {
                noEditPosted: posts.length === postsBeforeRace,
                stagedDiscarded: discards.length > discardsBeforeRace && discards.at(-1).ids?.length === 1,
                boxStale: raceBox?.dataset.stale,
                saveDisabled: !!raceBox?.querySelector('.btn.primary')?.disabled,
                draftPreserved: raceBox?.querySelector('textarea')?.value,
                keptDraftFiles: [...(raceBox?.querySelectorAll('.edit-files .file-name') || [])].map(n => n.textContent),
                reloadVisible: !!raceBox?.querySelector('[data-edit-reload-latest]') && !raceBox?.querySelector('[data-edit-reload-latest]').hidden,
              };
              raceBox.querySelector('[data-edit-reload-latest]').click();
              await new Promise(r => setTimeout(r, 30));
              const raceReloadedBox = bRace.querySelector('.edit-box');
              raceReloadedBox.querySelector('.btn.primary').click();
              await new Promise(r => setTimeout(r, 30));
              const stageRaceReloadedPost = posts.at(-1);

              // A durable queue entry is editable. When the normal row
              // replaces it, keep the draft and save under its physical ID.
              const queued = {
                id: 'b'.repeat(32), lid: 'b'.repeat(32), from: me.address, dir: 'out',
                body: 'Queued text', kind: 'message', can: ['edit', 'delete'],
                at: '2026-10-10T10:19:00Z', queued_send: { state: 'pending', rev: 1 },
              };
              currentDM.messages.push(queued);
              fixture.state.dmData = currentDM;
              const beforeStore = mountBubble(queued);
              fixture.editInPlace(queued, conv, beforeStore);
              const draft = beforeStore.querySelector('.edit-box textarea');
              draft.focus();
              draft.value = 'Keep the new caption';
              draft.dispatchEvent(new Event('input'));
              setFiles(beforeStore.querySelector('.edit-box input[type="file"]'), [new File(['fresh'], 'added.txt')]);
              const queuedEdits = captureMessageEdits(stageEl);
              const stored = { ...queued, id: 'c'.repeat(32), queued_send: undefined };
              currentDM.messages.pop();
              // An inbound turn and a different outgoing device with the
              // same reference must never take this draft.
              currentDM.messages.push({ ...stored, id: 'd'.repeat(32), from: peer.address, dir: 'in' },
                { ...stored, id: 'e'.repeat(32), from: 'admin/other-device' }, stored);
              const afterStore = mountBubble(stored);
              fixture.restoreTimelineEdits(queuedEdits, stageEl, draft, currentDM);
              const queuedEditor = afterStore.querySelector('.edit-box textarea');
              const preserved = queuedEditor === draft && shadow.activeElement === draft && draft.value === 'Keep the new caption';
              afterStore.querySelector('.edit-box .btn.primary')?.click();
              await new Promise(r => setTimeout(r, 30));
              const queuedEdit = { preserved, post: posts.at(-1) };

              await mod.unmount(app);
              return {
                queuedEdit,
                emptyEdited, nonEditableBlocked, frozenBlocked, initialAttachments, agentHint,
                restoredAfterCancel, urlsRevokedOnCancel, textOnlyPost, immediatePending,
                afterFail, afterRetry, filesOnlyOpened, emptyRefusal, postsBeforeEmptyRefusal,
                browserFilesOnlyPost: {
                  ...browserFilesOnlyPost,
                  files: browserFilesOnlyPost.files?.map(x => 'file' in x ? { fileName: x.file.name, fileSize: x.file.size, hasBuf: typeof x.file.arrayBuffer === 'function' } : x),
                },
                clearCaptionAfterFail,
                clearTextKeepFilesPost,
                clearedCaptionShown,
                reopenedClearedTextarea,
                removeAllPost,
                devInitialFiles,
                devThreadPost,
                preservedAcrossRefresh,
                cleanedOnRevisionBump,
                sameNameSizeReplacement,
                sameRevChangedKeyCache,
                keyedSavePost,
                staleRefreshState,
                reloadedState,
                reloadedSavePost,
                stageRaceState,
                stageRaceReloadedPost,
              };
            }, skin);

            assert.equal(result.emptyEdited, '', 'edited message with omitted text stays empty');
            assert.equal(result.nonEditableBlocked, true);
            assert.equal(result.frozenBlocked, true);
            assert.deepEqual(result.initialAttachments, ['spec.pdf', 'old.png']);
            assert.match(result.agentHint, /What their agent already received stays as sent; nothing runs again/);
            assert.equal(result.restoredAfterCancel, true);
            assert.equal(result.urlsRevokedOnCancel, true);

            assert.equal('files' in result.textOnlyPost, false, 'text-only edit with untouched attachments omits files');
            assert.equal(result.textOnlyPost.base_rev, 2);
            assert.equal('base_revision_key' in result.textOnlyPost, false, 'older host / absent revision_key omits base_revision_key');
            assert.match(result.textOnlyPost.text, /\[\@Briar\]\(agentnet:person\/2{32}\)/);

            assert.equal(result.immediatePending.boxPending, 'true');
            assert.equal(result.immediatePending.saveDisabled, true);
            assert.equal(result.immediatePending.cancelDisabled, true);
            assert.match(result.immediatePending.statusText, /Uploading|Saving/);

            assert.match(result.afterFail.alertText, /503 temporary edit failure/);
            assert.equal(result.afterFail.stillOpen, true);
            assert.deepEqual(result.afterFail.keptNames, ['photo.png', 'doc.pdf']);
            assert.equal(result.afterFail.saveEnabled, true);
            assert.equal(result.afterRetry.stagedAfterRetry, result.afterFail.stagedBeforeRetry + 2, 'retry re-stages consumed daemon files');
            assert.deepEqual(result.afterRetry.firstPost.files, [{ file: 'staged-1' }, { file: 'staged-2' }]);
            assert.deepEqual(result.afterRetry.retryPost.files, [{ file: 'staged-3' }, { file: 'staged-4' }]);
            assert.equal(result.afterRetry.retryPost.base_rev, 3);

            assert.equal(result.filesOnlyOpened, true);
            assert.match(result.emptyRefusal, /Add text or at least one file, or delete the message/);
            assert.equal(result.browserFilesOnlyPost.text, '');
            assert.equal(result.browserFilesOnlyPost.base_rev, 0);
            assert.equal('base_revision_key' in result.browserFilesOnlyPost, false, 'unedited message without revision_key omits base_revision_key');
            assert.deepEqual(result.browserFilesOnlyPost.files, [{ fileName: 'snap.png', fileSize: 13, hasBuf: true }]);

            assert.equal(result.clearCaptionAfterFail.stillOpen, true);
            assert.equal(result.clearCaptionAfterFail.textareaValue, '');
            assert.match(result.clearCaptionAfterFail.alertText, /503 temporary edit failure/);
            assert.equal(result.clearTextKeepFilesPost.text, '');
            assert.deepEqual(result.clearTextKeepFilesPost.files, [{ keep: 0 }, { keep: 1 }]);
            assert.equal(result.clearedCaptionShown, '', 'file-only cleared caption stays empty');
            assert.equal(result.reopenedClearedTextarea, '', 'reopening file-only edited message keeps textarea empty');

            assert.deepEqual(result.sameNameSizeReplacement.imgFetchedFresh, [1, 2], 'image preview fetches fresh bytes after same-name/size revision');
            assert.equal(result.sameNameSizeReplacement.imgChanged, true, 'replacement image preview never reuses stale image');
            assert.equal(result.sameNameSizeReplacement.txtOpenVisibleAtRev2, true, 'same-name/size non-image replacement invalidates old download cache');
            assert.equal(result.sameNameSizeReplacement.dlChanged, true, 'replacement download link uses fresh bytes');

            assert.equal(result.removeAllPost.text, 'Now text only');
            assert.deepEqual(result.removeAllPost.files, []);
            assert.equal(result.removeAllPost.base_rev, 1);

            assert.deepEqual(result.devInitialFiles, ['dev.txt']);
            assert.equal(result.devThreadPost.conv, undefined);
            assert.equal(result.devThreadPost.id, '4'.repeat(32));
            assert.equal(result.devThreadPost.dir, 'out');
            assert.equal(result.devThreadPost.base_rev, 1);
            assert.deepEqual(result.devThreadPost.files, [{ keep: 0 }, { file: 'staged-5' }]);
            assert.equal(result.preservedAcrossRefresh, true);
            assert.equal(result.cleanedOnRevisionBump, true);

            assert.equal(result.sameRevChangedKeyCache.tieImgBtn1RevKey, 'rk-tie-a');
            assert.equal(result.sameRevChangedKeyCache.staleViewerClosedOnKeyChange, true, 'open image preview closes on same-rev revision_key change');
            assert.deepEqual(result.sameRevChangedKeyCache.imgReads, [1, 2], 'same-rev changed revision_key fetches fresh image bytes');
            assert.equal(result.sameRevChangedKeyCache.imgChanged, true, 'same-rev changed revision_key invalidates prior image preview');
            assert.equal(result.sameRevChangedKeyCache.vidReusedSameKey, true, 'unchanged revision_key reuses mounted video slot');
            assert.equal(result.sameRevChangedKeyCache.vidInvalidatedNewKey, true, 'same-rev changed revision_key invalidates video preview cache');
            assert.equal(result.sameRevChangedKeyCache.tieTxtOpenVisible, true, 'same-rev changed revision_key invalidates prior download cache');
            assert.equal(result.sameRevChangedKeyCache.dlChanged, true, 'same-rev changed revision_key produces fresh download link');
            assert.deepEqual(result.sameRevChangedKeyCache.dlTexts, ['REV-ONE!', 'REV-TWO!']);

            assert.equal(result.queuedEdit.preserved, true, 'queue handoff kept the focused editor');
            assert.equal(result.queuedEdit.post.id, 'c'.repeat(32));
            assert.equal(result.queuedEdit.post.text, 'Keep the new caption');
            assert.equal(result.queuedEdit.post.files.length, 1);
            assert.equal(typeof result.queuedEdit.post.files[0].file, 'string');

            assert.equal(result.keyedSavePost.base_rev, 1);
            assert.equal(result.keyedSavePost.base_revision_key, 'rk-open-1');
            assert.equal(result.keyedSavePost.text, 'Keyed updated');

            assert.equal(result.staleRefreshState.boxStale, 'true');
            assert.equal(result.staleRefreshState.bodyVisibleForReview, true);
            assert.equal(result.staleRefreshState.filesVisibleForReview, true);
            assert.equal(result.staleRefreshState.draftPreserved, 'Unsaved user caption');
            assert.equal(result.staleRefreshState.saveDisabled, true);
            assert.equal(result.staleRefreshState.reloadVisible, true);
            assert.match(result.staleRefreshState.alertText, /changed|reload/i);
            assert.equal(result.staleRefreshState.blockedOldPost, true, 'stale editor refuses to submit old keep indices');

            assert.equal(result.reloadedState.notStale, true);
            assert.equal(result.reloadedState.saveEnabled, true);
            assert.equal(result.reloadedState.draftCarried, 'Unsaved user caption');
            assert.deepEqual(result.reloadedState.filesCarried, ['same.png', 'carried.txt']);
            assert.equal(result.reloadedState.newRevKey, 'rk-refresh-b');
            assert.equal(result.reloadedSavePost.base_rev, 1);
            assert.equal(result.reloadedSavePost.base_revision_key, 'rk-refresh-b');
            assert.equal(result.reloadedSavePost.text, 'Unsaved user caption');
            assert.equal(result.reloadedSavePost.files[0].keep, 0);
            assert.equal(typeof result.reloadedSavePost.files[1].file, 'string');

            assert.equal(result.stageRaceState.noEditPosted, true, 'concurrent revision_key change during staging aborts edit submit');
            assert.equal(result.stageRaceState.stagedDiscarded, true, 'concurrent revision_key change during staging discards staged file');
            assert.equal(result.stageRaceState.boxStale, 'true');
            assert.equal(result.stageRaceState.saveDisabled, true);
            assert.equal(result.stageRaceState.draftPreserved, 'Draft during stage race');
            assert.deepEqual(result.stageRaceState.keptDraftFiles, ['same.png', 'race.pdf']);
            assert.equal(result.stageRaceState.reloadVisible, true);
            assert.equal(result.stageRaceReloadedPost.base_rev, 1);
            assert.equal(result.stageRaceReloadedPost.base_revision_key, 'rk-stage-b');
            assert.equal(result.stageRaceReloadedPost.text, 'Draft during stage race');
            assert.equal(result.stageRaceReloadedPost.files[0].keep, 0);
            assert.equal(typeof result.stageRaceReloadedPost.files[1].file, 'string');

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
