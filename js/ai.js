const AI = {
  cfg: { url: '', model: '' },
  ready() { return !!(this.cfg.url && this.cfg.model); },
  async ask(task, messages) {
    const sys = `You are CodeGenius, a coding assistant for HTML, CSS and JavaScript. Reply in ${['Uzbek','Russian','English'][LANG]}. Put code in fenced blocks with a language tag. ${task}`;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 90000);
    try {
      const r = await fetch(this.cfg.url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.cfg.model, messages: [{ role: 'system', content: sys }, ...messages] }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const text = (await r.json())?.choices?.[0]?.message?.content;
      if (typeof text !== 'string') throw new Error('Invalid response');
      return text;
    } finally { clearTimeout(timer); }
  }
};
const TASKS = {
  generator: 'Generate clean working code. Use separate html, css and javascript blocks.',
  bug: 'Find bugs. Sections: detected error, location, why, solution, fixed code.',
  explain: 'Explain simply: overview, line by line, functions, complexity.',
  optimize: 'Optimize without changing behavior. Give optimized code, performance, readability and best-practice notes.',
  review: 'Review: quality, bugs, security, performance, readability score out of 10, best practices. Do not claim security is guaranteed.',
  chat: 'Help with frontend development, debugging and programming education.',
  converter: 'Convert the code to the target language. If that is not meaningful, say why.'
};
const PARSER = { javascript: 'babel', css: 'css', html: 'html' };
const prettify = (code, lang, tab = 2) => prettier.format(code, { parser: PARSER[lang], plugins: Object.values(prettierPlugins), tabWidth: tab });
const TEMPLATES = {
  navbar: '```html\n<nav class="nav"><b>Logo</b><a href="#">Home</a><a href="#">About</a></nav>\n```\n```css\n.nav{display:flex;flex-wrap:wrap;gap:16px;padding:16px;background:#111827}\n.nav b{margin-right:auto;color:#fff}.nav a{color:#c7d2fe}\n```',
  button: '```html\n<button class="btn">Click me</button>\n```\n```css\n.btn{padding:12px 24px;border:0;border-radius:8px;background:#6366f1;color:#fff}\n```\n```javascript\ndocument.querySelector(".btn").onclick = e => e.target.textContent = "OK!";\n```',
  card: '```html\n<article class="card"><h2>Title</h2><p>Text</p></article>\n```\n```css\n.card{max-width:320px;padding:24px;border:1px solid #ddd;border-radius:16px;font-family:sans-serif}\n```'
};
// Offline fallbacks (no model)
async function localTool(tool, code, lang) {
  if (tool === 'generator') {
    const key = Object.keys(TEMPLATES).find(k => code.toLowerCase().includes(k));
    if (!key) throw new Error(T('nomodel'));
    return TEMPLATES[key];
  }
  let error = '';
  try { await prettify(code, lang); } catch (e) { error = e.message; }
  if (error) return `${T('serr')}:\n${error}`;
  if (tool === 'bug') return T('ok');
  const count = re => (code.match(re) || []).length;
  const stats = `${T('lines')}: ${code.split('\n').length}\n${T('funcs')}: ${count(/\bfunction\b|=>/g)}\n${T('loops')}: ${count(/\b(for|while)\b|\.forEach\(/g)}`;
  if (tool === 'explain') return `${T('ok')}\n${stats}`;
  const tips = [[/\bvar\b/, 'var → let / const'], [/[^=!]==[^=]/, '== → ==='], [/innerHTML\s*=/, 'innerHTML → textContent (XSS)'], [/\beval\(/, 'eval() ✕'], [/console\.log/, 'console.log ✕'], [/!important/, '!important ✕'], [/<img(?![^>]*\balt=)/i, '<img alt="">']].filter(([re]) => re.test(code)).map(t => '• ' + t[1]);
  if (tool === 'optimize') return `${tips.join('\n')}\n\`\`\`${lang}\n${await prettify(code, lang)}\n\`\`\``;
  const score = Math.max(1, 10 - tips.length - code.split('\n').filter(l => l.length > 100).length);
  return `${stats}\n${T('score')}: ${score}/10\n${tips.join('\n')}\n${T('nosec')}`;
}
