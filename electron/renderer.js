const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const ALL_THEMES = ['windows8', 'windows8-reborn', 'classic', 'aero', 'fluent', 'mavericks', 'yosemite', 'macos9', 'serenity', 'ios7', 'ios26', 'blend', 'material'];
const styleData = [
  { id: 'windows8', name: '8 Classic', note: 'Классический Metro · Charms Bar' },
  { id: 'windows8-reborn', name: '8 Reborn', note: 'Плиточный стиль · лёгкий блюр' },
  { id: 'classic', name: 'Classic · Windows', note: 'Ретро-окна 98/2000 · без блюра' },
  { id: 'aero', name: 'Windows Aero', note: 'Стеклянные панели Vista/7' },
  { id: 'fluent', name: 'Windows Fluent', note: 'Mica и Acrylic · Windows 11' },
  { id: 'mavericks', name: 'OS X Mavericks', note: 'Металлик и Aqua · OS X 10.9' },
  { id: 'yosemite', name: 'OS X Yosemite', note: 'Vibrancy · OS X 10.10' },
  { id: 'macos9', name: 'Mac OS 9', note: 'Классический Platinum · полоски' },
  { id: 'serenity', name: 'SerenityOS', note: 'Ретро-Unix 90-х · терракотовые заголовки' },
  { id: 'ios7', name: 'iOS 7', note: 'Воздушность · Пункт управления' },
  { id: 'ios26', name: 'iOS 26 · Liquid Glass', note: 'Жидкое стекло вокруг менюшек' },
  { id: 'blend', name: 'Light Design', note: 'Светлая редакционная сетка' },
  { id: 'material', name: 'Material Design 3 Expressive', note: 'Google M3 Expressive · 6 палитр' },
  { id: 'legacy', name: 'TeOS Legacy', note: 'Невероятная тема · That\'s really an Evolution' }
];

const state = {
  appInfo: { productName: 'TeOS Notepad', version: '1.0 (X)', platform: 'darwin', codename: 'TeOS_X_1.0' },
  prefs: {
    lang: 'ru',
    theme: 'blend',
    dark: true,
    classicBanner: 'Windows 2000 Pro',
    md3Palette: 'violet',
    ios26IconMode: 'default',
    ios26IconTint: '#38bdf8',
    seenWhatsNewX: false,
    showRuler: true,
    showGutter: true,
    wordWrap: true,
    syntaxHighlight: true,
    tabSize: 2
  },
  tabs: [],
  selectedId: '',
  zoom: 100,
  find: { matchCase: false, regex: false, wholeWord: false, matches: [], index: -1 }
};

let toastTimer = null;
let saveSessionTimer = null;
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const activeTab = () => state.tabs.find(t => t.id === state.selectedId) || state.tabs[0];
const tr = (key, vars = {}) => window.TEOS_NOTE_I18N ? window.TEOS_NOTE_I18N.t(state.prefs.lang || 'ru', key, vars) : key;

function applyI18n() {
  const lang = state.prefs.lang || 'ru';
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach(el => { el.placeholder = tr(el.dataset.i18nPlaceholder); });
  $$('[data-i18n-title]').forEach(el => { el.title = tr(el.dataset.i18nTitle); });
  if ($('#languageSelect')) $('#languageSelect').value = lang;
  renderStyles();
  if (!$('#themeMenu').classList.contains('hidden')) renderThemeMenu();
  updateStatusBar();
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function detectSyntax(filename = '') {
  const ext = filename.split('.').pop().toLowerCase();
  const map = {
    js: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'javascript', jsx: 'javascript', tsx: 'javascript',
    html: 'html', htm: 'html', xml: 'html', svg: 'html',
    css: 'css', scss: 'css', less: 'css',
    json: 'json',
    py: 'python',
    md: 'markdown', markdown: 'markdown',
    c: 'cpp', h: 'cpp', cpp: 'cpp', hpp: 'cpp', cc: 'cpp', java: 'cpp', rs: 'cpp', go: 'cpp',
    sql: 'sql',
    sh: 'bash', zsh: 'bash', bash: 'bash'
  };
  return map[ext] || 'plain';
}

function createDoc(opts = {}) {
  const tab = {
    id: uid(),
    name: opts.name || 'Untitled',
    path: opts.path || '',
    content: opts.content ?? '',
    richHtml: opts.richHtml ?? '',
    mode: opts.mode || 'code',
    syntax: opts.syntax || detectSyntax(opts.name || ''),
    eol: opts.eol || 'LF',
    encoding: opts.encoding || 'UTF-8',
    dirty: !!opts.dirty,
    font: opts.font || 'Helvetica, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    weight: opts.weight || '400',
    size: opts.size || '14',
    color: opts.color || '',
    bg: opts.bg || '',
    align: opts.align || 'left',
    lineHeight: opts.lineHeight || '1.5',
    bold: !!opts.bold,
    italic: !!opts.italic,
    underline: !!opts.underline,
    strike: !!opts.strike
  };
  state.tabs.push(tab);
  selectTab(tab.id);
  queueSaveSession();
  return tab;
}

function selectTab(id) {
  const tab = state.tabs.find(t => t.id === id);
  if (!tab) return;
  syncCurrentTabFromDom();
  state.selectedId = tab.id;
  loadTabIntoDom(tab);
  renderTabs();
  queueSaveSession();
}

function closeTab(id) {
  const idx = state.tabs.findIndex(t => t.id === id);
  if (idx < 0) return;
  state.tabs.splice(idx, 1);
  if (!state.tabs.length) createDoc();
  else if (state.selectedId === id) {
    state.selectedId = state.tabs[Math.max(0, idx - 1)].id;
    loadTabIntoDom(activeTab());
  }
  renderTabs();
  queueSaveSession();
}

function syncCurrentTabFromDom() {
  const tab = activeTab();
  if (!tab) return;
  if (tab.mode === 'rich') {
    tab.richHtml = $('#richEditor').innerHTML;
    tab.content = $('#richEditor').innerText;
  } else {
    tab.content = $('#codeEditor').value;
  }
}

function loadTabIntoDom(tab) {
  if (!tab) return;
  const isRich = tab.mode === 'rich';
  $('#codePane').classList.toggle('hidden', isRich);
  $('#richPane').classList.toggle('hidden', !isRich);
  $('#modeToggle').textContent = isRich ? 'Rich Text' : 'Code';
  $('#modeToggle').classList.toggle('active', isRich);

  if (isRich) {
    $('#richEditor').innerHTML = tab.richHtml || esc(tab.content).replace(/\n/g, '<br>');
  } else {
    $('#codeEditor').value = tab.content;
  }

  $('#fmtFont').value = tab.font;
  $('#fmtWeight').value = tab.weight;
  $('#fmtSize').value = tab.size;
  $('#fmtLineHeight').value = tab.lineHeight;
  $('#btnBold').classList.toggle('active', !!tab.bold);
  $('#btnItalic').classList.toggle('active', !!tab.italic);
  $('#btnUnderline').classList.toggle('active', !!tab.underline);
  $('#btnStrike').classList.toggle('active', !!tab.strike);
  $$('[data-align]').forEach(b => b.classList.toggle('active', b.dataset.align === tab.align));
  $('#syntaxSelect').value = tab.syntax;

  applyEditorTypography(tab);
  updateHighlightAndGutter();
  updateStatusBar();
  updatePreview();
}

function applyEditorTypography(tab) {
  if (!tab) return;
  const scale = (state.zoom || 100) / 100;
  const px = Math.round(Number(tab.size || 14) * scale * 10) / 10;
  const dec = [tab.underline ? 'underline' : '', tab.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none';
  for (const el of [$('#codeEditor'), $('#highlightLayer'), $('#richEditor')]) {
    el.style.fontFamily = tab.font;
    el.style.fontWeight = tab.bold ? '700' : tab.weight;
    el.style.fontStyle = tab.italic ? 'italic' : 'normal';
    el.style.textDecoration = dec;
    el.style.fontSize = `${px}px`;
    el.style.lineHeight = tab.lineHeight;
    el.style.textAlign = tab.align;
    el.style.color = tab.color || '';
  }
  $('#gutter').style.fontSize = `${Math.max(10, px - 1)}px`;
  $('#gutter').style.lineHeight = tab.lineHeight;
  $('#textColorBox').style.background = tab.color || (state.prefs.dark ? '#ffffff' : '#111111');
  if (tab.bg) {
    $('#bgColorBox').style.background = tab.bg;
    $('#bgColorBox').classList.remove('no-bg');
  } else {
    $('#bgColorBox').style.background = 'transparent';
    $('#bgColorBox').classList.add('no-bg');
  }
  $('#codeEditor').style.whiteSpace = state.prefs.wordWrap ? 'pre-wrap' : 'pre';
  $('#highlightLayer').style.whiteSpace = state.prefs.wordWrap ? 'pre-wrap' : 'pre';
}

/* ===== Built-in Notepad++ Syntax Highlighter ===== */
function highlightSyntax(code, lang) {
  let text = esc(code);
  if (!state.prefs.syntaxHighlight || lang === 'plain') return text + '\n';
  if (lang === 'json') {
    return text
      .replace(/(&quot;(?:\\.|[^&])*?&quot;)(\s*:)/g, '<span class="hl-prop">$1</span>$2')
      .replace(/(&quot;(?:\\.|[^&])*?&quot;)/g, '<span class="hl-str">$1</span>')
      .replace(/\b(true|false|null)\b/g, '<span class="hl-kw">$1</span>')
      .replace(/\b(-?\d+(?:\.\d+)?)\b/g, '<span class="hl-num">$1</span>') + '\n';
  }
  if (lang === 'markdown') {
    return text
      .replace(/^(#{1,6}\s.+)$/gm, '<span class="hl-kw">$1</span>')
      .replace(/(`[^`]+`)/g, '<span class="hl-str">$1</span>')
      .replace(/(\*\*[^*]+\*\*)/g, '<span class="hl-prop">$1</span>') + '\n';
  }
  if (lang === 'html') {
    return text
      .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="hl-com">$1</span>')
      .replace(/(&lt;\/?[a-zA-Z0-9-]+)/g, '<span class="hl-kw">$1</span>')
      .replace(/([a-zA-Z-]+)(=)(&quot;[^&]*?&quot;)/g, '<span class="hl-prop">$1</span>$2<span class="hl-str">$3</span>') + '\n';
  }
  if (lang === 'css') {
    return text
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="hl-com">$1</span>')
      .replace(/([a-zA-Z-]+)(\s*:)/g, '<span class="hl-prop">$1</span>$2')
      .replace(/(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms)?\b)/g, '<span class="hl-num">$1</span>') + '\n';
  }
  const kwMap = {
    javascript: /\b(const|let|var|function|return|if|else|for|while|switch|case|break|continue|class|extends|new|import|export|from|async|await|try|catch|throw|typeof|true|false|null|undefined)\b/g,
    python: /\b(def|class|return|if|elif|else|for|while|in|import|from|as|try|except|finally|with|lambda|yield|True|False|None|and|or|not|pass|break|continue)\b/g,
    cpp: /\b(int|float|double|char|void|bool|auto|const|static|struct|class|public|private|return|if|else|for|while|switch|case|include|define|namespace|using|true|false|nullptr)\b/g,
    sql: /\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DROP|JOIN|LEFT|RIGHT|INNER|ON|GROUP|BY|ORDER|LIMIT|AS|AND|OR|NOT|NULL)\b/gi,
    bash: /\b(if|then|else|elif|fi|for|do|done|while|case|esac|function|export|local|return|echo|cd|exit)\b/g
  };
  const kwRe = kwMap[lang];
  const tokens = [];
  const stash = (m, cls) => {
    const idx = tokens.push(`<span class="${cls}">${m}</span>`) - 1;
    return `\u0000${idx}\u0000`;
  };
  const comRe = (lang === 'python' || lang === 'bash') ? /(#[^\n]*)/g : lang === 'sql' ? /(--[^\n]*)/g : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g;
  text = text.replace(comRe, m => stash(m, 'hl-com'));
  text = text.replace(/(&quot;(?:\\.|[^&\n])*?&quot;|&#39;(?:\\.|[^&\n])*?&#39;|`[^`]*`)/g, m => stash(m, 'hl-str'));
  if (kwRe) text = text.replace(kwRe, '<span class="hl-kw">$1</span>');
  text = text.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="hl-num">$1</span>');
  text = text.replace(/\u0000(\d+)\u0000/g, (_m, i) => tokens[Number(i)]);
  return text + '\n';
}

function updateHighlightAndGutter() {
  const tab = activeTab();
  if (!tab || tab.mode === 'rich') return;
  const code = $('#codeEditor').value;
  const lineCount = Math.max(1, code.split('\n').length);
  $('#gutter').classList.toggle('hidden', !state.prefs.showGutter);
  if (state.prefs.showGutter) {
    let nums = '';
    for (let i = 1; i <= lineCount; i++) nums += `${i}\n`;
    $('#gutter').textContent = nums;
  }
  const useHl = state.prefs.syntaxHighlight && tab.syntax !== 'plain';
  $('#highlightLayer').classList.toggle('hidden', !useHl);
  $('#codeEditor').classList.toggle('syntax-on', useHl);
  if (useHl) $('#highlightLayer').innerHTML = highlightSyntax(code, tab.syntax);
}

function updateStatusBar() {
  const tab = activeTab();
  if (!tab) return;
  const text = tab.mode === 'rich' ? $('#richEditor').innerText : $('#codeEditor').value;
  const lines = text.split('\n');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  let ln = 1, col = 1, selLen = 0;
  if (tab.mode !== 'rich') {
    const ed = $('#codeEditor');
    const pos = ed.selectionStart || 0;
    selLen = Math.abs((ed.selectionEnd || 0) - pos);
    const before = text.slice(0, pos).split('\n');
    ln = before.length;
    col = before[before.length - 1].length + 1;
  }
  $('#statusPos').textContent = `Ln ${ln}, Col ${col}`;
  $('#statusStats').textContent = `${tr('statsFormat', { chars: text.length, words, lines: lines.length })}${selLen ? ` · Sel: ${selLen}` : ''}`;
  $('#statusWrap').textContent = `Wrap: ${state.prefs.wordWrap ? 'ON' : 'OFF'}`;
  $('#statusEol').textContent = tab.eol === 'CRLF' ? 'CRLF (Win)' : tab.eol === 'CR' ? 'CR (Mac)' : 'LF (Unix)';
  $('#statusEnc').textContent = tab.encoding || 'UTF-8';
  $('#statusZoom').textContent = `${state.zoom}%`;
}

function updatePreview() {
  const pane = $('#previewPane');
  if (pane.classList.contains('hidden')) return;
  const tab = activeTab();
  if (!tab) return;
  const raw = tab.mode === 'rich' ? $('#richEditor').innerHTML : $('#codeEditor').value;
  if (tab.mode === 'rich') {
    $('#previewContent').innerHTML = raw;
  } else if (tab.syntax === 'html') {
    $('#previewContent').innerHTML = raw;
  } else {
    // Simple safe Markdown preview
    const html = esc(raw)
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.+?)\*/g, '<i>$1</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^- \[x\] (.+)$/gm, '<div class="md-check">☑ $1</div>')
      .replace(/^- \[ \] (.+)$/gm, '<div class="md-check">☐ $1</div>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/\n/g, '<br>');
    $('#previewContent').innerHTML = html;
  }
}

/* ===== Tabs, Ruler & Theme Application ===== */
function renderTabs() {
  $('#tabs').innerHTML = state.tabs.map(t => `
    <button class="tab ${t.id === state.selectedId ? 'active' : ''}" data-id="${esc(t.id)}" role="tab" title="${esc(t.path || t.name)}">
      ${t.dirty ? '<span class="tab-dirty" title="Не сохранено">●</span>' : '<span class="tab-glyph">📄</span>'}
      <span class="title">${esc(t.name)}</span>
      <span class="close" data-close="${esc(t.id)}" aria-label="Закрыть">×</span>
    </button>`).join('');
}

function buildRuler() {
  let html = '';
  for (let i = 0; i <= 24; i++) {
    html += `<div class="ruler-unit"><span class="ruler-tri">${i === 0 ? '╤' : '▸'}</span><span class="ruler-num">${i % 2 === 0 ? i : ''}</span><span class="ruler-sub"></span></div>`;
  }
  $('#rulerTicks').innerHTML = html;
}

function applyTheme() {
  const theme = ALL_THEMES.includes(state.prefs.theme) ? state.prefs.theme : 'blend';
  document.body.dataset.theme = theme;
  const pal = ['violet', 'ocean', 'emerald', 'rose', 'amber', 'mono'].includes(state.prefs.md3Palette) ? state.prefs.md3Palette : 'violet';
  const iMode = ['default', 'dark', 'clear', 'tinted'].includes(state.prefs.ios26IconMode) ? state.prefs.ios26IconMode : 'default';
  const iTint = /^#[0-9a-fA-F]{6}$/.test(state.prefs.ios26IconTint || '') ? state.prefs.ios26IconTint : '#38bdf8';
  document.body.dataset.md3Palette = pal;
  document.body.dataset.ios26Icons = iMode;
  document.body.style.setProperty('--ios26-tint', iTint);
  document.body.classList.toggle('dark', !!state.prefs.dark);
  document.body.classList.remove(...ALL_THEMES);
  document.body.classList.add(theme);
  if (state.appInfo.platform) {
    document.body.classList.remove('platform-darwin', 'platform-win32', 'platform-linux');
    document.body.classList.add(`platform-${state.appInfo.platform}`);
  }
  $('#rulerBar').classList.toggle('hidden', !state.prefs.showRuler);
  if ($('#classicBannerRow')) {
    $('#classicBannerRow').hidden = theme !== 'classic';
    $('#classicBannerSelect').value = state.prefs.classicBanner || 'Windows 2000 Pro';
  }
  if ($('#md3PaletteRow')) {
    $('#md3PaletteRow').hidden = theme !== 'material';
    $$('#md3PaletteChoices [data-md3-palette]').forEach(btn => btn.classList.toggle('active', btn.dataset.md3Palette === pal));
  }
  if ($('#ios26IconRow')) {
    $('#ios26IconRow').hidden = theme !== 'ios26';
    $$('#ios26IconChoices [data-ios26-mode]').forEach(btn => btn.classList.toggle('active', btn.dataset.ios26Mode === iMode));
    if ($('#ios26TintRow')) $('#ios26TintRow').hidden = iMode !== 'tinted';
    if ($('#ios26TintColor')) $('#ios26TintColor').value = iTint;
  }
  applyI18n();
  syncIos26LiquidGlass();
  applyEditorTypography(activeTab());
  updateHighlightAndGutter();
  updateStatusBar();
}

function syncIos26LiquidGlass() {
  const on = state.prefs.theme === 'ios26';
  if (window.AppleButtons) {
    window.AppleButtons.grow = 5;
    window.AppleButtons.lean = 5;
  }
  const setGlass = (el, val) => {
    if (!el) return;
    if (on && val) {
      if (el.getAttribute('data-glass') !== val) el.setAttribute('data-glass', val);
    } else if (el.hasAttribute('data-glass')) {
      el.removeAttribute('data-glass');
    }
  };
  const setAppleBtn = (el, extra = []) => {
    if (!el) return;
    if (on) {
      el.classList.add('apple-button', ...extra);
    } else {
      el.classList.remove('apple-button', 'glass', 'round', 'small', 'tinted', ...extra);
      el.style.removeProperty('translate');
      el.style.removeProperty('scale');
      el.style.removeProperty('--press');
    }
  };
  setGlass($('#themeMenu'), 'panel');
  setGlass($('#findBar'), 'panel');
  $$('.te-group, .te-select, .te-pill').forEach(el => setGlass(el, 'clear'));
  $$('.tabsline > .icon').forEach(el => setAppleBtn(el, ['glass', 'round']));
  $$('.te-btn, .te-pill').forEach(el => setAppleBtn(el, ['glass']));
  $$('#settingsDialog .primary, #whatsNewDialog .primary, #gotoDialog .primary').forEach(el => setAppleBtn(el, []));
  $$('#settingsDialog .appearance-button').forEach(el => setAppleBtn(el, ['glass']));
}

function renderStyles() {
  $('#styles').innerHTML = styleData.map(item => {
    const key = `themeNote_${item.id}`;
    const note = tr(key) !== key ? tr(key) : item.note;
    return `<button class="stylechoice ${item.id === 'legacy' ? 'stylechoice-legacy' : ''} ${state.prefs.theme === item.id ? 'active' : ''}" data-style="${item.id}"><b>${esc(item.name)}</b>${esc(note)}</button>`;
  }).join('');
}

/* ===== Notepad++ Line Operations ===== */
function withCodeLines(transform) {
  const tab = activeTab();
  if (!tab || tab.mode === 'rich') { toast('Операции со строками доступны в режиме Code'); return; }
  const ed = $('#codeEditor');
  const lines = ed.value.split('\n');
  const start = ed.selectionStart || 0;
  const lineIdx = ed.value.slice(0, start).split('\n').length - 1;
  const next = transform(lines, lineIdx, ed);
  if (next === null) return;
  ed.value = next.join('\n');
  tab.content = ed.value;
  tab.dirty = true;
  renderTabs();
  updateHighlightAndGutter();
  updateStatusBar();
  updatePreview();
  queueSaveSession();
}

/* ===== Find & Replace (Notepad++ style) ===== */
function computeMatches() {
  const tab = activeTab();
  const q = $('#findInput').value;
  if (!tab || !q || tab.mode === 'rich') {
    state.find.matches = [];
    state.find.index = -1;
    $('#findCount').textContent = '0 / 0';
    return;
  }
  const text = $('#codeEditor').value;
  let re;
  try {
    const src = state.find.regex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = state.find.wholeWord ? `\\b${src}\\b` : src;
    re = new RegExp(pattern, state.find.matchCase ? 'g' : 'gi');
  } catch {
    $('#findCount').textContent = 'Err';
    return;
  }
  const matches = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    if (!m[0].length) { re.lastIndex++; continue; }
    matches.push([m.index, m.index + m[0].length]);
    if (matches.length > 5000) break;
  }
  state.find.matches = matches;
  if (!matches.length) {
    state.find.index = -1;
    $('#findCount').textContent = '0 / 0';
  } else {
    if (state.find.index < 0 || state.find.index >= matches.length) state.find.index = 0;
    $('#findCount').textContent = `${state.find.index + 1} / ${matches.length}`;
  }
}

function jumpToMatch(delta) {
  if (!state.find.matches.length) computeMatches();
  const list = state.find.matches;
  if (!list.length) return;
  state.find.index = (state.find.index + delta + list.length) % list.length;
  const [s, e] = list[state.find.index];
  const ed = $('#codeEditor');
  ed.focus();
  ed.setSelectionRange(s, e);
  $('#findCount').textContent = `${state.find.index + 1} / ${list.length}`;
  updateStatusBar();
}

function replaceCurrent() {
  const list = state.find.matches;
  if (!list.length || state.find.index < 0) return;
  const [s, e] = list[state.find.index];
  const ed = $('#codeEditor');
  const rep = $('#replaceInput').value;
  ed.value = ed.value.slice(0, s) + rep + ed.value.slice(e);
  const tab = activeTab();
  tab.content = ed.value;
  tab.dirty = true;
  renderTabs();
  updateHighlightAndGutter();
  computeMatches();
  if (state.find.matches.length) jumpToMatch(0);
}

function replaceAllMatches() {
  const q = $('#findInput').value;
  if (!q) return;
  const ed = $('#codeEditor');
  const rep = $('#replaceInput').value;
  try {
    const src = state.find.regex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = state.find.wholeWord ? `\\b${src}\\b` : src;
    const re = new RegExp(pattern, state.find.matchCase ? 'g' : 'gi');
    const count = (ed.value.match(re) || []).length;
    if (!count) { toast('Совпадений не найдено'); return; }
    ed.value = ed.value.replace(re, rep);
    const tab = activeTab();
    tab.content = ed.value;
    tab.dirty = true;
    renderTabs();
    updateHighlightAndGutter();
    computeMatches();
    toast(`Заменено: ${count}`);
  } catch { toast('Ошибка в регулярном выражении'); }
}

/* ===== File Operations ===== */
async function openFiles() {
  const files = await window.teosNote.openDialog();
  for (const f of files) {
    const existing = state.tabs.find(t => t.path && t.path === f.path);
    if (existing) { selectTab(existing.id); continue; }
    createDoc({ name: f.name, path: f.path, content: f.content, encoding: f.encoding, eol: f.eol, dirty: false });
  }
}

async function saveCurrent(forceSaveAs = false, tab = activeTab()) {
  if (!tab) return;
  syncCurrentTabFromDom();
  const payload = { path: tab.path, defaultName: tab.name, content: tab.content, encoding: tab.encoding, eol: tab.eol };
  const res = (!forceSaveAs && tab.path)
    ? await window.teosNote.saveFile(payload)
    : await window.teosNote.saveAs(payload);
  if (res?.canceled) return;
  if (res?.ok) {
    tab.path = res.path;
    tab.name = res.name;
    tab.syntax = detectSyntax(res.name);
    tab.dirty = false;
    $('#syntaxSelect').value = tab.syntax;
    renderTabs();
    updateHighlightAndGutter();
    toast(`Сохранено: ${res.name}`);
    queueSaveSession();
  } else {
    toast(res?.error || 'Не удалось сохранить файл');
  }
}

/* ===== Theme-Authentic Menu (#themeMenu — matching TeOS Browser!) ===== */
function renderThemeMenu() {
  const menu = $('#themeMenu');
  const theme = state.prefs.theme;
  const k = state.appInfo.platform === 'darwin' ? '⌘' : 'Ctrl+';
  const ver = state.appInfo.version || '0.1 Dev Preview 1';
  const now = new Date();
  const locale = tr('locale') || 'ru';
  const timeStr = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(now);
  const dateStr = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

  const items = [
    { action: 'new', icon: '＋', label: tr('newFile'), key: `${k}N` },
    { action: 'open', icon: '📂', label: tr('openEllipsis'), key: `${k}O` },
    { action: 'save', icon: '💾', label: tr('save'), key: `${k}S` },
    { action: 'save-as', icon: '✎', label: tr('saveAs'), key: `⇧${k}S` },
    { sep: true },
    { action: 'find', icon: '⌕', label: tr('findReplace'), key: `${k}F` },
    { action: 'goto', icon: '↳', label: tr('gotoLine'), key: `${k}G` },
    { action: 'dup-line', icon: '⧉', label: tr('dupLine'), key: `${k}D` },
    { action: 'sort-asc', icon: '⇅', label: tr('sortAsc'), key: '' },
    { action: 'dedup', icon: '≠', label: tr('dedupLines'), key: '' },
    { action: 'trim', icon: '✂', label: tr('trimTrailing'), key: '' },
    { action: 'upper', icon: 'AA', label: tr('toUpper'), key: '' },
    { action: 'lower', icon: 'aa', label: tr('toLower'), key: '' },
    { sep: true },
    { action: 'print', icon: '⎙', label: tr('print'), key: `${k}P` },
    { action: 'settings', icon: '⚙', label: tr('settingsAndThemes'), key: `${k},` },
    { action: 'credits', icon: '★', label: tr('credits'), key: '' }
  ];
  const renderItem = it => it.sep
    ? '<div class="menu-sep"></div>'
    : `<button type="button" class="menu-item" data-menu-action="${it.action}"><span class="menu-icon">${it.icon}</span><span class="menu-label">${esc(it.label)}</span>${it.key ? `<kbd class="menu-key">${esc(it.key)}</kbd>` : ''}</button>`;

  const zoomRow = `<div class="menu-zoom-row"><span>${esc(tr('zoom'))}</span><div class="menu-zoom-btns"><button type="button" data-menu-action="zoom-out">−</button><button type="button" data-menu-action="zoom-reset">${state.zoom}%</button><button type="button" data-menu-action="zoom-in">＋</button></div></div>`;

  if (theme === 'windows8') {
    menu.innerHTML = `<div class="charms-clock"><div class="charms-time">${esc(timeStr)}</div><div class="charms-date">${esc(dateStr)}</div><div class="charms-ver">TeOS Notepad ${esc(ver)}</div></div><div class="charms-rail"><div class="menu-header"><span>${esc(tr('charmsTitle'))}</span><button type="button" class="icon small" data-menu-action="close">×</button></div><div class="menu-list">${items.map(renderItem).join('')}</div>${zoomRow}</div>`;
  } else if (theme === 'classic') {
    const raw = state.prefs.classicBanner || 'Windows 2000 Pro';
    const bannerHtml = raw === '__app__' ? `TeOS Notepad <b>${esc(ver)}</b>` : esc(raw);
    menu.innerHTML = `<div class="classic-start-layout"><div class="classic-start-banner"><span>${bannerHtml}</span></div><div class="classic-start-body"><div class="menu-list">${items.map(renderItem).join('')}</div>${zoomRow}</div></div>`;
  } else if (theme === 'material') {
    menu.innerHTML = `<div class="menu-header"><span>TeOS Notepad</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div><div class="md3-drawer-cta-wrap"><button type="button" class="md3-expressive-cta" data-menu-action="new"><span>＋</span><span>${esc(tr('newFile'))}</span></button></div><div class="menu-list">${items.slice(1).map(renderItem).join('')}</div>${zoomRow}`;
  } else if (theme === 'ios7') {
    menu.innerHTML = `<div class="menu-header"><span>${esc(tr('ccTitle'))}</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div><div class="ios7-cc-toggles"><button type="button" class="ios7-cc-circle" data-menu-action="new">＋</button><button type="button" class="ios7-cc-circle" data-menu-action="open">📂</button><button type="button" class="ios7-cc-circle" data-menu-action="save">💾</button><button type="button" class="ios7-cc-circle" data-menu-action="find">⌕</button><button type="button" class="ios7-cc-circle" data-menu-action="settings">⚙</button></div><div class="menu-list">${items.map(renderItem).join('')}</div>${zoomRow}`;
  } else {
    menu.innerHTML = `<div class="menu-header"><span>TeOS Notepad</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div><div class="menu-list">${items.map(renderItem).join('')}</div>${zoomRow}`;
  }
}

function openMenu() {
  renderThemeMenu();
  $('#menuBackdrop').classList.remove('hidden');
  $('#themeMenu').classList.remove('hidden');
  requestAnimationFrame(() => $('#themeMenu').classList.add('open'));
}
function closeMenu() {
  $('#themeMenu').classList.remove('open');
  $('#themeMenu').classList.add('hidden');
  $('#menuBackdrop').classList.add('hidden');
}

/* ===== Settings ===== */
function showSettingsPage(page) {
  const isAbout = page === 'about';
  const isCredits = page === 'credits';
  const isGeneral = !isAbout && !isCredits;
  $('#settingsGeneral').hidden = !isGeneral;
  $('#settingsAbout').hidden = !isAbout;
  $('#settingsCredits').hidden = !isCredits;
  $('#settingsDialog [data-settings-page="general"]').classList.toggle('active', isGeneral);
  $('#settingsDialog [data-settings-page="about"]').classList.toggle('active', isAbout);
  $('#settingsDialog [data-settings-page="credits"]').classList.toggle('active', isCredits);
}

function openSettings(page = 'general') {
  closeMenu();
  renderStyles();
  $('#languageSelect').value = state.prefs.lang;
  $('#darkMode').checked = !!state.prefs.dark;
  $('#showRuler').checked = !!state.prefs.showRuler;
  $('#showGutter').checked = !!state.prefs.showGutter;
  $('#wordWrap').checked = !!state.prefs.wordWrap;
  $('#syntaxHighlight').checked = !!state.prefs.syntaxHighlight;
  $('#tabSizeSelect').value = String(state.prefs.tabSize || 2);
  const osNames = { darwin: 'macOS', win32: 'Windows', linux: 'Linux' };
  $('#aboutVersion').textContent = state.appInfo.version;
  $('#aboutPlatform').textContent = osNames[state.appInfo.platform] || state.appInfo.platform;
  $('#aboutCodename').textContent = state.appInfo.codename;
  showSettingsPage(page);
  if (!$('#settingsDialog').open) $('#settingsDialog').showModal();
}

function queueSaveSession() {
  clearTimeout(saveSessionTimer);
  saveSessionTimer = setTimeout(() => {
    syncCurrentTabFromDom();
    window.teosNote.saveSession({
      prefs: state.prefs,
      selectedId: state.selectedId,
      tabs: state.tabs.slice(0, 20)
    });
  }, 600);
}

/* ===== Event Wiring ===== */
$('#newTab').onclick = () => createDoc();
$('#openBtn').onclick = openFiles;
$('#saveBtn').onclick = () => saveCurrent(false);
$('#findBtn').onclick = () => {
  $('#findBar').classList.toggle('hidden');
  if (!$('#findBar').classList.contains('hidden')) { $('#findInput').focus(); $('#findInput').select(); computeMatches(); }
};
$('#settingsBtn').onclick = () => openSettings('general');
$('#menuBtn').onclick = () => $('#themeMenu').classList.contains('hidden') ? openMenu() : closeMenu();
$('#menuBackdrop').onclick = closeMenu;

$('#tabs').addEventListener('click', e => {
  const close = e.target.closest('[data-close]');
  if (close) { e.stopPropagation(); closeTab(close.dataset.close); return; }
  const tab = e.target.closest('[data-id]');
  if (tab) selectTab(tab.dataset.id);
});
$('#tabs').addEventListener('auxclick', e => {
  if (e.button !== 1) return;
  const tab = e.target.closest('[data-id]');
  if (tab) { e.preventDefault(); closeTab(tab.dataset.id); }
});
$('#tabs').addEventListener('dblclick', e => { if (!e.target.closest('[data-id]')) createDoc(); });
$('#tabs').addEventListener('contextmenu', e => {
  const tabEl = e.target.closest('[data-id]');
  if (!tabEl) return;
  e.preventDefault();
  const tab = state.tabs.find(t => t.id === tabEl.dataset.id);
  if (tab) window.teosNote.tabContextMenu({ id: tab.id, hasPath: !!tab.path, canCloseOthers: state.tabs.length > 1 });
});

window.teosNote.onTabAction(({ action, id }) => {
  const tab = state.tabs.find(t => t.id === id);
  if (!tab) return;
  if (action === 'save') saveCurrent(false, tab);
  else if (action === 'save-as') saveCurrent(true, tab);
  else if (action === 'reveal') window.teosNote.revealFile(tab.path);
  else if (action === 'duplicate') createDoc({ ...tab, id: undefined, name: `${tab.name} copy`, path: '', dirty: true });
  else if (action === 'close') closeTab(tab.id);
  else if (action === 'close-others') { state.tabs = [tab]; selectTab(tab.id); renderTabs(); queueSaveSession(); }
});

/* TextEdit Toolbar Actions */
function applyStyleToggle(prop, execCmd) {
  const tab = activeTab();
  if (!tab) return;
  if (tab.mode === 'rich') {
    $('#richEditor').focus();
    document.execCommand(execCmd, false);
    tab.dirty = true;
    renderTabs();
    return;
  }
  tab[prop] = !tab[prop];
  loadTabIntoDom(tab);
  queueSaveSession();
}
$('#btnBold').onclick = () => applyStyleToggle('bold', 'bold');
$('#btnItalic').onclick = () => applyStyleToggle('italic', 'italic');
$('#btnUnderline').onclick = () => applyStyleToggle('underline', 'underline');
$('#btnStrike').onclick = () => applyStyleToggle('strike', 'strikeThrough');

$('#fmtTextColor').oninput = e => {
  const tab = activeTab();
  if (!tab) return;
  tab.color = e.target.value;
  if (tab.mode === 'rich') { $('#richEditor').focus(); document.execCommand('foreColor', false, e.target.value); }
  applyEditorTypography(tab);
  queueSaveSession();
};
$('#fmtBgColor').oninput = e => {
  const tab = activeTab();
  if (!tab) return;
  tab.bg = e.target.value;
  if (tab.mode === 'rich') { $('#richEditor').focus(); document.execCommand('hiliteColor', false, e.target.value); }
  applyEditorTypography(tab);
  queueSaveSession();
};
$('#clearBgColor').onclick = () => {
  const tab = activeTab();
  if (!tab) return;
  tab.bg = '';
  if (tab.mode === 'rich') { $('#richEditor').focus(); document.execCommand('hiliteColor', false, 'transparent'); }
  applyEditorTypography(tab);
  queueSaveSession();
};
$('#fmtFont').onchange = e => { const t = activeTab(); if (t) { t.font = e.target.value; applyEditorTypography(t); queueSaveSession(); } };
$('#fmtWeight').onchange = e => { const t = activeTab(); if (t) { t.weight = e.target.value; applyEditorTypography(t); queueSaveSession(); } };
$('#fmtSize').onchange = e => { const t = activeTab(); if (t) { t.size = e.target.value; applyEditorTypography(t); queueSaveSession(); } };
$('#fmtLineHeight').onchange = e => { const t = activeTab(); if (t) { t.lineHeight = e.target.value; applyEditorTypography(t); queueSaveSession(); } };

$$('[data-align]').forEach(btn => {
  btn.onclick = () => {
    const tab = activeTab();
    if (!tab) return;
    tab.align = btn.dataset.align;
    if (tab.mode === 'rich') {
      const map = { left: 'justifyLeft', center: 'justifyCenter', right: 'justifyRight', justify: 'justifyFull' };
      $('#richEditor').focus();
      document.execCommand(map[tab.align], false);
    }
    $$('[data-align]').forEach(b => b.classList.toggle('active', b.dataset.align === tab.align));
    applyEditorTypography(tab);
    queueSaveSession();
  };
});

$('#fmtList').onchange = e => {
  const kind = e.target.value;
  e.target.value = '';
  const tab = activeTab();
  if (!tab || !kind) return;
  if (tab.mode === 'rich') {
    $('#richEditor').focus();
    if (kind === 'bullet') document.execCommand('insertUnorderedList', false);
    else if (kind === 'number') document.execCommand('insertOrderedList', false);
    else document.execCommand('insertText', false, '☐ ');
    return;
  }
  const ed = $('#codeEditor');
  const s = ed.selectionStart || 0, end = ed.selectionEnd || 0;
  const sel = ed.value.slice(s, end) || '';
  const lines = (sel || '').split('\n');
  const formatted = lines.map((l, i) => kind === 'bullet' ? `• ${l}` : kind === 'number' ? `${i + 1}. ${l}` : `- [ ] ${l}`).join('\n');
  ed.value = ed.value.slice(0, s) + formatted + ed.value.slice(end);
  tab.content = ed.value;
  tab.dirty = true;
  renderTabs();
  updateHighlightAndGutter();
  updateStatusBar();
};

$('#modeToggle').onclick = () => {
  const tab = activeTab();
  if (!tab) return;
  syncCurrentTabFromDom();
  tab.mode = tab.mode === 'rich' ? 'code' : 'rich';
  loadTabIntoDom(tab);
  toast(tab.mode === 'rich' ? 'Режим TextEdit (форматированный текст)' : 'Режим Notepad++ (код и строки)');
  queueSaveSession();
};

$('#previewToggle').onclick = () => {
  $('#previewPane').classList.toggle('hidden');
  $('#previewToggle').classList.toggle('active', !$('#previewPane').classList.contains('hidden'));
  updatePreview();
};
$('#closePreview').onclick = () => { $('#previewPane').classList.add('hidden'); $('#previewToggle').classList.remove('active'); };

/* Code Editor Input & Scroll Sync */
$('#codeEditor').addEventListener('input', () => {
  const tab = activeTab();
  if (!tab) return;
  tab.content = $('#codeEditor').value;
  tab.dirty = true;
  renderTabs();
  updateHighlightAndGutter();
  updateStatusBar();
  updatePreview();
  if (!$('#findBar').classList.contains('hidden')) computeMatches();
  queueSaveSession();
});
$('#codeEditor').addEventListener('scroll', () => {
  const ed = $('#codeEditor');
  $('#gutter').scrollTop = ed.scrollTop;
  $('#highlightLayer').scrollTop = ed.scrollTop;
  $('#highlightLayer').scrollLeft = ed.scrollLeft;
});
$('#codeEditor').addEventListener('keyup', updateStatusBar);
$('#codeEditor').addEventListener('click', updateStatusBar);
$('#codeEditor').addEventListener('keydown', e => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const ed = $('#codeEditor');
    const spaces = ' '.repeat(Number(state.prefs.tabSize) || 2);
    const s = ed.selectionStart, end = ed.selectionEnd;
    ed.value = ed.value.slice(0, s) + spaces + ed.value.slice(end);
    ed.selectionStart = ed.selectionEnd = s + spaces.length;
    ed.dispatchEvent(new Event('input'));
  }
});

$('#richEditor').addEventListener('input', () => {
  const tab = activeTab();
  if (!tab) return;
  tab.richHtml = $('#richEditor').innerHTML;
  tab.content = $('#richEditor').innerText;
  tab.dirty = true;
  renderTabs();
  updateStatusBar();
  updatePreview();
  queueSaveSession();
});

/* Status Bar Controls */
$('#syntaxSelect').onchange = e => {
  const tab = activeTab();
  if (!tab) return;
  tab.syntax = e.target.value;
  updateHighlightAndGutter();
  updatePreview();
  queueSaveSession();
};
$('#statusWrap').onclick = () => { state.prefs.wordWrap = !state.prefs.wordWrap; applyTheme(); queueSaveSession(); };
$('#statusEol').onclick = () => {
  const tab = activeTab();
  if (!tab) return;
  const order = ['LF', 'CRLF', 'CR'];
  tab.eol = order[(order.indexOf(tab.eol) + 1) % order.length];
  tab.dirty = true;
  renderTabs();
  updateStatusBar();
  toast(`Перевод строк: ${tab.eol}`);
};
$('#statusEnc').onclick = () => {
  const tab = activeTab();
  if (!tab) return;
  const order = ['UTF-8', 'UTF-8 BOM', 'UTF-16 LE'];
  tab.encoding = order[(order.indexOf(tab.encoding) + 1) % order.length];
  tab.dirty = true;
  renderTabs();
  updateStatusBar();
  toast(`Кодировка: ${tab.encoding}`);
};
$('#statusZoom').onclick = () => { state.zoom = 100; applyTheme(); };
$('#statusPos').onclick = () => { $('#gotoInput').value = ''; $('#gotoDialog').showModal(); $('#gotoInput').focus(); };

/* Go to Line Dialog */
$('#closeGoto').onclick = () => $('#gotoDialog').close();
$('#cancelGoto').onclick = () => $('#gotoDialog').close();
$('#submitGoto').onclick = () => {
  const n = Math.max(1, parseInt($('#gotoInput').value, 10) || 1);
  $('#gotoDialog').close();
  const ed = $('#codeEditor');
  const lines = ed.value.split('\n');
  let offset = 0;
  for (let i = 0; i < Math.min(n - 1, lines.length - 1); i++) offset += lines[i].length + 1;
  ed.focus();
  ed.setSelectionRange(offset, offset);
  updateStatusBar();
};
$('#gotoInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('#submitGoto').click(); });

/* Find & Replace Events */
$('#findInput').addEventListener('input', computeMatches);
$('#findInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); jumpToMatch(e.shiftKey ? -1 : 1); } });
$('#findNext').onclick = () => jumpToMatch(1);
$('#findPrev').onclick = () => jumpToMatch(-1);
$('#findCase').onclick = () => { state.find.matchCase = !state.find.matchCase; $('#findCase').classList.toggle('active', state.find.matchCase); computeMatches(); };
$('#findRegex').onclick = () => { state.find.regex = !state.find.regex; $('#findRegex').classList.toggle('active', state.find.regex); computeMatches(); };
$('#findWord').onclick = () => { state.find.wholeWord = !state.find.wholeWord; $('#findWord').classList.toggle('active', state.find.wholeWord); computeMatches(); };
$('#replaceOne').onclick = replaceCurrent;
$('#replaceAll').onclick = replaceAllMatches;
$('#findClose').onclick = () => $('#findBar').classList.add('hidden');

/* Theme Menu Actions */
$('#themeMenu').addEventListener('click', e => {
  const btn = e.target.closest('[data-menu-action]');
  if (!btn) return;
  const act = btn.dataset.menuAction;
  if (act === 'zoom-in') { state.zoom = Math.min(220, state.zoom + 10); applyTheme(); renderThemeMenu(); return; }
  if (act === 'zoom-out') { state.zoom = Math.max(60, state.zoom - 10); applyTheme(); renderThemeMenu(); return; }
  if (act === 'zoom-reset') { state.zoom = 100; applyTheme(); renderThemeMenu(); return; }
  closeMenu();
  if (act === 'new') createDoc();
  else if (act === 'open') openFiles();
  else if (act === 'save') saveCurrent(false);
  else if (act === 'save-as') saveCurrent(true);
  else if (act === 'find') $('#findBtn').click();
  else if (act === 'goto') $('#statusPos').click();
  else if (act === 'dup-line') withCodeLines((lines, i) => { lines.splice(i + 1, 0, lines[i]); return lines; });
  else if (act === 'sort-asc') withCodeLines(lines => [...lines].sort((a, b) => a.localeCompare(b)));
  else if (act === 'dedup') withCodeLines(lines => [...new Set(lines)]);
  else if (act === 'trim') withCodeLines(lines => lines.map(l => l.replace(/[ \t]+$/, '')));
  else if (act === 'upper' || act === 'lower') {
    const ed = $('#codeEditor');
    const s = ed.selectionStart, end = ed.selectionEnd;
    if (s === end) { toast('Выделите текст'); return; }
    const sub = ed.value.slice(s, end);
    ed.value = ed.value.slice(0, s) + (act === 'upper' ? sub.toUpperCase() : sub.toLowerCase()) + ed.value.slice(end);
    ed.dispatchEvent(new Event('input'));
  }
  else if (act === 'print') window.teosNote.print();
  else if (act === 'settings') openSettings('general');
  else if (act === 'credits') openSettings('credits');
});

/* Settings Events */
$('#closeSettings').onclick = () => $('#settingsDialog').close();
$('#settingsDialog').addEventListener('click', e => { if (e.target === $('#settingsDialog')) $('#settingsDialog').close(); });
$('#settingsDialog .settings-tabs').addEventListener('click', e => {
  const btn = e.target.closest('[data-settings-page]');
  if (btn) showSettingsPage(btn.dataset.settingsPage);
});
$('#styles').addEventListener('click', async e => {
  const c = e.target.closest('[data-style]');
  if (!c) return;
  if (c.dataset.style === 'legacy') {
    await window.teosNote.showLegacyError();
    state.prefs.theme = 'blend';
    state.prefs.dark = false;
    $('#darkMode').checked = false;
    applyTheme();
    renderStyles();
    queueSaveSession();
    toast('Откат на Light Design (Notepad++ / TextEdit)');
    return;
  }
  state.prefs.theme = c.dataset.style;
  applyTheme();
  renderStyles();
  queueSaveSession();
});
$('#randomThemeBtn').onclick = () => {
  const others = ALL_THEMES.filter(t => t !== state.prefs.theme);
  state.prefs.theme = others[Math.floor(Math.random() * others.length)];
  applyTheme();
  renderStyles();
  queueSaveSession();
  toast(`Тема: ${styleData.find(s => s.id === state.prefs.theme)?.name}`);
};
$('#darkMode').onchange = e => { state.prefs.dark = e.target.checked; applyTheme(); queueSaveSession(); };
$('#classicBannerSelect').onchange = e => { state.prefs.classicBanner = e.target.value; queueSaveSession(); };
$('#md3PaletteChoices').addEventListener('click', e => {
  const btn = e.target.closest('[data-md3-palette]');
  if (!btn) return;
  state.prefs.md3Palette = btn.dataset.md3Palette;
  applyTheme();
  queueSaveSession();
});
$('#ios26IconChoices').addEventListener('click', e => {
  const btn = e.target.closest('[data-ios26-mode]');
  if (!btn) return;
  state.prefs.ios26IconMode = btn.dataset.ios26Mode;
  applyTheme();
  queueSaveSession();
});
$('#ios26TintColor').addEventListener('input', e => {
  state.prefs.ios26IconMode = 'tinted';
  state.prefs.ios26IconTint = e.target.value;
  applyTheme();
  queueSaveSession();
});
$('#ios26TintSwatches').addEventListener('click', e => {
  const sw = e.target.closest('[data-tint]');
  if (!sw) return;
  state.prefs.ios26IconMode = 'tinted';
  state.prefs.ios26IconTint = sw.dataset.tint;
  applyTheme();
  queueSaveSession();
});

/* TeOS Profile (.teosprofile) Export / Import */
$('#exportTeosProfileBtn').onclick = () => {
  const payload = {
    format: 'teosprofile',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    sourceApp: 'TeOS Notepad',
    sourceVersion: state.appInfo.version || '1.0 (X)',
    preferences: { ...state.prefs }
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'teos-notepad-profile.teosprofile';
  link.click();
  URL.revokeObjectURL(link.href);
  toast(tr('toastProfileExported'));
};
$('#importTeosProfileBtn').onclick = () => $('#importTeosProfileFile').click();
$('#importTeosProfileFile').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incoming = parsed?.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : parsed;
    const allowed = ['lang', 'theme', 'dark', 'classicBanner', 'md3Palette', 'ios26IconMode', 'ios26IconTint', 'showRuler', 'showGutter', 'wordWrap', 'syntaxHighlight', 'tabSize'];
    for (const k of allowed) {
      if (incoming[k] !== undefined) {
        if (k === 'theme' && !ALL_THEMES.includes(incoming[k])) continue;
        state.prefs[k] = incoming[k];
      }
    }
    applyTheme();
    renderStyles();
    if ($('#settingsDialog').open) openSettings('general');
    queueSaveSession();
    toast(tr('toastProfileImported'));
  } catch {
    toast(tr('toastProfileError'));
  }
});

/* What's New in X Dialog */
function renderWhatsNewThemes() {
  const grid = $('#whatsNewThemeGrid');
  if (!grid) return;
  grid.innerHTML = styleData.filter(s => s.id !== 'legacy').map(s => `<button type="button" class="whats-new-chip ${state.prefs.theme === s.id ? 'active' : ''}" data-wn-theme="${s.id}">${esc(s.name)}</button>`).join('');
}
function openWhatsNew() {
  renderWhatsNewThemes();
  if (!$('#whatsNewDialog').open) $('#whatsNewDialog').showModal();
}
function closeWhatsNew() {
  state.prefs.seenWhatsNewX = true;
  queueSaveSession();
  if ($('#whatsNewDialog').open) $('#whatsNewDialog').close();
}
$('#openWhatsNewBtn').onclick = () => { $('#settingsDialog').close(); openWhatsNew(); };
$('#closeWhatsNew').onclick = closeWhatsNew;
$('#startUsingXBtn').onclick = closeWhatsNew;
$('#whatsNewDialog').addEventListener('click', e => { if (e.target === $('#whatsNewDialog')) closeWhatsNew(); });
$('#whatsNewThemeGrid').addEventListener('click', e => {
  const chip = e.target.closest('[data-wn-theme]');
  if (!chip) return;
  state.prefs.theme = chip.dataset.wnTheme;
  applyTheme();
  renderWhatsNewThemes();
  queueSaveSession();
});
$('#showRuler').onchange = e => { state.prefs.showRuler = e.target.checked; applyTheme(); queueSaveSession(); };
$('#showGutter').onchange = e => { state.prefs.showGutter = e.target.checked; applyTheme(); queueSaveSession(); };
$('#wordWrap').onchange = e => { state.prefs.wordWrap = e.target.checked; applyTheme(); queueSaveSession(); };
$('#syntaxHighlight').onchange = e => { state.prefs.syntaxHighlight = e.target.checked; applyTheme(); queueSaveSession(); };
$('#tabSizeSelect').onchange = e => { state.prefs.tabSize = Number(e.target.value) || 2; queueSaveSession(); };
$('#languageSelect').onchange = e => { state.prefs.lang = e.target.value; applyI18n(); queueSaveSession(); toast(tr('toastLangSaved')); };
let aboutTapCount = 0;
let aboutTapTimer = null;
$('#aboutMark').onclick = () => {
  aboutTapCount += 1;
  clearTimeout(aboutTapTimer);
  aboutTapTimer = setTimeout(() => { aboutTapCount = 0; }, 1600);
  if (aboutTapCount >= 5) {
    aboutTapCount = 0;
    $('#insiderBadge').textContent = 'TeOS Notepad X RELEASE!!!';
    $('#insiderBadge').hidden = false;
    toast('TeOS Notepad X RELEASE!!! 🏆');
  }
};
$('#settingsCredits').addEventListener('click', e => {
  const link = e.target.closest('[data-open-url]');
  if (link) window.teosNote.openExternal(link.dataset.openUrl);
});

/* Drag & Drop files into Notepad */
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', async e => {
  e.preventDefault();
  for (const file of [...(e.dataTransfer?.files || [])]) {
    if (file.path) {
      const res = await window.teosNote.readFile(file.path);
      if (res && !res.error) createDoc({ name: res.name, path: res.path, content: res.content, encoding: res.encoding, eol: res.eol });
    }
  }
});

/* Keyboard Shortcuts (Notepad++ & TextEdit) */
document.addEventListener('keydown', e => {
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key.toLowerCase();
  if (e.key === 'Escape') {
    if (!$('#themeMenu').classList.contains('hidden')) { closeMenu(); return; }
    if (!$('#findBar').classList.contains('hidden')) { $('#findBar').classList.add('hidden'); return; }
  }
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    const dir = e.key === 'ArrowUp' ? -1 : 1;
    withCodeLines((lines, i) => {
      const j = i + dir;
      if (j < 0 || j >= lines.length) return null;
      [lines[i], lines[j]] = [lines[j], lines[i]];
      return lines;
    });
    return;
  }
  if (!mod) return;
  if (k === 'n') { e.preventDefault(); createDoc(); }
  else if (k === 'o') { e.preventDefault(); openFiles(); }
  else if (k === 's') { e.preventDefault(); saveCurrent(e.shiftKey); }
  else if (k === 'w') { e.preventDefault(); closeTab(state.selectedId); }
  else if (k === 'f' || k === 'h') { e.preventDefault(); $('#findBar').classList.remove('hidden'); (k === 'h' ? $('#replaceInput') : $('#findInput')).focus(); computeMatches(); }
  else if (k === 'g') { e.preventDefault(); $('#statusPos').click(); }
  else if (k === 'd') { e.preventDefault(); withCodeLines((lines, i) => { lines.splice(i + 1, 0, lines[i]); return lines; }); }
  else if (k === 'k' && e.shiftKey) { e.preventDefault(); withCodeLines((lines, i) => { lines.splice(i, 1); return lines.length ? lines : ['']; }); }
  else if (k === 'p') { e.preventDefault(); window.teosNote.print(); }
  else if (k === ',') { e.preventDefault(); openSettings('general'); }
  else if (e.key === '=' || e.key === '+') { e.preventDefault(); state.zoom = Math.min(220, state.zoom + 10); applyTheme(); }
  else if (e.key === '-') { e.preventDefault(); state.zoom = Math.max(60, state.zoom - 10); applyTheme(); }
  else if (e.key === '0') { e.preventDefault(); state.zoom = 100; applyTheme(); }
});

/* Bootstrap */
(async () => {
  buildRuler();
  try { state.appInfo = await window.teosNote.getAppInfo(); } catch {}
  const saved = await window.teosNote.loadSession();
  if (saved?.prefs) state.prefs = { ...state.prefs, ...saved.prefs };
  if (Array.isArray(saved?.tabs) && saved.tabs.length) {
    state.tabs = saved.tabs;
    state.selectedId = saved.selectedId && saved.tabs.some(t => t.id === saved.selectedId) ? saved.selectedId : saved.tabs[0].id;
    loadTabIntoDom(activeTab());
  } else {
    createDoc({ name: 'Untitled.txt', content: '' });
  }
  applyTheme();
  renderTabs();
  if (!state.prefs.seenWhatsNewX) openWhatsNew();
})();
