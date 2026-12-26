// Admin panel. Client-side only: the password hides the UI, it does not protect data.
Object.assign(DICT, {
  admin:['Admin panel','Админ панель','Admin Panel'],
  a_warn:['Bu panel faqat shu brauzer ma’lumotlarini boshqaradi. Parol haqiqiy himoya emas.','Панель управляет только данными этого браузера. Пароль не является настоящей защитой.','This panel manages this browser’s data only. The password is not real security.'],
  a_new:['Admin paroli o‘ylab toping (kamida 6 belgi)','Придумайте пароль админа (мин. 6 символов)','Create an admin password (min. 6 characters)'],
  a_pass:['Parol','Пароль','Password'],a_in:['Kirish','Войти','Log in'],a_out:['Chiqish','Выйти','Log out'],a_bad:['Parol noto‘g‘ri yoki juda qisqa','Неверный или слишком короткий пароль','Wrong or too short password'],
  a_stats:['Statistika','Статистика','Statistics'],a_runs:['Vositalar ishlatilishi','Запуски инструментов','Tool runs'],a_msgs:['Chat xabarlari','Сообщения чата','Chat messages'],
  a_ann:['E’lon (barcha sahifalarda ko‘rinadi)','Объявление (на всех страницах)','Announcement (shown on all pages)'],
  a_tpl:['Generator shablonlari','Шаблоны генератора','Generator templates'],a_key:['Kalit so‘z','Ключевое слово','Keyword'],a_code:['Kod (```html bloklari bilan)','Код (в блоках ```html)','Code (in ```html blocks)'],
  a_data:['Ma’lumotlar','Данные','Data'],a_backup:['Zaxira nusxa','Резервная копия','Backup'],a_wipe:['Hammasini o‘chirish','Удалить всё','Delete everything']
});
PAGES.push('admin');
const addTemplates = () => load('tpl', []).forEach(([k, v]) => TEMPLATES[k] = v);
const builtIn = Object.keys(TEMPLATES);
addTemplates();
// usage counters
const bump = name => { const s = load('stats', {}); s[name] = (s[name] || 0) + 1; store('stats', s); };
const baseLocal = localTool, baseAsk = AI.ask.bind(AI);
localTool = (tool, code, lang) => { bump(tool); return baseLocal(tool, code, lang); };
AI.ask = (task, messages) => { bump(Object.keys(TASKS).find(k => TASKS[k] === task) || 'ai'); return baseAsk(task, messages); };
// announcement
const baseRoute = route;
removeEventListener('hashchange', route);
route = () => { baseRoute(); const text = load('ann', ''); if (text) $('#main').prepend(el('p', text, 'card')); };
addEventListener('hashchange', route);
$('#lang').onchange = e => { LANG = +e.target.value; store('lang', LANG); route(); };

const hash = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
let logged = false;

VIEWS.admin = () => {
  const main = $('#main');
  main.innerHTML = `<h1>${T('admin')}</h1><p class="muted">${T('a_warn')}</p><div id="box"></div>`;
  const box = $('#box');
  if (!logged) {
    const saved = load('admin', '');
    box.className = 'card';
    box.innerHTML = `<label>${T(saved ? 'a_pass' : 'a_new')}<input type="password" id="pw"></label><div class="row" id="acts"></div>`;
    const login = btn(T('a_in'), async () => {
      const pw = $('#pw').value;
      if (!crypto.subtle) return toast('HTTPS / localhost');
      if (pw.length < 6) return toast(T('a_bad'));
      const h = await hash(pw);
      if (saved && h !== saved) return toast(T('a_bad'));
      if (!saved && !store('admin', h)) return;
      logged = true; route();
    }, 'pri');
    $('#acts').append(login);
    $('#pw').onkeydown = e => { if (e.key === 'Enter') login.click(); };
    return;
  }
  const stats = load('stats', {});
  box.innerHTML = `<div class="grid">
    <section class="card"><h2>${T('a_stats')}</h2><p>${T('projects')}: ${load('projects', []).length}<br>${T('a_msgs')}: ${load('chat', []).length}</p><h3>${T('a_runs')}</h3><div id="runs"></div></section>
    <section class="card"><h2>${T('a_ann')}</h2><textarea id="ann" style="min-height:90px"></textarea><div class="row" id="annActs"></div></section>
    <section class="card"><h2>${T('a_tpl')}</h2><input id="key" placeholder="${T('a_key')}"><textarea id="code" placeholder="${T('a_code')}"></textarea><div class="row" id="tplActs"></div><div id="tpls"></div></section>
    <section class="card"><h2>${T('a_data')}</h2><div class="row" id="data"></div></section></div>`;
  Object.entries(stats).forEach(([k, n]) => $('#runs').append(el('div', `${DICT[k] ? T(k) : k}: ${+n}`)));
  $('#ann').value = load('ann', '');
  $('#annActs').append(btn(T('save'), () => { if (store('ann', $('#ann').value.trim())) { route(); toast(T('saved')); } }, 'pri'));
  const list = load('tpl', []);
  $('#tplActs').append(btn(T('save'), () => {
    const k = $('#key').value.trim().toLowerCase(), v = $('#code').value.trim();
    if (!k || !v || builtIn.includes(k)) return toast(T('empty'));
    if (store('tpl', [...list.filter(t => t[0] !== k), [k, v]])) { addTemplates(); route(); }
  }, 'pri'));
  list.forEach(([k, v]) => {
    const row = el('div', '', 'row');
    row.append(el('b', k),
      btn(T('open'), () => { $('#key').value = k; $('#code').value = v; }),
      btn(T('del'), () => { if (!confirm(T('sure'))) return; if (store('tpl', list.filter(t => t[0] !== k))) { delete TEMPLATES[k]; route(); } }));
    $('#tpls').append(row);
  });
  const keys = () => Object.keys(localStorage).filter(k => k.startsWith('cg_'));
  $('#data').append(
    btn(T('a_backup'), () => download('codegenius-backup.json', JSON.stringify(Object.fromEntries(keys().filter(k => k !== 'cg_admin').map(k => [k, localStorage.getItem(k)])), null, 2))),
    btn(T('a_wipe'), () => { if (confirm(T('sure'))) { keys().forEach(k => localStorage.removeItem(k)); location.hash = 'home'; location.reload(); } }),
    btn(T('a_out'), () => { logged = false; route(); }));
};
route();
