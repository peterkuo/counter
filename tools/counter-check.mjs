// Optional browser regression tests. The app itself has no package dependencies.
import {createRequire} from 'node:module';
import {mkdtempSync, readFileSync, rmSync, rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const {chromium} = createRequire(import.meta.url)('playwright');
const url = process.argv[2] || 'http://127.0.0.1:4173/';
if (new URL(url).hostname !== '127.0.0.1') throw Error('Use a loopback preview');
const browser = await chromium.launch({channel:process.env.COUNTER_BROWSER || 'msedge'});
try {
  const ctx = await browser.newContext({hasTouch:true,locale:'zh-TW',viewport:{width:390,height:844}});
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  await p.goto(url);
  const expectedNames = {...JSON.parse(readFileSync('tools/directory-names.json','utf8')), en:'Counter'};
  const cdp = await ctx.newCDPSession(p);
  async function checkName(code) {
    const name = expectedNames[code];
    assert.equal(await p.title(),name);
    assert.equal(await p.getAttribute('html','lang'),code);
    for (const key of ['apple-mobile-web-app-title','application-name']) {
      assert.equal(await p.getAttribute('meta[name="'+key+'"]','content'),name);
    }
    const parsed = await cdp.send('Page.getAppManifest');
    const path = code === 'en' ? 'manifest.webmanifest' : 'manifest-'+code+'.webmanifest';
    assert.equal(parsed.url,new URL(path,url).href);
    assert.ok(parsed.data,JSON.stringify(parsed.errors));
    const manifest = JSON.parse(parsed.data);
    assert.equal(manifest.lang,code);
    assert.equal(manifest.name,name);
    assert.equal(manifest.short_name,name);
    assert.equal(new URL(manifest.start_url,parsed.url).href,url);
  }
  await checkName('zh-TW');
  const verify = async n => assert.equal(await p.textContent('#value'),String(n));
  const set = async n => {
    await p.tap('#display');
    await p.fill('#number',String(n));
    await p.click('button[type=submit]');
  };
  const bounds = async () => p.evaluate(() => ['add','subtract','reset','display'].map(id =>
    document.getElementById(id).getBoundingClientRect().toJSON()));
  await verify(0);
  // Hit the four shoulder areas as well as the center, leaving a grip margin outside.
  for (const [width,height] of [[375,667],[390,844],[430,932],[844,390],[768,1024],[1024,768]]) {
    await p.setViewportSize({width,height});
    const [plate,minus,reset,display] = await bounds();
    const portrait = height > width;
    assert.ok(plate.width > width * (portrait ? .74 : .36));
    assert.ok(plate.height > height * .35);
    assert.ok(plate.left >= 14 && width - plate.right >= 14 && height - plate.bottom >= 18);
    assert.ok(reset.right < minus.left && minus.width > reset.width);
    assert.ok((portrait ? minus.bottom < plate.top : minus.right < plate.left) && display.bottom < minus.top);
    let n = 0;
    for (const [x,y] of [[.12,.12],[.88,.88],[.12,.88],[.88,.12],[.5,.5]]) {
      await p.touchscreen.tap(plate.left+plate.width*x,plate.top+plate.height*y);
      await verify(++n);
    }
    await p.touchscreen.tap(plate.left-8,plate.top+plate.height/2);
    await verify(n);
    await p.touchscreen.tap(plate.right+8,plate.top+plate.height/2);
    await verify(n);
    await p.touchscreen.tap(plate.left+plate.width/2,plate.top+plate.height/2);
    await verify(++n);
    await p.tap('#subtract');
    await verify(n-1);
    assert.deepEqual(await bounds(),[plate,minus,reset,display]);
    await set(0);
  }
  await p.setViewportSize({width:390,height:844});
  await p.locator('#display').blur();
  console.log('OK plate edges, grip margin and correction at six sizes');
  await p.keyboard.press('Space');
  await verify(1);
  await p.tap('#subtract');
  await p.tap('#subtract',{force:true});
  await verify(0);
  await p.tap('#add');
  await verify(1);
  await p.click('#add',{delay:450});
  await verify(2);
  await set('９９９９');
  const initial = await bounds();
  await p.tap('#add');
  await verify(10000);
  assert.deepEqual(await bounds(),initial);
  await p.tap('#subtract');
  await verify(9999);
  await set(99);
  await p.evaluate(() => {
    const add = document.getElementById('add');
    for (let i=0;i<101;i++) add.click();
  });
  await verify(200);
  await p.waitForTimeout(180);
  assert.equal(await p.locator('#drums svg').count(),4);
  assert.deepEqual(await bounds(),initial);
  await set(999999);
  await p.tap('#add',{force:true});
  await verify(999999);
  for (const bad of ['1000000','-1','1.2','']) {
    await set(bad);
    assert.equal(await p.getAttribute('#number','aria-invalid'),'true');
    await p.click('#cancel');
    await verify(999999);
  }
  await set('٠٤٢');
  await verify(42);
  await p.tap('#sound');
  await p.reload();
  await verify(42);
  assert.equal(await p.getAttribute('#sound','aria-pressed'),'true');
  await p.tap('#sound');
  await p.tap('#reset');
  await verify(42);
  const r = await p.locator('#reset').boundingBox();
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
  await p.mouse.down();
  await p.mouse.move(r.x-10,r.y);
  await p.waitForTimeout(1050);
  await p.mouse.up();
  await verify(42);
  await p.click('#reset',{delay:1100});
  await verify(0);
  assert.deepEqual(await bounds(),initial);
  await p.tap('#undo');
  await verify(42);
  await p.locator('#reset').focus();
  await p.keyboard.down('Enter');
  await p.waitForTimeout(1100);
  await p.keyboard.up('Enter');
  await verify(0);
  await p.tap('#add');
  assert.equal(await p.isVisible('#undo'),false);
  await verify(1);
  console.log('OK counting, carry, rapid taps, entry, audio preference, reset and undo');

  assert.equal(await p.getAttribute('html','lang'),'zh-TW');
  await p.selectOption('#language','ja');
  await p.reload();
  assert.equal(await p.getAttribute('html','lang'),'ja');
  await checkName('ja');
  await p.goto(url+'?lang=ar');
  await checkName('ar');
  assert.equal(await p.getAttribute('html','dir'),'rtl');
  await p.goto(url);
  assert.equal(await p.getAttribute('html','lang'),'ja');
  await p.selectOption('#language','auto');
  assert.equal(await p.getAttribute('html','lang'),'zh-TW');

  const languages = await p.locator('#language option').evaluateAll(options => options.map(o => o.value).slice(1));
  for (const lang of languages) {
    await p.selectOption('#language',lang);
    await checkName(lang);
    await verify(1);
  }
  await p.selectOption('#language','auto');
  await checkName('zh-TW');
  console.log('OK 18 active browser manifests, Apple titles and stable count');
  const sizes = [
    [320,568],[568,320],[390,844],[844,390],[360,800],[800,360],[768,1024],[1024,768],
    [800,1280],[1280,800],[480,640],[640,480],[700,700],[375,500],[1366,768],[320,480]
  ];
  for (const [width,height] of sizes) {
    await p.setViewportSize({width,height});
    const issues = await p.evaluate(langs => {
      const problems = [];
      const box = id => document.querySelector(id).getBoundingClientRect();
      const select = document.querySelector('#language');
      for (const lang of langs) {
        select.value = lang;
        select.dispatchEvent(new Event('change'));
        for (const id of ['#display','#reset','#subtract','#add','#help','#sound','.brand','#reset b']) {
          const {left,top,right,bottom,height} = box(id);
          if (left < 0 || top < 0 || bottom > innerHeight + .1 || right > innerWidth + .1 || height < 1 ||
              (id === '#reset b' && (top < box('#reset').top || bottom > box('#reset').bottom))) {
            problems.push([id,lang,'outside',left,top,right,bottom]);
          }
        }
        const reset = box('#reset'), add = box('#add'), header = box('header');
        if (box('#display').top < header.bottom-1 || add.top < header.bottom-1 ||
            (reset.right > add.left && reset.bottom > add.top)) problems.push([lang,'overlap']);
        if (document.documentElement.scrollWidth > innerWidth ||
            document.documentElement.scrollHeight > innerHeight+1) problems.push([lang,'overflow']);
      }
      return problems;
    },languages);
    assert.deepEqual(issues,[],width+'×'+height+' '+JSON.stringify(issues[0]));
  }
  console.log('OK 16 layouts × '+languages.length+' languages, automatic and direct selection');
  await p.setViewportSize({width:390,height:844});
  await p.selectOption('#language','zh-TW');
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.tap('#help');
  await p.click('#update');
  await p.waitForFunction(() => !document.querySelector('#update').disabled);
  assert.equal(await p.textContent('#updateStatus'),'已是最新版。');
  await p.tap('#close');
  await ctx.setOffline(true);
  await p.reload();
  for (const lang of languages) {
    await p.selectOption('#language',lang);
    await checkName(lang);
  }
  await p.selectOption('#language','zh-TW');
  console.log('OK 18 cached manifests while offline');
  await verify(1);
  await p.tap('#add');
  await verify(2);
  const clean = await browser.newContext({offline:true});
  const file = await clean.newPage();
  const requests = [];
  file.on('request', req => { if (!req.url().startsWith('file:')) requests.push(req.url()); });
  const dir = mkdtempSync(join(tmpdir(),'webCounter-'));
  const target = join(dir,'webCounter.html');
  try {
    for (const key of ['Control+s','Meta+s','link']) {
      if (key === 'link') await p.tap('#help');
      const downloading = p.waitForEvent('download');
      if (key === 'link') await p.click('#offline');
      else await p.keyboard.press(key);
      const download = await downloading;
      await download.saveAs(target);
      assert.deepEqual(readFileSync(target),readFileSync('offline.html'));
    }
    await file.goto(pathToFileURL(target).href);
    assert.equal(await file.textContent('#value'),'0');
    await file.click('#add');
    await file.selectOption('#language','de');
    await file.reload();
    assert.equal(await file.textContent('#value'),'1');
    assert.equal(await file.getAttribute('html','lang'),'de');
    assert.equal(await file.title(),expectedNames.de);
    assert.equal(await file.locator('link[rel=manifest]').count(),0);
    assert.deepEqual(requests,[]);
  } finally {
    await clean.close();
    rmSync(target,{force:true});
    rmdirSync(dir);
  }
  assert.deepEqual(errors,[]);
  console.log('OK manual update check, cached restart, three downloads, isolated offline file');
} finally {
  await browser.close();
}
