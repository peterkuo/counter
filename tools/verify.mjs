import './history.test.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { homeFiles } from './home.mjs';
import { offlineHTML } from './offline.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-(?:text|rich)="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const moreAppsRe = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps" aria-label="[^"]+">[^<]*<\/a>/g;
  assert.equal((html.match(moreAppsRe) || []).length, 1);
  assert.doesNotMatch(html.replace(moreAppsRe, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('R042 plain-text author byline and localized Help directory link', () => {
  const page = read('index.html');
  const file = read('offline.html');
  const css = read('style.css');
  for (const doc of [page, file]) {
    assert.match(doc, /<span class="version-line" dir="ltr"><small id="version"><\/small> <small class="byline">by TaiOne<\/small><\/span>/);
    assert.match(doc, /<footer>[\s\S]*?<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps" aria-label="[^"]+">[^<]*<\/a>\s*<\/footer>/);
  }
  assert.match(css, /\.version-line\s*\{[^}]*user-select:\s*text/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne') && t.moreApps.includes('↗'), lang+' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne'), lang+' moreAppsLabel');
  }
});

test('R053 share button at top of Help and R034 bold thematic paragraphs', () => {
  const page = read('index.html');
  const file = read('offline.html');
  for (const doc of [page, file]) {
    assert.match(doc, /<div class="brand">[\s\S]*?\bcounter\b[\s\S]*?<\/div>/);
    assert.match(doc, /<dialog aria-labelledby="guide">[\s\S]*?<\/form>\s*<button id="share" type="button" data-text="share">/);
    assert.match(doc, /data-rich="helpCount"[\s\S]*?data-rich="helpEdit"[\s\S]*?data-rich="helpDevice"/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['share','shareCopied','shareFailed']) assert.ok(t[key]?.trim(), lang+' '+key);
    for (const key of ['helpCount','helpEdit','helpDevice']) {
      assert.match(t[key], /\*\*[^*]+\*\*/, lang+' '+key+' bold');
      assert.equal((t[key].match(/\*\*/g) || []).length % 2, 0, lang+' '+key+' balanced');
    }
  }
});

test('R037 from=webApps list entry uses browser cache and strips internal params', async () => {
  const scope='https://example.org/counter/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  let result;
  events.fetch({request:{url:scope+'?from=webApps&lang=ja',mode:'navigate',method:'GET'},respondWith(p){result=p;}});
  const html = await (await result).text();
  assert.match(html, /window\.__fromWebApps=true/);
  assert.match(html, /__assets=browser.*2$/);
  assert.equal(checks, 1);
  assert.deepEqual(state, {manual:1, browser:2});

  const hint = {dataset:{text:'browserUpdates'}};
  const elements = {update:{hidden:false}, updateStatus:{dataset:{}}, language:{addEventListener(){}}, undo:{hidden:true}};
  const replaced = [];
  const active = {postMessage(msg){ replaced.push('msg:'+msg); }};
  runInNewContext(read('site.js'), {
    window:{__fromWebApps:false},
    document:{documentElement:{lang:'en'}, visibilityState:'visible', getElementById:id=>elements[id], querySelector:q=>q==='[data-text="browserUpdates"]'?hint:{open:false}},
    navigator:{standalone:true, serviceWorker:{controller:null, register:async()=>({}), ready:Promise.resolve({active})}},
    history:{state:null, replaceState(_,__,u){ replaced.push(u); }},
    messages, RELEASE:'v012', count:0, homeNames:{ja:'カウンター'}, URL, URLSearchParams,
    location:{protocol:'https:', href:'https://example.org/counter/?from=webApps&__launch=browser&lang=ja', search:'?from=webApps&__launch=browser&lang=ja'}
  });
  await new Promise(r => setImmediate(r));
  assert.equal(elements.update.hidden, true);
  assert.equal(hint.dataset.text, 'browserUpdates');
  assert.ok(replaced.includes('https://example.org/counter/?lang=ja'));
  assert.ok(replaced.includes('msg:prime-browser'));
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes installed and browser updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [0,1,2]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      undo:{hidden:busy !== 2}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy === 1 ? 1 : 0,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  validateDirectoryNames(names);
});

test('every home screen name matches its cached local manifest and stable launch path', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  const base = JSON.parse(read('manifest.webmanifest'));
  assert.equal(base.name,'Counter');
  assert.equal(base.short_name,base.name);
  for (const [file,contents] of Object.entries(homeFiles())) {
    assert.equal(read(file),contents,'Rebuild with node tools/offline.mjs');
    assert.ok(read('sw.js').includes("'./"+file+"'"),file);
  }
  for (const [lang,label] of Object.entries(names)) {
    const file = lang === 'en' ? 'manifest.webmanifest' : 'manifest-'+lang+'.webmanifest';
    const manifest = JSON.parse(read(file));
    assert.equal(manifest.lang,lang);
    assert.equal(manifest.name,lang === 'en' ? 'Counter' : label);
    assert.equal(manifest.short_name,manifest.name);
    for (const field of ['scope','start_url','display','icons']) assert.deepEqual(manifest[field],base[field]);
  }
});

test('language fallback works with blocked storage before app startup', () => {
  for (const [primary,search,expected] of [
    ['pl-PL','','Counter'],['zh-HK','','計數器'],['en','?lang=ja','カウンター'],['zh-Hans','','计数器']
  ]) {
    const document = {documentElement:{},querySelectorAll:()=>[],getElementById:()=>null};
    runInNewContext(['locales.js','home-names.js','language.js'].map(read).join('\n'),{
      location:{search}, URLSearchParams, navigator:{languages:[primary,'ja']}, document
    });
    assert.equal(document.title,expected);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/counter/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/counter/');
    assert.equal(u.searchParams.get('t'),'counter');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///counter/index.html','http://localhost/counter/',
    'https://example.org/counter/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('R2 design tokens, Open Graph, reduced motion, and error escape hatch', () => {
  const page = read('index.html');
  const file = read('offline.html');
  const css = read('style.css');
  for (const prop of ['og:type','og:title','og:description','og:url','og:image']) {
    assert.match(page, new RegExp(`<meta property="${prop}" content="[^"]+">`), prop);
  }
  for (const token of ['--bg:','--surface:','--ink:','--accent:','--line:','--radius:','--tap-min:44px']) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\s*\{[\s\S]*?animation-duration:\s*0\.01ms !important/);
  assert.match(css, /#shareStatus\s*\{[^}]*position:\s*fixed/);
  for (const doc of [page, file]) {
    assert.match(doc, /id="appError"[^>]*role="alert"/);
    assert.match(doc, /id="reloadApp"/);
    assert.match(doc, /id="resetSettings"/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['appError','reloadApp','resetSettings']) assert.ok(t[key]?.trim(), lang+' '+key);
  }
});

test('R2 schemaVersion migration, corrupt JSON fallback, and error escape reset', () => {
  const makeNode = () => {
    const node = {
      hidden: true, textContent: '', value: '', dataset: {}, options: [{ text: '' }],
      children: [], listeners: {},
      get childElementCount() { return this.children.length; },
      get lastElementChild() { return this.children[this.children.length - 1] || null; },
      style: { setProperty(){}, removeProperty(){} },
      classList: { toggle(){}, add(){}, remove(){}, contains:()=>false },
      setAttribute(){}, removeAttribute(){},
      addEventListener(type, fn){ (this.listeners[type] ||= []).push(fn); },
      prepend(...items){ this.children.unshift(...items); },
      append(...items){ this.children.push(...items); },
      replaceChildren(...items){ this.children = [...items]; },
      querySelector:()=>null, querySelectorAll:()=>[],
      add(opt){ this.options.push(opt); }
    };
    return node;
  };
  function boot(initial, throwWrite = false) {
    const store = new Map(Object.entries(initial));
    const nodes = {};
    const winListeners = {};
    const get = id => (nodes[id] ||= makeNode());
    const localStorage = {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => { if (throwWrite) throw Error('quota'); store.set(k, v); },
      removeItem: k => { store.delete(k); }
    };
    const ctx = {
      RELEASE: 'v013', messages, choice: null, storageKey: 'webCounter.language',
      updateLanguage: () => 'en', matchLanguage: () => null,
      document: {
        documentElement: { lang: 'en' }, title: 'Counter',
        getElementById: get, querySelector: () => get('dialog'), querySelectorAll: () => [],
        addEventListener(){}, createElement: makeNode, createElementNS: () => makeNode(), createTextNode: () => ({})
      },
      window: { addEventListener(type, fn){ (winListeners[type] ||= []).push(fn); } },
      localStorage, location: { protocol: 'https:', origin: 'https://example.org', pathname: '/', href: 'https://example.org/', search: '', assign(){} },
      history: { replaceState(){} }, navigator: {}, Option: class { constructor(text, value){ this.text=text; this.value=value; } },
      matchMedia: () => ({ matches: true }),
      setTimeout: () => 0, clearTimeout(){}, cancelAnimationFrame(){}, requestAnimationFrame: fn => fn(),
      URL, Number, String, JSON, Array, Object, Error
    };
    runInNewContext(read('app.js'), ctx);
    return { store, nodes, winListeners };
  }
  const corrupt = boot({ 'webCounter.count': '42', 'webCounter.sound': 'true', 'webCounter.meta': '{broken json' });
  assert.equal(corrupt.nodes.value.textContent, 42);
  assert.equal(corrupt.nodes.warning?.hidden ?? true, true);
  assert.deepEqual(JSON.parse(corrupt.store.get('webCounter.meta')), { schemaVersion: 1, count: 42, sound: true });
  for (const fn of corrupt.winListeners.error || []) fn({ message: 'unexpected runtime error' });
  assert.equal(corrupt.nodes.appError.hidden, false);
  for (const fn of corrupt.nodes.resetSettings.listeners.click || []) fn();
  assert.equal(corrupt.nodes.appError.hidden, true);
  assert.equal(corrupt.nodes.value.textContent, 0);
  assert.equal(corrupt.store.has('webCounter.meta'), false);

  const migrated = boot({ 'webCounter.count': '7' });
  assert.equal(migrated.nodes.value.textContent, 7);
  assert.deepEqual(JSON.parse(migrated.store.get('webCounter.meta')), { schemaVersion: 1, count: 7, sound: false });

  const blocked = boot({ 'webCounter.count': '5' }, true);
  assert.equal(blocked.nodes.value.textContent, 5);
  assert.equal(blocked.nodes.warning.hidden, false);
});

test('v014 disabled press-feedback lock, wide #undo, keyboard -1/+1, distinct tones, and clean Help', () => {
  const css = read('style.css');
  const page = read('index.html');
  const site = read('site.js');
  assert.match(css, /\.key:not\(\.miss\):not\(\[aria-disabled=true\]\):active span/);
  assert.match(css, /#add:not\(\.miss\):not\(\[aria-disabled=true\]\):active span/);
  assert.match(css, /#subtract\[aria-disabled=true\] span,#reset\[aria-disabled=true\] span/);
  assert.match(css, /#undo\s*\{[^}]*inset:\s*0 45% 0 0/);
  assert.match(css, /@media \(hover:none\) and \(pointer:coarse\)\s*\{\s*#offline small\s*\{\s*display:none\s*\}\s*\}/);
  assert.match(page, /<details id="installGuide">\s*<summary data-text="installTitle">/);
  assert.doesNotMatch(site, /· GoatCounter/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.installTitle?.trim(), lang + ' installTitle');
  }

  // Verify keyboard -1/+1 shortcuts and distinct sound profiles in app.js
  const docListeners = {};
  const tones = [];
  const makeNode = () => ({
    hidden: true, textContent: '', value: '', dataset: {}, options: [{ text: '' }],
    children: [], listeners: {},
    get childElementCount() { return this.children.length; },
    get lastElementChild() { return this.children[this.children.length - 1] || null; },
    style: { setProperty(){}, removeProperty(){} },
    classList: { toggle(){}, add(){}, remove(){}, contains:()=>false },
    setAttribute(){}, removeAttribute(){},
    addEventListener(type, fn){ (this.listeners[type] ||= []).push(fn); },
    prepend(...items){ this.children.unshift(...items); },
    append(...items){ this.children.push(...items); },
    replaceChildren(...items){ this.children = [...items]; },
    querySelector:()=>null, querySelectorAll:()=>[],
    add(opt){ this.options.push(opt); }
  });
  const nodes = {};
  const get = id => (nodes[id] ||= makeNode());
  const FakeAudio = class {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() {
      return {
        type: '',
        frequency: { setValueAtTime(hz){ tones.push(hz); }, exponentialRampToValueAtTime(){} },
        connect(dest){ return dest; }, start(){}, stop(){}
      };
    }
    createGain() { return { gain: { setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){ return {}; } }; }
  };
  const store = new Map([['webCounter.count', '2'], ['webCounter.sound', 'true']]);
  runInNewContext(read('app.js'), {
    RELEASE: 'v014', messages, choice: null, storageKey: 'webCounter.language',
    updateLanguage: () => 'en', matchLanguage: () => null,
    document: {
      documentElement: { lang: 'en' }, title: 'Counter',
      getElementById: get, querySelector: () => get('dialog'), querySelectorAll: () => [],
      addEventListener(type, fn){ (docListeners[type] ||= []).push(fn); },
      createElement: makeNode, createElementNS: () => makeNode(), createTextNode: () => ({})
    },
    window: { addEventListener(){}, AudioContext: FakeAudio },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    location: { protocol: 'https:', origin: 'https://example.org', pathname: '/', href: 'https://example.org/', search: '', assign(){} },
    history: { replaceState(){} }, navigator: {}, Option: class { constructor(text, value){ this.text=text; this.value=value; } },
    matchMedia: () => ({ matches: true }),
    setTimeout: () => 0, clearTimeout(){}, cancelAnimationFrame(){}, requestAnimationFrame: fn => fn(),
    URL, Number, String, JSON, Array, Object, Error
  });
  const fireKey = (key, extra = {}) => {
    let prevented = false;
    for (const fn of docListeners.keydown || []) {
      fn({ key, repeat: false, defaultPrevented: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: null, preventDefault(){ prevented = true; }, ...extra });
    }
    return prevented;
  };
  assert.equal(nodes.value.textContent, 2);
  assert.equal(fireKey('ArrowUp'), true);
  assert.equal(nodes.value.textContent, 3);
  assert.deepEqual(tones.slice(-2), [870, 510]);
  assert.equal(fireKey('-'), true);
  assert.equal(nodes.value.textContent, 2);
  assert.deepEqual(tones.slice(-2), [560, 340]);
  assert.equal(fireKey('ArrowDown'), true);
  assert.equal(nodes.value.textContent, 1);
  assert.equal(fireKey('Backspace'), true);
  assert.equal(nodes.value.textContent, 0);
  // Repeat key should be ignored
  assert.equal(fireKey('+', { shiftKey: true, repeat: true }), true);
  assert.equal(nodes.value.textContent, 0);
  assert.equal(fireKey('+', { shiftKey: true }), true);
  assert.equal(nodes.value.textContent, 1);
});
