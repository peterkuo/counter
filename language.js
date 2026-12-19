'use strict';

// Resolve the language before exposing a manifest to the browser. Reuse the
// same decision for the page, the iOS icon label and the next install prompt.
const storageKey = 'webCounter.language';
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}

function updateLanguage() {
  const code = choice || detectLanguage(navigator.languages,navigator.language);
  const name = homeNames[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = name;
  for (const meta of document.querySelectorAll('meta[name="apple-mobile-web-app-title"],meta[name="application-name"]')) {
    meta.content = name;
  }
  const manifest = document.getElementById('installManifest');
  if (manifest) {
    const path = code === 'en' ? './manifest.webmanifest' : './manifest-'+code+'.webmanifest';
    if (manifest.getAttribute('href') !== path) manifest.setAttribute('href',path);
  }
  return code;
}
updateLanguage();
