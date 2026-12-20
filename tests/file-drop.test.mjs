import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {root,upstream} from '../scripts/lib.mjs';

const require=createRequire(import.meta.url);
// The pinned AgentNet's script still lists Holonet and Zoom, which this
// collection no longer has (removed 2026-12-20). It runs unchanged except for
// that one list, narrowed to Comic and Classic; the line must match exactly.
const skins=['comic','classic'];
const pinnedList="const skins = collection ? ['comic', 'classic', 'zoom', 'holonet'] : ['comic'];";
const collectionList="const skins = collection ? "+JSON.stringify(skins).replaceAll('"',"'").replaceAll(',',', ')+" : ['comic'];";
test('all shipped composers keep browser file drops and native file drops in their exact draft until Send', {skip:!process.env.AGENTNET_CHROMIUM}, () => {
 const script=path.join(upstream(),'internal/ui/testdata/file_drop_rendered.cjs');
 assert.equal(fs.readFileSync(script,'utf8').split(pinnedList).length,2,'the pinned file-drop script lists its skins exactly once, as expected');
 // Run from the script's own directory through stdin, so its __dirname ('.') resolves as in the checkout.
 const result=spawnSync(process.execPath,['--input-type=commonjs','-'],{
  input:fs.readFileSync(script,'utf8').replace(pinnedList,collectionList),cwd:path.dirname(script),
  encoding:'utf8',timeout:120000,
  env:{...process.env,AGENTNET_DROP_SKINS:path.join(root,'dist'),AGENTNET_PLAYWRIGHT:process.env.AGENTNET_PLAYWRIGHT||require.resolve('playwright')}
 });
 assert.equal(result.status,0,result.error?.message||result.stdout+result.stderr);
 for(const skin of skins)for(const width of [1280,390])for(const kind of ['FILE DROP PASS ','NATIVE GRANT DROP PASS '])assert(result.stdout.includes(kind+skin+' '+width),result.stdout);
});
