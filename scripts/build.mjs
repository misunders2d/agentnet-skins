import fs from 'node:fs';import path from 'node:path';import {root,listSkins,isOverlay,manifestAt,validateManifest,validateSources,sums,buildOverlay,upstream} from './lib.mjs';
// Stickers and emoji data live in the same lazy module. Reuse the
// pinned, licensed bytes and reject a divergent hand-written parser.
function mediaData(source) {
 const ui=path.join(upstream(),'internal/ui');
 const read=f=>fs.readFileSync(path.join(ui,f),'utf8');
 const parser=read('web/src/features/media-pack.mjs');
 if(!fs.readFileSync(path.join(source,'media-picker.mjs'),'utf8').startsWith(parser))throw Error('Classic media parser differs from the AgentNet pin');
 const emoji=JSON.parse(read('static/skins/comic/m/emoji/en/data.json')).filter(e=>e.group!=null&&e.group!==2)
  .map(e=>[e.emoji,e.label,e.group,(e.tags||[]).join(' ')]);
 const license=read('web/LICENSES.txt').split('\n==== ').find(s=>s.startsWith('emojibase-data '));
 if(!license||!emoji.length)throw Error('Missing emoji data or license');
 const credits=read('web/media-pack/LICENSE.txt')+'\n'+license;
 return credits.split('\n').map(line=>('// '+line).trimEnd()).join('\n')+'\n'+read('web/src/features/media-pack-data.mjs')+
  '\nexport const emojiData='+JSON.stringify(emoji)+';\n';
}
const ids=process.argv.slice(2);for(const id of ids.length?ids:listSkins()){
 if(!listSkins().includes(id))throw Error('Unknown skin '+id);
 const input=path.join(root,'skins',id),out=path.join(root,'dist',id),overlay=isOverlay(id);let m;
 if(overlay){
  // Overlay skin: Comic's interface with this skin layer, built by the pinned AgentNet.
  m=validateManifest(buildOverlay(id));
 }else{
  m=validateManifest(manifestAt(input));
  if(m.id!==id)throw Error('Directory must match manifest id');
  fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true,mode:0o700});
  const source=path.join(input,'src');
  // Manifest module generated only in output: builds never modify tracked sources.
  // The host accepts at most 32 assets. Inline local CSS imports that
  // are part of the source but not separate assets in the manifest.
  for(const n of m.files){
   const target=path.join(out,n);
   fs.mkdirSync(path.dirname(target),{recursive:true,mode:0o700});
   if(n==='manifest.mjs')fs.writeFileSync(target,'export default '+JSON.stringify(m,null,2)+';\n',{mode:0o600});
   else if(n==='media-pack-data.mjs'&&!fs.existsSync(path.join(source,n)))fs.writeFileSync(target,mediaData(source),{mode:0o600});
   else if(n===m.style){
    const css=fs.readFileSync(path.join(source,n),'utf8');
    const bundled=css.replace(/^@import url\("\.\/([a-z0-9-]+\.css)"\);$/gm,(line,name)=>{
     if(m.files.includes(name))return line;
     const file=path.join(source,name);
     if(!fs.lstatSync(file).isFile())throw Error('Invalid stylesheet: '+name);
     return fs.readFileSync(file,'utf8');
    });
    fs.writeFileSync(target,bundled,{mode:0o600});
   }else fs.copyFileSync(path.join(source,n),target);
   fs.chmodSync(target,0o600);
  }
  fs.copyFileSync(path.join(input,'skin.json'),path.join(out,'skin.json'));fs.chmodSync(path.join(out,'skin.json'),0o600);
 }
 const bytes=validateSources(out,m,{bundle:overlay});fs.writeFileSync(path.join(root,'dist',id+'.SHA256SUMS'),sums(out,['skin.json',...m.files]),{mode:0o600});
 console.log(`Built ${id}${overlay?' (overlay on AgentNet '+m.agentnet+')':''}: ${m.files.length} assets, ${bytes} bytes -> dist/${id}`);
}
