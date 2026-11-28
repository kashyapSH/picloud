import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,validName,uniqueName,trashItems,restoreItem,loadState,formatSize,createFolder,renameItem,availableFolder,finishSampleUpload} from '../dist/model.mjs';
import {moveOrCopy,validateDestination} from '../dist/operations.mjs';

const item=(s,id)=>s.items.find(f=>f.id===id);
const snapshot=s=>JSON.stringify(s.items);

test('seed uses independent editable state and decimal file sizes',()=>{
 const a=seed(),b=seed();a.prefs.theme='light';a.items[0].name='Changed';
 assert.equal(b.prefs.theme,'dark');assert.equal(item(b,'docs').name,'Documents');
 assert.equal(formatSize(2400000),'2.4 MB');assert.equal(formatSize(240000000),'240 MB');
 assert.equal(formatSize(1000000000000),'1 TB');assert.equal(formatSize(0),'0 bytes');
});

test('folder names reject paths and control characters but allow useful Unicode',()=>{
 for(const name of ['', '  ','.','..','a/b','a\\b','a\u0000b','a\nb','x'.repeat(121)])assert.equal(validName(name),false,name);
 for(const name of ['Weekend plans','કશ્યપ','2026 — Photos','🌱 memories','a'.repeat(120)])assert.equal(validName(name),true,name);
});

test('uniqueness is scoped to parent, case insensitive and ignores trashed items',()=>{
 const s=seed();assert.equal(uniqueName(s.items,'DOCUMENTS',null),false);
 assert.equal(uniqueName(s.items,'Documents','docs'),true);
 assert.equal(uniqueName(s.items,'Documents',null,'docs'),true);
 trashItems(s,['docs']);assert.equal(uniqueName(s.items,'Documents',null),true);
});

test('create and rename trim names and reject sibling conflicts without mutation',()=>{
 const s=seed();const f=createFolder(s,'  Weekend  ','docs');assert.equal(f.name,'Weekend');
 renameItem(s,f.id,' Plans ');assert.equal(f.name,'Plans');
 const before=snapshot(s);assert.throws(()=>renameItem(s,f.id,'Work'));assert.equal(snapshot(s),before);
 assert.throws(()=>createFolder(s,'../escape','docs'));assert.equal(snapshot(s),before);
});

test('copy a folder recursively with fresh IDs and coherent new parents',()=>{
 const s=seed();const before=s.items.length;
 const copies=moveOrCopy(s,['docs'],'backups',true);
 assert.ok(copies.length>2);assert.equal(s.items.length,before+copies.length);
 const top=copies.find(f=>f.parent==='backups');assert.equal(top.name,'Documents');
 const work=copies.find(f=>f.name==='Work');assert.equal(work.parent,top.id);
 const brief=copies.find(f=>f.name==='Website brief.pdf');assert.equal(brief.parent,work.id);
 assert.equal(new Set(s.items.map(f=>f.id)).size,s.items.length);
 assert.equal(item(s,'work').parent,'docs');assert.equal(item(s,'design').parent,'work');
});

test('copying into original parent creates unique names and excludes deleted descendants',()=>{
 const s=seed();trashItems(s,['notes']);
 const first=moveOrCopy(s,['docs'],null,true);const second=moveOrCopy(s,['docs'],null,true);
 assert.equal(first.find(f=>f.parent===null).name,'Documents copy');
 assert.equal(second.find(f=>f.parent===null).name,'Documents copy 2');
 assert.equal(first.some(f=>f.name==='Weekend ideas.txt'),false);
});

test('selecting a parent and descendant copies exactly one tree',()=>{
 const s=seed();const added=moveOrCopy(s,['docs','work','design'],'backups',true);
 assert.equal(added.filter(f=>f.name==='Work').length,1);
 assert.equal(added.filter(f=>f.name==='Website brief.pdf').length,1);
 assert.equal(added.filter(f=>f.parent==='backups').length,1);
});

test('moving selected parent and child preserves nesting',()=>{
 const s=seed();const moved=moveOrCopy(s,['docs','work','design'],'backups');
 assert.deepEqual(moved.map(f=>f.id),['docs']);assert.equal(item(s,'docs').parent,'backups');
 assert.equal(item(s,'work').parent,'docs');assert.equal(item(s,'design').parent,'work');
});

test('cannot move or copy a folder into itself or any descendant',()=>{
 for(const copy of [false,true])for(const dest of ['docs','work']){
  const s=seed(),before=snapshot(s);assert.equal(validateDestination(s,['docs'],dest),false);
  assert.throws(()=>moveOrCopy(s,['docs'],dest,copy));assert.equal(snapshot(s),before);
 }
});

test('reject missing, file and deleted destinations',()=>{
 const s=seed();trashItems(s,['backups']);
 for(const dest of ['missing','report','backups']){
  assert.equal(validateDestination(s,['docs'],dest),false);
  assert.throws(()=>moveOrCopy(s,['docs'],dest));
 }
});

test('multi-item move is atomic when any name conflicts',()=>{
 const s=seed();createFolder(s,'Documents','backups');const before=snapshot(s);
 assert.throws(()=>moveOrCopy(s,['photos','docs'],'backups'));
 assert.equal(snapshot(s),before);
});

test('two selected names that differ only by case cannot collide after moving',()=>{
 const s=seed();const a=createFolder(s,'Journey','docs'),b=createFolder(s,'journey','photos');const before=snapshot(s);
 assert.throws(()=>moveOrCopy(s,[a.id,b.id],'backups'));
 assert.equal(snapshot(s),before);
});

test('delete and restore a folder preserves all descendants',()=>{
 const s=seed();trashItems(s,['docs']);
 for(const id of ['docs','work','report','notes','budget','design'])assert.equal(item(s,id).deleted,true,id);
 assert.equal(item(s,'photos').deleted,undefined);
 restoreItem(s,'docs');
 for(const id of ['docs','work','report','notes','budget','design']){assert.equal(item(s,id).deleted,undefined,id);assert.equal(item(s,id).trashRoot,undefined,id);}
 assert.equal(item(s,'design').parent,'work');
});

test('deleting selected parent and child restores a single coherent tree in either selection order',()=>{
 for(const ids of [['docs','work','design'],['design','work','docs']]){
  const s=seed();trashItems(s,ids);
  for(const id of ['docs','work','design']){assert.equal(item(s,id).deleted,true);assert.equal(item(s,id).trashRoot,'docs');}
  restoreItem(s,'docs');
  for(const id of ['docs','work','design'])assert.equal(item(s,id).deleted,undefined);
  assert.equal(item(s,'work').parent,'docs');assert.equal(item(s,'design').parent,'work');
 }
});

test('restoring a parent preserves an earlier separate child deletion',()=>{
 const s=seed();trashItems(s,['notes']);trashItems(s,['docs']);restoreItem(s,'docs');
 assert.equal(item(s,'docs').deleted,undefined);assert.equal(item(s,'notes').deleted,true);
 restoreItem(s,'notes');assert.equal(item(s,'notes').parent,'docs');assert.equal(item(s,'notes').deleted,undefined);
});

test('restoring a name conflict keeps both files under unique names',()=>{
 const s=seed();trashItems(s,['docs']);createFolder(s,'Documents');restoreItem(s,'docs');
 assert.equal(item(s,'docs').name,'Documents restored 1');
 assert.equal(s.items.filter(f=>!f.deleted&&f.parent===null&&f.name==='Documents').length,1);
});

test('restoring after the original parent is deleted safely uses root',()=>{
 const s=seed();trashItems(s,['report']);trashItems(s,['docs']);restoreItem(s,'report');
 assert.equal(item(s,'report').parent,null);assert.equal(item(s,'report').deleted,undefined);
});

test('restoring after the original parent is permanently removed safely uses root',()=>{
 const s=seed();trashItems(s,['report']);trashItems(s,['docs']);
 s.items=s.items.filter(f=>f.id!=='docs'&&f.trashRoot!=='docs');restoreItem(s,'report');
 assert.equal(item(s,'report').parent,null);assert.equal(item(s,'report').deleted,undefined);
});

test('stored files and preferences survive reload; running simulations resume paused',()=>{
 const s=seed();renameItem(s,'report','Reviewed.pdf');s.prefs.theme='light';
 s.transfers.push({id:'running',status:'running',progress:42,name:'Demo',size:2000,direction:'upload'});
 const restored=loadState({getItem:()=>JSON.stringify(s)});
 assert.equal(item(restored,'report').name,'Reviewed.pdf');assert.equal(restored.prefs.theme,'light');
 assert.equal(restored.transfers.find(t=>t.id==='running').status,'paused');
 assert.equal(restored.transfers.find(t=>t.id==='running').progress,42);
 assert.equal(restored.transfers[0].status,'completed');
});

test('unavailable, corrupt or unknown-schema local storage falls back to fresh demo',()=>{
 for(const getItem of [()=>null,()=>'{broken',()=>JSON.stringify({schema:2}),()=>{throw Error('blocked')}]){
  const s=loadState({getItem});assert.equal(item(s,'docs').name,'Documents');assert.equal(s.prefs.theme,'dark');
 }
});

test('creating folders rejects missing, deleted or file parents without mutation',()=>{
 const s=seed();trashItems(s,['photos']);
 for(const parent of ['missing','photos','report']){
  const before=snapshot(s);assert.throws(()=>createFolder(s,'New folder',parent));assert.equal(snapshot(s),before);
 }
 assert.equal(createFolder(s,'At root',null).parent,null);
 assert.equal(createFolder(s,'Nested','docs').parent,'docs');
});

test('availableFolder returns only existing live folders',()=>{
 const s=seed();assert.equal(availableFolder(s,'docs'),'docs');
 for(const id of [null,'missing','report'])assert.equal(availableFolder(s,id),null);
 trashItems(s,['docs']);assert.equal(availableFolder(s,'docs'),null);
});

test('a pending upload survives deletion of its destination by completing at root',()=>{
 const s=seed(),sample={name:'New journey.jpg',kind:'image',size:3200000,asset:'photo-3.svg'};
 const transfer={target:'docs',sample};trashItems(s,['docs']);
 assert.equal(finishSampleUpload(s,transfer),true);
 const uploaded=s.items.find(f=>f.name===sample.name);assert.equal(uploaded.parent,null);
 assert.equal(uploaded.asset,sample.asset);assert.equal(uploaded.deleted,undefined);assert.ok(uploaded.id);
 assert.notEqual(uploaded,sample);assert.equal(sample.parent,undefined,'sample source stays unchanged');
});

test('a pending upload survives a permanently purged destination',()=>{
 const s=seed(),sample={name:'Root fallback.pdf',kind:'pdf',size:2000};
 s.items=s.items.filter(f=>f.id!=='docs');
 assert.equal(finishSampleUpload(s,{target:'docs',sample}),true);
 assert.equal(s.items.find(f=>f.name===sample.name).parent,null);
});

test('pending upload fallback does not create a duplicate already at root',()=>{
 const s=seed(),sample={name:'A JOURNEY.pdf',kind:'pdf',size:2000};
 s.items.push({id:'existing-root',name:'A journey.pdf',kind:'pdf',size:1000,parent:null,modified:new Date().toISOString()});
 trashItems(s,['docs']);const before=snapshot(s);
 assert.equal(finishSampleUpload(s,{target:'docs',sample}),false);assert.equal(snapshot(s),before);
 assert.equal(s.items.filter(f=>!f.deleted&&f.parent===null&&f.name.toLowerCase()==='a journey.pdf').length,1);
});

test('sample upload completes in a valid folder and avoids duplicate completion',()=>{
 const s=seed(),transfer={target:'docs',sample:{name:'New sample.pdf',kind:'pdf',size:2000}};
 assert.equal(finishSampleUpload(s,transfer),true);assert.equal(s.items.find(f=>f.name==='New sample.pdf').parent,'docs');
 const before=snapshot(s);assert.equal(finishSampleUpload(s,transfer),false);assert.equal(snapshot(s),before);
 assert.equal(finishSampleUpload(s,{target:'docs'}),false);assert.equal(snapshot(s),before);
});

test('structurally corrupt persisted item arrays recover a fresh demo',()=>{
 const corruptions=[
  s=>{s.items=[null];},
  s=>{s.items[0].name=123;},
  s=>{s.items[0].name='bad/name';},
  s=>{s.items[0].parent={id:'docs'};},
  s=>{s.items[0].size=-1;},
  s=>{s.items[0].size='2400';},
  s=>{delete s.items[0].modified;},
  s=>{s.items.push({...s.items[0]});}
 ];
 for(const corrupt of corruptions){
  const raw=seed();raw.prefs.theme='light';corrupt(raw);
  const restored=loadState({getItem:()=>JSON.stringify(raw)});
  assert.equal(restored.prefs.theme,'dark');assert.equal(item(restored,'docs').name,'Documents');
  assert.equal(restored.items.length,seed().items.length);
 }
});

test('invalid transfer records recover safely and invalid display preferences normalize',()=>{
 for(const record of [null,{id:'x',name:'bad',size:100,status:'running',progress:101},{id:'x',name:'bad',size:100,status:'unexpected',progress:0}]){
  const raw=seed();raw.transfers.push(record);raw.prefs.theme='light';
  assert.equal(loadState({getItem:()=>JSON.stringify(raw)}).prefs.theme,'dark');
 }
 const raw=seed();raw.prefs.theme='invalid';raw.prefs.accent='invalid';raw.prefs.mappings='bad';raw.activity=[null,{text:'Valid activity',time:'2026-11-28T08:00:00Z'}];
 const restored=loadState({getItem:()=>JSON.stringify(raw)});
 assert.equal(restored.prefs.theme,'dark');assert.equal(restored.prefs.accent,'ocean');assert.deepEqual(restored.prefs.mappings,[]);
 assert.equal(restored.activity.length,1);assert.equal(restored.activity[0].text,'Valid activity');
});
