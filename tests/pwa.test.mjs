import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dist=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const source=await fs.readFile(path.join(dist,'sw.js'),'utf8');
const manifest=JSON.parse(await fs.readFile(path.join(dist,'manifest.webmanifest'),'utf8'));

// This harness runs the shipped worker with in-memory caches and an explicitly
// mocked network. It performs no HTTP requests and contacts no Pi endpoint.
function worker(scope='/'){
 const location=new URL(`https://picloud.example${scope}sw.js`);
 const handlers=new Map(),buckets=new Map(),calls={network:[],deleted:[],waiting:0,claimed:0};
 const key=request=>new URL(typeof request==='string'?request:request.url,location).href;
 let offline=false,failPrecache=false;
 const caches={
  async open(name){
   if(!buckets.has(name))buckets.set(name,new Map());
   const bucket=buckets.get(name);
   return {
    async addAll(requests){
     if(failPrecache)throw Error('Mock missing asset');
     const entries=[];
     for(const request of requests){
      const url=new URL(request,location),relative=url.pathname.slice(scope.length)||'index.html';
      const actual=path.resolve(dist,decodeURIComponent(relative));
      assert.ok(actual.startsWith(dist+path.sep)||actual===path.join(dist,'index.html'),'precache path stays inside dist');
      const bytes=await fs.readFile(actual);
      entries.push([url.href,{url:url.href,body:bytes.toString(),source:'precache'}]);
     }
     entries.forEach(([url,response])=>bucket.set(url,response));
    },
    async match(request){return bucket.get(key(request));}
   };
  },
  async keys(){return [...buckets.keys()];},
  async delete(name){calls.deleted.push(name);return buckets.delete(name);},
  async match(request){for(const bucket of buckets.values()){const match=bucket.get(key(request));if(match)return match;}}
 };
 const self={location,clients:{async claim(){calls.claimed++;}},addEventListener(type,fn){handlers.set(type,fn);},async skipWaiting(){calls.waiting++;}};
 const context=vm.createContext({self,caches,URL,Set,Promise,Array,fetch:async request=>{calls.network.push(key(request));if(offline)throw Error('Mock offline');return {url:key(request),body:'network response',source:'network'};}});
 vm.runInContext(source,context,{filename:'sw.js'});
 return {
  calls,buckets,location,caches,
  setOffline(value=true){offline=value;},
  failPrecache(){failPrecache=true;},
  async lifecycle(type){let pending;handlers.get(type)({waitUntil(promise){pending=promise;}});await pending;},
  async request(relative,options={}){
   const request={url:new URL(relative,location).href,method:'GET',mode:'cors',...options};let response;
   handlers.get('fetch')({request,respondWith(promise){response=promise;}});
   return {handled:response!==undefined,response:await response};
  }
 };
}

test('manifest and actual icon dimensions support install at root or in a project directory',async()=>{
 assert.equal(manifest.name,'PiCloud');assert.equal(manifest.display,'standalone');
 for(const scope of ['/','/project/']){
  const url=new URL(`https://picloud.example${scope}manifest.webmanifest`);
  assert.equal(new URL(manifest.start_url,url).pathname,scope);
  assert.equal(new URL(manifest.scope,url).pathname,scope);
  assert.equal(new URL(manifest.id,url).pathname,scope);
  for(const icon of manifest.icons)assert.ok(new URL(icon.src,url).pathname.startsWith(scope+'assets/'));
 }
 for(const size of [192,512]){
  const icon=manifest.icons.find(x=>x.sizes===`${size}x${size}`);assert.ok(icon,`${size}px icon declared`);
  const bytes=await fs.readFile(path.join(dist,icon.src));assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }
 const html=await fs.readFile(path.join(dist,'index.html'),'utf8');
 const apple=html.match(/rel="apple-touch-icon"\s+href="([^"]+)"/);assert.ok(apple);
 const appleBytes=await fs.readFile(path.join(dist,apple[1]));assert.equal(appleBytes.readUInt32BE(16),180);assert.equal(appleBytes.readUInt32BE(20),180);
 assert.match(html,/viewport-fit=cover/);assert.match(html,/type="module"\s+src="\.\/app\.mjs"/);
});

for(const scope of ['/','/project/']){
 test(`precache succeeds with every shipped shell asset at ${scope}`,async()=>{
  const w=worker(scope);await w.lifecycle('install');assert.equal(w.calls.waiting,1);
  assert.equal(w.buckets.size,1);const cache=[...w.buckets.values()][0];
  for(const file of ['','index.html','app.mjs','model.mjs','operations.mjs','styles.css','manifest.webmanifest',...Array.from({length:6},(_,i)=>`assets/photo-${i+1}.svg`),...manifest.icons.map(i=>i.src.replace(/^\.\//,'')),'assets/apple-touch-icon.png']){
   assert.ok(cache.has(`https://picloud.example${scope}${file}`),`${file||'root shell'} is precached`);
  }
  assert.equal(w.calls.network.length,0,'harness never invokes real fetch');
 });

 test(`offline navigation returns the complete cached entry page at ${scope}`,async()=>{
  const w=worker(scope);await w.lifecycle('install');w.setOffline();
  const result=await w.request(`${scope}?source=homescreen`,{mode:'navigate'});
  assert.equal(result.handled,true);assert.equal(result.response.source,'precache');
  assert.equal(result.response.url,`https://picloud.example${scope}index.html`);
  assert.match(result.response.body,/<script type="module" src="\.\/app\.mjs"><\/script>/);
 });

 test(`online navigation uses the network and cached assets remain available offline at ${scope}`,async()=>{
  const w=worker(scope);await w.lifecycle('install');
  const online=await w.request(scope,{mode:'navigate'});assert.equal(online.response.source,'network');
  const networkBefore=w.calls.network.length;w.setOffline();
  const asset=await w.request(`${scope}app.mjs`);assert.equal(asset.handled,true);assert.equal(asset.response.source,'precache');
  assert.equal(w.calls.network.length,networkBefore,'preloaded assets do not require a network request');
 });

 test(`worker ignores Pi URLs, external URLs, non-GET and unlisted resources at ${scope}`,async()=>{
  const w=worker(scope);await w.lifecycle('install');w.setOffline();
  for(const [url,options] of [
   ['http://192.168.1.100/api/upload',{}],
   ['http://192.168.1.100/dashboard',{mode:'navigate'}],
   ['https://other.example/app.mjs',{}],
   [`${scope}api/ping`,{}],
   [`${scope}personal-photo.jpg`,{}],
   [`${scope}app.mjs`,{method:'POST'}],
   ...(scope==='/'?[]:[['/project-other/app.mjs',{}],['/app.mjs',{}]])
  ])assert.equal((await w.request(url,options)).handled,false,url);
  assert.equal(w.calls.network.length,0,'ignored requests are not sent by the worker');
 });

 test(`activation removes only older caches belonging to ${scope}`,async()=>{
  const w=worker(scope);await w.lifecycle('install');const current=[...w.buckets.keys()][0];
  const old=`picloud-shell-${scope}-old`,otherScope=scope==='/'?'/project/':'/';
  const keep=[`picloud-shell-${otherScope}-old`,'unrelated-app-v1','photos-personal'];
  w.buckets.set(old,new Map());keep.forEach(name=>w.buckets.set(name,new Map()));
  await w.lifecycle('activate');assert.deepEqual(w.calls.deleted,[old]);
  assert.ok(w.buckets.has(current));keep.forEach(name=>assert.ok(w.buckets.has(name),name));assert.equal(w.calls.claimed,1);
 });
}

test('a missing precache asset fails installation instead of claiming a complete offline shell',async()=>{
 const w=worker('/project/');w.failPrecache();
 await assert.rejects(w.lifecycle('install'),/Mock missing asset/);assert.equal(w.calls.waiting,0);
});
