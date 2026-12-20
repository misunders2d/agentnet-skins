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
// Compiled under the script's own path, so its __dirname and require() resolve as in the checkout.
const runner="const Module=require('node:module'),fs=require('node:fs'),path=require('node:path'),[file,from,to]=process.argv.slice(1),m=new Module(file,null);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(fs.readFileSync(file,'utf8').replace(from,to),file);";
test('all shipped composers keep browser file drops and native file drops in their exact draft until Send', {skip:!process.env.AGENTNET_CHROMIUM}, () => {
 const script=path.join(upstream(),'internal/ui/testdata/file_drop_rendered.cjs');
 assert.equal(fs.readFileSync(script,'utf8').split(pinnedList).length,2,'the pinned file-drop script lists its skins exactly once, as expected');
 const result=spawnSync(process.execPath,['-e',runner,script,pinnedList,collectionList],{
  encoding:'utf8',timeout:120000,
  env:{...process.env,AGENTNET_DROP_SKINS:path.join(root,'dist'),AGENTNET_PLAYWRIGHT:process.env.AGENTNET_PLAYWRIGHT||require.resolve('playwright')}
 });
 assert.equal(result.status,0,result.error?.message||result.stdout+result.stderr);
 for(const skin of skins)for(const width of [1280,390])for(const kind of ['FILE DROP PASS ','NATIVE GRANT DROP PASS '])assert(result.stdout.includes(kind+skin+' '+width),result.stdout);
});
