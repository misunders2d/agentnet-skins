import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {root,dedicatedShards,shardSelection} from '../scripts/lib.mjs';
const skins=['classic','office','pulp'];
test('only an explicit --shard narrows the release gate; inherited environment never does',()=>{
 const saved={only:process.env.AGENTNET_SKINS_ONLY,except:process.env.AGENTNET_SKINS_EXCEPT};
 process.env.AGENTNET_SKINS_ONLY='classic';process.env.AGENTNET_SKINS_EXCEPT='classic,pulp';
 try{assert.deepEqual(shardSelection([],skins),{collection:skins,shared:true,sharded:false});}
 finally{for(const [k,v] of [['AGENTNET_SKINS_ONLY',saved.only],['AGENTNET_SKINS_EXCEPT',saved.except]])if(v===undefined)delete process.env[k];else process.env[k]=v;}
 assert.deepEqual(shardSelection(['--shard','classic'],skins),{collection:['classic'],shared:false,sharded:true});
 assert.deepEqual(shardSelection(['--shard','rest'],skins),{collection:skins.filter(id=>!dedicatedShards.includes(id)),shared:true,sharded:true});
 for(const argv of [['--shard'],['--shard','pulp'],['--shard=classic'],['--only','classic'],['--shard','classic','extra']])assert.throws(()=>shardSelection(argv,skins),argv.join(' '));
 assert.throws(()=>shardSelection(['--shard','classic'],['office','pulp']),/names no skin/);
});
test('CI runs every dedicated shard and the rest shard, nothing else',()=>{
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/test.yml'),'utf8');
 const shards=[...workflow.matchAll(/^\s*- shard: (\S+)\s*$/gm)].map(m=>m[1]).sort();
 assert.deepEqual(shards,['check',...dedicatedShards,'rest'].sort());
});
