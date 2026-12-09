const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const version = require('./node_modules/electron/package.json').version;
const cacheRoot = path.join(os.homedir(), 'Library', 'Caches', 'electron');
const requiredZips = [
  `electron-v${version}-darwin-arm64.zip`,
  `electron-v${version}-darwin-x64.zip`
];
let electronDist;

if (!process.argv.includes('--win') && !process.argv.includes('--linux') && fs.existsSync(cacheRoot)) {
  for (const entry of fs.readdirSync(cacheRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(cacheRoot, entry.name);
    if (requiredZips.every(name => fs.existsSync(path.join(candidate, name)))) {
      electronDist = candidate;
      break;
    }
  }
}

module.exports = {
  appId: 'com.teos.notepad',
  productName: 'TeOS Notepad',
  mac: {
    target: ['dmg', 'zip'],
    category: 'public.app-category.productivity'
  },
  win: { target: ['zip'] },
  linux: {
    target: ['AppImage'],
    executableName: 'teos-notepad',
    category: 'Utility',
    synopsis: 'TeOS Notepad — мощный текстовый редактор экосистемы TeOS',
    description: 'TeOS Notepad',
    artifactName: 'TeOS-Notepad-${version}-${arch}.${ext}'
  },
  files: ['electron/**/*', 'package.json'],
  ...(electronDist ? { electronDist } : {})
};
