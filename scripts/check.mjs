import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const base=fileURLToPath(new URL('../',import.meta.url));
const dist=path.join(base,'dist');
const fail=m=>{throw new Error(m);};
for(const f of ['app.mjs','model.mjs','operations.mjs','sw.js']){
 const r=spawnSync(process.execPath,['--check',path.join(dist,f)],{encoding:'utf8'});if(r.status!==0)fail(r.stderr||`${f}: syntax error`);
}
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
if(!html.includes('viewport-fit=cover')||!html.includes('type="module"'))fail('Missing viewport or application module');
for(const m of html.matchAll(/(?:href|src)="(\.\/[^"#]+)"/g))if(!fs.existsSync(path.resolve(dist,m[1])))fail('Missing referenced asset '+m[1]);
const manifest=JSON.parse(fs.readFileSync(path.join(dist,'manifest.webmanifest'),'utf8'));
if(manifest.name!=='PiCloud'||manifest.display!=='standalone'||manifest.start_url!=='./'||manifest.scope!=='./')fail('PWA metadata mismatch');
const app=fs.readFileSync(path.join(dist,'app.mjs'),'utf8');
if(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|type=["']file["']/.test(app))fail('Unexpected real network or personal file access in demo');
const t=spawnSync(process.execPath,['--test',...fs.readdirSync(path.join(base,'tests')).filter(x=>x.endsWith('.test.mjs')).map(x=>path.join(base,'tests',x))],{encoding:'utf8'});
process.stdout.write(t.stdout);process.stderr.write(t.stderr);if(t.status!==0)process.exit(t.status||1);
console.log('PiCloud source, asset references, PWA metadata, and local-only behavior checks passed.');
