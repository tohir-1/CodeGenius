const $ = s => document.querySelector(s);
const PAGES = ['home','generator','bug','explain','optimize','chat','review','editor','formatter','converter','projects','settings','about'];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('cg_' + k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem('cg_' + k, JSON.stringify(v)); return true; } catch { toast(T('storage')); return false; } };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('show'), 2200); }
const copy = s => navigator.clipboard.writeText(s).then(() => toast(T('copied')), e => toast(e.message));
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click(); URL.revokeObjectURL(a.href); }
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text || ''; if (cls) e.className = cls; return e; };
const btn = (label, fn, cls) => { const b = el('button', label, cls); b.onclick = fn; return b; };
const EXT = { html: 'html', css: 'css', javascript: 'js' };
const langSelect = id => `<select id="${id}" aria-label="${id}"><option value="javascript">JavaScript</option><option value="html">HTML</option><option value="css">CSS</option></select>`;
const blocks = text => [...text.matchAll(/```(\w*)\n([\s\S]*?)```/g)].map(m => ({ lang: m[1] === 'js' ? 'javascript' : m[1], code: m[2] }));
function render(box, text) { // safe: textContent only
  box.textContent = '';
  text.split('```').forEach((part, i) => {
    if (!part.trim()) return;
    if (i % 2 === 0) return box.append(el('div', part.trim(), 'text'));
    const pre = el('pre'), code = el('code', part.replace(/^\w*\n/, ''), 'language-' + (part.match(/^\w*/)[0] || 'plaintext'));
    pre.append(code); box.append(pre); hljs.highlightElement(code);
  });
}
const START = { html: '<h1>CodeGenius</h1>\n<button id="b">Click</button>', css: 'body { font-family: sans-serif; }', javascript: "document.querySelector('#b').onclick = () => console.log('OK');" };
let project = load('draft', { ...START }), editors = {}, result = '';
AI.cfg = load('cfg', AI.cfg); LANG = load('lang', 0);
const theme = t => document.documentElement.dataset.theme = t;
theme(load('theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));

function toEditor(text) {
  const found = blocks(text).filter(b => b.lang in EXT);
  if (!found.length) return;
  project = { html: '', css: '', javascript: '' };
  found.forEach(b => project[b.lang] += b.code);
  store('draft', project); location.hash = 'editor';
}

const VIEWS = {
home() {
  const cards = PAGES.slice(1, 7).map(p => `<a class="card" href="#${p}"><h3>${T(p)}</h3></a>`).join('');
  $('#main').innerHTML = `<section class="hero"><div><h1>${T('title')}</h1><p class="muted">${T('sub')}</p><div class="row"><button class="pri" id="go">${T('start')}</button><button id="ex">${T('explore')}</button></div></div><pre><code id="demo" class="caret"></code></pre></section>
  <div class="grid" id="features">${cards}</div>
  <div class="grid" style="margin-top:28px">${[['how','how_t'],['why','why_t'],['faq_q','faq_a']].map(([a,b]) => `<section class="card"><h2>${T(a)}</h2><p>${T(b)}</p></section>`).join('')}<section class="card"><h2>${T('langs')}</h2><p>HTML, CSS, JavaScript</p></section></div>
  <footer class="muted"><p><b>CodeGenius</b> © 2026. <a href="#about">${T('about')}</a></p></footer>`;
  $('#go').onclick = () => location.hash = 'editor';
  $('#ex').onclick = () => $('#features').scrollIntoView({ behavior: 'smooth' });
  const snippet = "const idea = 'your project';\n\nfunction build(idea) {\n  return code(idea)\n    .fix()\n    .ship();\n}", demo = $('#demo'); let i = 0;
  const type = () => { if (!demo.isConnected) return; demo.textContent = snippet.slice(0, ++i); if (i < snippet.length) setTimeout(type, 45); }; type();
},
tool(name) {
  $('#main').innerHTML = `<h1>${T(name)}</h1><div class="row">${langSelect('pl')}</div><textarea id="in" placeholder="${T('input')}"></textarea><div class="row" id="acts"></div><div id="out" aria-live="polite"></div>`;
  result = '';
  const run = btn(T('run'), async () => {
    const code = $('#in').value.trim(), lang = $('#pl').value, out = $('#out');
    if (!code) return toast(T('empty'));
    run.disabled = true; out.textContent = T('wait'); result = '';
    try {
      const text = AI.ready() ? await AI.ask(TASKS[name], [{ role: 'user', content: `Language: ${lang}\n${code}` }]) : await localTool(name, code, lang);
      if (!out.isConnected) return;
      result = text; render(out, text);
      if (!AI.ready()) out.prepend(el('p', T('local'), 'muted'));
    } catch (e) { out.textContent = `${T('fail')}: ${e.message}`; }
    finally { run.disabled = false; }
  }, 'pri');
  const codeOnly = () => blocks(result).map(b => b.code).join('\n') || result;
  $('#acts').append(run, btn(T('again'), () => run.click()), btn(T('copy'), () => copy(codeOnly())), btn(T('download'), () => download(name + '.' + (blocks(result).length === 1 ? EXT[blocks(result)[0].lang] || 'txt' : 'txt'), blocks(result).length === 1 ? codeOnly() : result)), btn(T('clear'), () => { $('#in').value = ''; $('#out').textContent = ''; result = ''; }));
  if (name === 'generator') $('#acts').append(btn(T('toed'), () => toEditor(result)));
},
chat() {
  let history = load('chat', []);
  $('#main').innerHTML = `<h1>${T('chat')}</h1><div class="row" id="top"></div><div id="log" aria-live="polite"></div><textarea id="in" style="min-height:90px" placeholder="${T('input')}"></textarea><div class="row" id="acts"></div>`;
  const draw = () => { const log = $('#log'); log.textContent = ''; history.forEach(m => { const c = el('div', '', 'card'), body = el('div'); c.append(el('b', m.role === 'user' ? T('you') : 'CodeGenius'), body, btn(T('copy'), () => copy(m.content))); render(body, m.content); log.append(c); }); };
  const send = btn(T('send'), async () => {
    const text = $('#in').value.trim();
    if (!text) return toast(T('empty'));
    if (!AI.ready()) return toast(T('nomodel'));
    const next = [...history, { role: 'user', content: text }];
    send.disabled = true; send.textContent = T('wait');
    try {
      const reply = await AI.ask(TASKS.chat, next.slice(-20));
      history = [...next, { role: 'assistant', content: reply }]; store('chat', history);
      if ($('#log')) { $('#in').value = ''; draw(); }
    } catch (e) { toast(`${T('fail')}: ${e.message}`); }
    finally { send.disabled = false; send.textContent = T('send'); }
  }, 'pri');
  const reset = () => { if (history.length && !confirm(T('sure'))) return; history = []; store('chat', history); draw(); };
  $('#top').append(btn(T('newchat') + ' / ' + T('clear'), reset)); $('#acts').append(send); draw();
},
editor() {
  $('#main').innerHTML = `<h1>${T('editor')}</h1><div class="row" id="acts"></div><div class="grid">${Object.keys(EXT).map(k => `<div><b>${EXT[k].toUpperCase()}</b><textarea id="ed_${k}"></textarea></div>`).join('')}</div><p id="err" role="alert"></p><iframe id="view" sandbox="allow-scripts allow-modals" title="Preview"></iframe>`;
  const run = () => {
    $('#err').textContent = '';
    const hook = `<script>onerror=(m,s,l)=>parent.postMessage({cgError:m+' ('+l+')'},'*')<\/script>`;
    $('#view').srcdoc = `<!doctype html><meta charset="utf-8">${hook}<style>${project.css}</style>${project.html}<script>${project.javascript.replace(/<\/script/gi, '<\\/script')}<\/script>`;
  };
  let timer;
  Object.entries({ html: 'htmlmixed', css: 'css', javascript: 'javascript' }).forEach(([k, mode]) => {
    const cm = editors[k] = CodeMirror.fromTextArea($('#ed_' + k), { mode, lineNumbers: true, autoCloseBrackets: true, indentUnit: 2, lineWrapping: true });
    cm.setValue(project[k] || '');
    cm.on('change', () => { project[k] = cm.getValue(); clearTimeout(timer); timer = setTimeout(() => { store('draft', project); if ($('#auto')?.checked) run(); }, 600); });
  });
  const auto = el('label'); auto.innerHTML = `<input type="checkbox" id="auto" style="width:auto"> ${T('auto')}`;
  $('#acts').append(btn('▶ ' + T('run'), run, 'pri'), auto, btn(T('save'), saveProject), btn(T('reset'), () => { if (confirm(T('reset') + '?')) { project = { ...START }; store('draft', project); route(); } }), btn(T('full'), () => $('#view').requestFullscreen?.()));
  run();
},
formatter() {
  $('#main').innerHTML = `<h1>${T('formatter')}</h1><div class="row">${langSelect('pl')}<label>${T('indent')} <select id="tab"><option>2</option><option>4</option></select></label></div><textarea id="in" placeholder="${T('input')}"></textarea><div class="row" id="acts"></div>`;
  $('#acts').append(btn(T('format'), async () => { try { $('#in').value = await prettify($('#in').value, $('#pl').value, +$('#tab').value); } catch (e) { toast(e.message); } }, 'pri'), btn(T('copy'), () => copy($('#in').value)), btn(T('download'), () => download('formatted.' + EXT[$('#pl').value], $('#in').value)), btn(T('clear'), () => $('#in').value = ''));
},
converter() {
  $('#main').innerHTML = `<h1>${T('converter')}</h1><div class="row">${langSelect('from')} → ${langSelect('to')}</div><div class="grid"><textarea id="in" placeholder="${T('input')}"></textarea><textarea id="res" readonly></textarea></div><div class="row" id="acts"></div>`;
  $('#from').value = 'html';
  const go = btn(T('convert'), async () => {
    const code = $('#in').value, from = $('#from').value, to = $('#to').value, res = $('#res');
    if (!code.trim()) return toast(T('empty'));
    go.disabled = true; res.value = T('wait');
    try {
      if (from === to) res.value = code;
      else if (to === 'javascript' && from === 'html') res.value = `document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(code)});`;
      else if (to === 'javascript' && from === 'css') res.value = `const style = document.createElement('style');\nstyle.textContent = ${JSON.stringify(code)};\ndocument.head.append(style);`;
      else if (AI.ready()) { const t = await AI.ask(TASKS.converter, [{ role: 'user', content: `From ${from} to ${to}:\n${code}` }]); res.value = blocks(t)[0]?.code || t; }
      else res.value = T('nomodel');
    } catch (e) { res.value = `${T('fail')}: ${e.message}`; }
    finally { go.disabled = false; }
  }, 'pri');
  $('#acts').append(go, btn(T('copy'), () => copy($('#res').value)), btn(T('download'), () => download('converted.' + EXT[$('#to').value], $('#res').value)));
},
projects() {
  $('#main').innerHTML = `<h1>${T('projects')}</h1><div class="row" id="acts"></div><input type="file" id="file" accept=".json" hidden><div class="grid" id="list"></div>`;
  const list = load('projects', []), commit = () => { store('projects', list); route(); };
  $('#acts').append(btn(T('create'), () => { const name = prompt(T('name'))?.trim(); if (!name) return; list.push({ id: Date.now(), name, ...START }); commit(); }, 'pri'), btn(T('import'), () => $('#file').click()));
  $('#file').onchange = async e => {
    try {
      const p = JSON.parse(await e.target.files[0].text());
      if (!['name', 'html', 'css', 'javascript'].every(k => typeof p[k] === 'string')) throw new Error('Invalid file');
      list.push({ id: Date.now(), name: p.name, html: p.html, css: p.css, javascript: p.javascript }); commit();
    } catch (err) { toast(err.message); }
  };
  if (!list.length) $('#list').append(el('p', T('none'), 'muted'));
  list.forEach((p, i) => {
    const card = el('div', '', 'card'), row = el('div', '', 'row');
    row.append(btn(T('open'), () => { project = { ...p }; store('draft', project); location.hash = 'editor'; }, 'pri'),
      btn(T('rename'), () => { const n = prompt(T('name'), p.name)?.trim(); if (n) { p.name = n; commit(); } }),
      btn(T('dup'), () => { list.push({ ...p, id: Date.now(), name: p.name + ' (2)' }); commit(); }),
      btn(T('export'), () => download(p.name + '.json', JSON.stringify(p, null, 2))),
      btn(T('del'), () => { if (confirm(T('sure'))) { list.splice(i, 1); if (project.id === p.id) delete project.id; store('draft', project); commit(); } }));
    card.append(el('h3', p.name), row); $('#list').append(card);
  });
},
settings() {
  $('#main').innerHTML = `<h1>${T('settings')}</h1><div class="card"><label>${T('endpoint')}<input id="url" placeholder="http://localhost:11434/v1/chat/completions"></label><label>${T('model')}<input id="model" placeholder="qwen2.5-coder:7b"></label><p class="muted">${T('keyn')}</p><div class="row" id="acts"></div></div>`;
  $('#url').value = AI.cfg.url; $('#model').value = AI.cfg.model;
  $('#acts').append(btn(T('save'), () => { AI.cfg = { url: $('#url').value.trim(), model: $('#model').value.trim() }; if (store('cfg', AI.cfg)) toast(T('saved')); }, 'pri'));
},
about() { $('#main').innerHTML = `<h1>CodeGenius</h1><p>Code Smarter. Build Faster.</p>${['why_t','faq_a','privacy','terms'].map(k => `<p class="card">${T(k)}</p>`).join('')}`; }
};

function saveProject() {
  const list = load('projects', []);
  let item = list.find(p => p.id === project.id);
  if (!item) { const name = prompt(T('name'))?.trim(); if (!name) return; item = { id: Date.now(), name }; list.push(item); }
  Object.assign(item, { html: project.html, css: project.css, javascript: project.javascript });
  project.id = item.id;
  if (store('projects', list) && store('draft', project)) toast(T('saved'));
}
function route() {
  const page = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  editors = {};
  document.documentElement.lang = ['uz','ru','en'][LANG]; $('#lang').value = LANG;
  $('#nav').innerHTML = PAGES.map(p => `<a href="#${p}" class="${p === page ? 'on' : ''}">${T(p)}</a>`).join('');
  $('#nav').classList.remove('open');
  VIEWS[page] ? VIEWS[page]() : VIEWS.tool(page);
}
$('#menu').onclick = () => $('#nav').classList.toggle('open');
$('#lang').onchange = e => { LANG = +e.target.value; store('lang', LANG); route(); };
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; theme(t); store('theme', t); };
addEventListener('hashchange', route);
addEventListener('message', e => { if (e.source === $('#view')?.contentWindow && e.data?.cgError && $('#err')) $('#err').textContent = e.data.cgError; });
addEventListener('keydown', e => {
  if (e.key === 'Escape') $('#nav').classList.remove('open');
  if (!e.ctrlKey && !e.metaKey) return;
  if (e.key === 'Enter') { e.preventDefault(); $('#main .pri')?.click(); }
  else if (e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(); }
  else if (e.shiftKey && e.key.toLowerCase() === 'c') { e.preventDefault(); copy($('#res')?.value || result || Object.values(project).filter(v => typeof v === 'string').join('\n\n')); }
});
route();
