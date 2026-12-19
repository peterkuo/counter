import {readFileSync,writeFileSync} from 'node:fs';
import {validateDirectoryNames} from './directory-names.mjs';

// Localized install names share the directory labels unless a shorter label is needed.
export function homeFiles() {
  const labels = JSON.parse(readFileSync('tools/directory-names.json','utf8'));
  validateDirectoryNames(labels);
  const base = JSON.parse(readFileSync('manifest.webmanifest','utf8'));
  const names = {...labels, en:base.short_name};
  const files = {
    'home-names.js':'// Generated from the directory labels and the English manifest.\n' +
      'const homeNames = ' + JSON.stringify(names,null,2) + ';\n'
  };
  for (const [lang,name] of Object.entries(names)) {
    if (lang === 'en') continue;
    const localized = {...base, lang, name, short_name:name, dir:lang === 'ar' ? 'rtl' : 'ltr'};
    files['manifest-'+lang+'.webmanifest'] = JSON.stringify(localized,null,2)+'\n';
  }
  return files;
}

export function buildHomeFiles() {
  for (const [path,contents] of Object.entries(homeFiles())) writeFileSync(path,contents);
}
