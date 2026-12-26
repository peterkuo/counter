'use strict';

const el = id => document.getElementById(id);
const language = el('language');
const dialog = document.querySelector('dialog');
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function renderRich(node, text) {
  node.replaceChildren();
  for (const [i, part] of text.split('**').entries()) {
    if (!part) continue;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = part;
      node.append(strong);
    } else {
      node.append(document.createTextNode(part));
    }
  }
}

function createShareIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const [cx, cy] of [[18, 5], [6, 12], [18, 19]]) {
    const circle = document.createElementNS(svg.namespaceURI, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', '2.4');
    svg.append(circle);
  }
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', 'm8.2 10.8 7.6-4.5M8.2 13.2l7.6 4.5');
  svg.append(path);
  return svg;
}

function translate() {
  const code = updateLanguage();
  const t = messages[code];
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','close','sound','reset']) el(id).setAttribute('aria-label',t[id]);
  el('moreApps')?.setAttribute('aria-label',t.moreAppsLabel);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-rich]')) renderRich(node, t[node.dataset.rich]);
  const shareBtn = el('share');
  if (shareBtn && !shareBtn.querySelector('svg')) shareBtn.prepend(createShareIcon());
  paint();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('help').onclick = () => { stopHold(); dialog.showModal(); };
const shareStatus = el('shareStatus');
let shareTimer, shareClearTimer;
function showShareStatus(key) {
  clearTimeout(shareTimer);
  clearTimeout(shareClearTimer);
  shareStatus.dataset.text = key;
  shareStatus.textContent = messages[document.documentElement.lang][key];
  void shareStatus.offsetWidth;
  shareStatus.classList.add('show');
  shareTimer = setTimeout(() => {
    shareStatus.classList.remove('show');
    shareClearTimer = setTimeout(() => {
      delete shareStatus.dataset.text;
      shareStatus.textContent = '';
    }, 220);
  }, 1800);
}
el('share').onclick = async () => {
  const shareUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/counter/'
    : location.origin + location.pathname;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url: shareUrl });
      return;
    }
  } catch (error) {
    if (error?.name === 'AbortError') return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      showShareStatus('shareCopied');
      return;
    }
  } catch {}
  try {
    const box = document.createElement('textarea');
    box.value = shareUrl;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;opacity:0';
    dialog.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    showShareStatus(ok ? 'shareCopied' : 'shareFailed');
  } catch {
    showShareStatus('shareFailed');
  }
};

const limit = 999999;
const display = el('display');
const drums = el('drums');
const reset = el('reset');
const editor = el('editor');

// A software keyboard can shrink the visible area without resizing the page.
if (window.visualViewport) {
  const view = window.visualViewport;
  const panel = editor;
  let frame;
  function fitPanel() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const raised = panel.open && view.scale === 1 && view.height < innerHeight - 1;
      panel.classList.toggle('above-keyboard', raised);
      if (!raised) {
        panel.style.removeProperty('--visible-top');
        panel.style.removeProperty('--visible-height');
        return;
      }
      panel.style.setProperty('--visible-top', view.offsetTop + 'px');
      panel.style.setProperty('--visible-height', view.height + 'px');
      // Scroll only the dialog. Leave it free to scroll by hand afterwards.
      const field = document.activeElement;
      if (!panel.contains(field) || !field.matches('input')) return;
      const bounds = panel.getBoundingClientRect();
      const area = field.getBoundingClientRect();
      if (area.top < bounds.top + 6) panel.scrollTop += area.top - bounds.top - 6;
      else if (area.bottom > bounds.bottom - 6) panel.scrollTop += area.bottom - bounds.bottom + 6;
    });
  }
  panel.addEventListener('focusin', fitPanel);
  panel.addEventListener('submit', fitPanel);
  panel.addEventListener('close', fitPanel);
  view.addEventListener('resize', fitPanel);
  view.addEventListener('scroll', () => {
    if (panel.classList.contains('above-keyboard')) panel.style.setProperty('--visible-top', view.offsetTop + 'px');
  });
}

const number = el('number');
let count = 0;
let sound = false;
let undoCount = null;
let undoTimer;
let hold;
let audio;
const SCHEMA_VERSION = 1;
const keys = {count:'webCounter.count', sound:'webCounter.sound', meta:'webCounter.meta'};
function readSavedState() {
  let legacyCount = 0;
  let legacySound = false;
  let hasLegacy = false;
  let storageOk = true;
  try {
    const rawCount = localStorage.getItem(keys.count);
    const rawSound = localStorage.getItem(keys.sound);
    if (rawCount !== null) {
      const parsedCount = Number(rawCount);
      if (Number.isInteger(parsedCount) && parsedCount >= 0 && parsedCount <= limit) {
        legacyCount = parsedCount;
        hasLegacy = true;
      }
    }
    if (rawSound !== null) {
      legacySound = rawSound === 'true';
      hasLegacy = true;
    }
  } catch { storageOk = false; }

  let resolvedCount = legacyCount;
  let resolvedSound = legacySound;
  let needMetaWrite = false;
  if (storageOk) {
    try {
      const rawMeta = localStorage.getItem(keys.meta);
      if (rawMeta) {
        const meta = JSON.parse(rawMeta);
        if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
          const validCount = Number.isInteger(meta.count) && meta.count >= 0 && meta.count <= limit;
          const validSound = typeof meta.sound === 'boolean';
          if (validCount && validSound && meta.schemaVersion === SCHEMA_VERSION) {
            resolvedCount = meta.count;
            resolvedSound = meta.sound;
          } else {
            if (validCount) resolvedCount = meta.count;
            if (validSound) resolvedSound = meta.sound;
            needMetaWrite = true;
          }
        } else {
          needMetaWrite = true;
        }
      } else if (hasLegacy) {
        needMetaWrite = true;
      }
    } catch {
      needMetaWrite = true;
    }
  }
  if (!storageOk) {
    el('warning').hidden = false;
  } else if (needMetaWrite) {
    try {
      localStorage.setItem(keys.meta, JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        count: resolvedCount,
        sound: resolvedSound
      }));
    } catch { el('warning').hidden = false; }
  }
  return { count: resolvedCount, sound: resolvedSound };
}
const initialState = readSavedState();
count = initialState.count;
sound = initialState.sound;

function save(key, value) {
  try {
    localStorage.setItem(keys[key], String(value));
    localStorage.setItem(keys.meta, JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      count,
      sound
    }));
  } catch { el('warning').hidden = false; }
}

// Original strokes on a 60 × 96 grid keep the wheels identical across platforms.
const glyphs = [
  'M30 9Q10 9 10 31V65Q10 87 30 87T50 65V31Q50 9 30 9Z',
  'M14 23 33 10V92',
  'M11 30C11 2 50 2 50 28Q50 38 38 50L10 82V86H51',
  'M11 25C14 2 50 4 49 27Q49 46 30 46H27Q51 44 51 67C51 93 13 94 9 70',
  'M42 92V10H39L7 62H54',
  'M48 10H15L12 45Q19 38 31 38Q51 38 51 62Q51 87 30 87Q13 87 10 71',
  'M48 22Q44 9 31 9Q10 9 10 41V64Q10 87 30 87Q50 87 50 63Q50 41 31 41Q10 41 10 63',
  'M9 10H50V14Q26 49 22 92',
  'M30 46C6 46 6 9 30 9S54 46 30 46C3 46 3 87 30 87S57 46 30 46Z',
  'M12 74Q16 87 29 87Q50 87 50 55V32Q50 9 30 9Q10 9 10 33Q10 55 29 55Q50 55 50 33'
];
function paint(direction = 0) {
  const text = String(count).padStart(4,'0');
  if (drums.childElementCount !== text.length) {
    drums.replaceChildren(...Array.from(text, () => document.createElement('span')));
    direction = 0;
  }
  for (const [index, wheel] of Array.from(drums.children).entries()) {
    const digit = text[index];
    if (digit === wheel.dataset.digit) continue;
    const previous = wheel.lastElementChild;
    wheel.dataset.digit = digit;
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 60 96');
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',glyphs[digit]);
    svg.append(path);
    wheel.replaceChildren(svg);
    if (!direction || !svg.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
    wheel.prepend(previous);
    const offset = direction * wheel.clientHeight;
    const move = (node,from,to) => node.animate(
      [from,to].map(y => ({transform:'translateY('+y+'px)'})),
      {duration:115, easing:'cubic-bezier(.2,.65,.32,1)', fill:'forwards'});
    move(previous,0,-offset).onfinish = () => previous.remove();
    move(svg,offset,0);
  }
  el('value').textContent = count;
  display.setAttribute('aria-label',messages[document.documentElement.lang].edit + ' · ' + count);
  el('subtract').setAttribute('aria-disabled',count === 0);
  el('add').setAttribute('aria-disabled',count === limit);
  reset.setAttribute('aria-disabled',count === 0);
  el('sound').setAttribute('aria-pressed',sound);
}

const soundProfiles = {
  up: [[0,870,.17],[.022,510,.11]],
  down: [[0,560,.16],[.022,340,.11]],
  reset: [[0,420,.14],[.055,300,.12]]
};
function feedback(vibrate = true, tone = 'up') {
  if (vibrate) { try { navigator.vibrate?.(12); } catch {} }
  if (!sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(audioFailure);
    // Two short, damped strikes from the button and the detent, pitched by action.
    for (const [delay,hz,level] of soundProfiles[tone] || soundProfiles.up) {
      const start = audio.currentTime + delay;
      const oscillator = audio.createOscillator();
      const amp = audio.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(hz,start);
      oscillator.frequency.exponentialRampToValueAtTime(hz*.55,start+.022);
      amp.gain.setValueAtTime(level,start);
      amp.gain.exponentialRampToValueAtTime(.0001,start+.032);
      oscillator.connect(amp).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start+.04);
    }
  } catch { audioFailure(); }
}
function audioFailure() {
  sound = false;
  save('sound',sound);
  el('sound').setAttribute('aria-pressed','false');
  el('audioError').hidden = false;
}
el('sound').onclick = () => {
  el('audioError').hidden = true;
  sound = !sound;
  save('sound',sound);
  el('sound').setAttribute('aria-pressed',sound);
  feedback(false);
};

function forgetUndo() {
  clearTimeout(undoTimer);
  undoCount = null;
  el('undo').hidden = true;
}
function change(next, direction = 0, tone) {
  stopHold();
  if (next < 0 || next > limit || next === count) return;
  forgetUndo();
  count = next;
  save('count',count);
  paint(direction);
  feedback(true, tone || (direction < 0 ? 'down' : 'up'));
}
// A browser can retarget a near miss to the closest button and move the
// synthesized click coordinates. Check the original contact against the skin.
for (const button of [el('add'),el('subtract'),reset]) {
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    const hit = document.elementFromPoint(event.clientX,event.clientY);
    const outside = !hit || !button.contains(hit);
    button.classList.toggle('miss',outside);
    if (outside) event.stopImmediatePropagation();
  });
  button.addEventListener('click', event => {
    if (event.detail && button.classList.contains('miss')) event.stopImmediatePropagation();
  });
}
el('add').onclick = () => change(count+1,1);
el('subtract').onclick = () => change(count-1,-1);
el('undo').onclick = () => { if (undoCount !== null) change(undoCount); };

function stopHold() {
  if (!hold) return;
  clearTimeout(hold.timer);
  hold = null;
  reset.classList.remove('holding');
}
function startHold(pointer) {
  if (!count || hold) return;
  reset.classList.add('holding');
  hold = {pointer, timer:setTimeout(() => {
    const original = count;
    change(0, 0, 'reset');
    undoCount = original;
    el('undo').hidden = false;
    undoTimer = setTimeout(forgetUndo,6000);
  },1000)};
}
reset.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0 || hold || !count) return;
  reset.setPointerCapture(e.pointerId);
  startHold(e.pointerId);
};
reset.onpointermove = e => {
  if (hold?.pointer !== e.pointerId) return;
  const r = reset.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) stopHold();
};
reset.onpointerup = reset.onpointercancel = reset.onlostpointercapture = e => {
  if (hold?.pointer === e.pointerId) stopHold();
};
reset.oncontextmenu = e => e.preventDefault();
reset.onblur = stopHold;
window.addEventListener('blur',stopHold);
document.addEventListener('visibilitychange',stopHold);
reset.onkeydown = e => {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (!e.repeat) startHold(e.key);
  }
};
reset.onkeyup = e => { if (hold?.pointer === e.key) stopHold(); };

display.onclick = () => {
  stopHold();
  number.value = count;
  number.removeAttribute('aria-invalid');
  editor.showModal();
  number.select();
};
el('cancel').onclick = () => editor.close();
number.oninput = () => number.removeAttribute('aria-invalid');
el('editForm').onsubmit = e => {
  e.preventDefault();
  const raw = number.value.trim().normalize('NFKC').replace(/[٠-٩۰-۹०-९০-৯๐-๙]/g, digit => {
    const code = digit.charCodeAt(0);
    return code >= 0x966 && code <= 0x96f ? code - 0x966 :
           code >= 0x9e6 && code <= 0x9ef ? code - 0x9e6 : code & 15;
  });
  if (!/^\d+$/.test(raw) || Number(raw) > limit) {
    number.setAttribute('aria-invalid','true');
    number.focus();
    return;
  }
  editor.close();
  change(Number(raw));
};
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
      editor.open || dialog.open || e.target === language ||
      e.target?.matches?.('input,textarea,select,[contenteditable="true"]')) return;
  if (e.key === '?') {
    e.preventDefault();
    stopHold();
    dialog.showModal();
    return;
  }
  const focusedOtherButton = e.target?.matches?.('button:focus-visible') &&
    e.target !== el('add') && e.target !== el('subtract');
  if (!focusedOtherButton) {
    if (e.key === '+' || (!e.shiftKey && (e.key === '=' || e.key === 'ArrowUp'))) {
      e.preventDefault();
      if (!e.repeat) change(count+1,1);
      return;
    }
    if (!e.shiftKey && (e.key === '-' || e.key === 'ArrowDown' || e.key === 'Backspace')) {
      e.preventDefault();
      if (!e.repeat) change(count-1,-1);
      return;
    }
  }
  if (e.shiftKey) return;
  if (e.key === 'Enter' && e.repeat && e.target?.matches?.('#add,#subtract')) e.preventDefault();
  if (e.key === ' ' && (!e.target?.matches?.('button:focus-visible') || e.target === el('add'))) {
    e.preventDefault();
    if (!e.repeat) change(count+1,1);
  }
});

let appErrorShown = false;
function showAppError(message) {
  if (appErrorShown) return;
  if (typeof message === 'string' && /ResizeObserver loop|Script error\.?/i.test(message)) return;
  appErrorShown = true;
  const bar = el('appError');
  if (bar) bar.hidden = false;
}
window.addEventListener('error', event => showAppError(event?.message));
window.addEventListener('unhandledrejection', event => showAppError(event?.reason?.message || String(event?.reason || '')));
el('reloadApp')?.addEventListener('click', () => {
  const target = location.protocol === 'file:' ? location.href.split('#')[0] : location.pathname + location.search;
  location.assign(target);
});
el('resetSettings')?.addEventListener('click', () => {
  try { localStorage.removeItem(keys.count); } catch {}
  try { localStorage.removeItem(keys.sound); } catch {}
  try { localStorage.removeItem(keys.meta); } catch {}
  try { localStorage.removeItem(storageKey); } catch {}
  forgetUndo();
  stopHold();
  count = 0;
  sound = false;
  choice = null;
  appErrorShown = false;
  el('appError').hidden = true;
  el('warning').hidden = true;
  el('audioError').hidden = true;
  translate();
});
translate();
