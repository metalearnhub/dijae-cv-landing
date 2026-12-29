/* Dijae CRM — contacts, custom fields, tags, dashboard. Data: Supabase edge function "crm" (project qbubwemdvwflxvxwesrl).
   Contacts are the same records the newsletter sends to (table nl_subscribers). */
(function () {
'use strict';
var API = 'https://qbubwemdvwflxvxwesrl.supabase.co/functions/v1/crm';
var TOK = ''; try { TOK = localStorage.getItem('crm_token') || ''; } catch (e) {}
var FIELDS = [], STATS = null, PIPES = [], PIPE = null, DEALS = [];
try { PIPE = +localStorage.getItem('crm_pipe') || null; } catch (e) {}
var L = { q: '', status: '', tag: '', sort: 'created_at', page: 0, size: 50, rows: [], total: 0, sel: {} };
var STD = [['email', 'Email'], ['first_name', 'First name'], ['last_name', 'Last name'], ['phone', 'Phone'], ['company', 'Company'], ['tags', 'Tags']];

function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function fmtD(s) { if (!s) return ''; var d = new Date(s); return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }); }
function fmtDT(s) { if (!s) return ''; var d = new Date(s); return d.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
function num(n) { return (n || 0).toLocaleString('en-US'); }
var tt; function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2600); }

function api(action, body, ep) {
  body = Object.assign({ action: action }, body || {});
  return fetch(ep || API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + TOK }, body: JSON.stringify(body) })
    .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
    .then(function (x) {
      if (x.s === 401 && action !== 'verify') { TOK = ''; try { localStorage.removeItem('crm_token'); } catch (e) {} login(); throw new Error('Signed out'); }
      if (x.s >= 400) throw new Error(x.d && x.d.error || ('Error ' + x.s));
      return x.d;
    });
}

/* ---------------- login ---------------- */
function login(sent) {
  $('#app').innerHTML = '<div class="login"><form id="lf" autocomplete="off"><h1>DIJAE · <span>CRM</span></h1>' +
    (sent ? '<p class="note">We emailed a 6-digit code to ' + esc(sent) + '. It expires in 10 minutes.</p><input class="in code" id="code" inputmode="numeric" maxlength="6" placeholder="••••••" autofocus><div class="err" id="le"></div><button class="btn pri" type="submit">Sign in</button><button class="btn" type="button" id="again">Send a new code</button>'
      : '<p class="note">Private. A sign-in code goes to your Gmail.</p><div class="err" id="le"></div><button class="btn pri" type="submit" id="send">Email me a code</button>') +
    '</form></div>';
  var f = $('#lf');
  if (!sent) {
    f.onsubmit = function (e) { e.preventDefault(); var b = $('#send'); b.disabled = true; b.textContent = 'Sending…';
      api('request_code').then(function (d) { login(d.to); }).catch(function (er) { b.disabled = false; b.textContent = 'Email me a code'; $('#le').textContent = er.message; }); };
  } else {
    $('#again').onclick = function () { login(); };
    f.onsubmit = function (e) { e.preventDefault(); var c = $('#code').value.replace(/\D/g, ''); if (c.length < 6) { $('#le').textContent = 'Enter all 6 digits.'; return; }
      api('verify', { code: c }).then(function (d) { TOK = d.token; try { localStorage.setItem('crm_token', TOK); } catch (e) {} boot(); }).catch(function (er) { $('#le').textContent = er.message; }); };
  }
}

/* ---------------- shell + routing ---------------- */
// [route, desktop label, mobile label, icon, on mobile tab bar]
var ICON = {
  dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  apps: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.7.8 2.8 2.6 3 5.2"/>',
  pipelines: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
  fields: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  sequences: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5"/>',
  barista: '<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/>'
};
function ico(k) { return '<svg class="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>'; }
var NAV = [['dashboard', 'Dashboard', 'Home', 1], ['contacts', 'Contacts', 'Contacts', 1], ['pipelines', 'Pipelines', 'Deals', 1], ['apps', 'Apps', 'Apps', 1], ['barista', 'Barista City', 'Barista City', 0], ['fields', 'Fields', 'Fields', 0], ['sequences', 'Sequences', 'Sequences', 0]];
function signOut() { api('signout').catch(function () {}).then(function () { TOK = ''; try { localStorage.removeItem('crm_token'); } catch (e) {} closeLayer(); login(); }); }
function shell() {
  $('#app').innerHTML = '<div class="shell"><aside class="side"><div class="brand">DIJAE · <span>CRM</span></div>' +
    NAV.map(function (n) { return '<a class="nav" href="#/' + n[0] + '" data-r="' + n[0] + '">' + ico(n[0]) + '<span>' + n[1] + '</span>' + (n[0] === 'sequences' ? '<small>next</small>' : '') + '</a>'; }).join('') +
    '<div class="foot">Signed in<br><button id="so">Sign out</button></div></aside>' +
    '<header class="mbar"><span class="brand">DIJAE · <span>CRM</span></span></header>' +
    '<main id="main"></main>' +
    '<nav class="tabbar" aria-label="Main">' +
    NAV.filter(function (n) { return n[3]; }).map(function (n) { return '<a class="tab" href="#/' + n[0] + '" data-r="' + n[0] + '"><span class="tb-i">' + ico(n[0]) + '</span><span class="tb-l">' + n[2] + '</span></a>'; }).join('') +
    '<button class="tab" type="button" id="more" data-r="more" aria-haspopup="dialog"><span class="tb-i">' + ico('more') + '</span><span class="tb-l">More</span></button></nav></div>';
  $('#so').onclick = signOut;
  $('#more').onclick = moreSheet;
}
function moreSheet() {
  var d = layer('<div class="sheet-grip" aria-hidden="true"></div><div class="dh"><h2>More</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db sheet-list">' +
    NAV.filter(function (n) { return !n[3]; }).map(function (n) { return '<a class="srow" href="#/' + n[0] + '">' + ico(n[0]) + '<span>' + n[1] + '</span>' + (n[0] === 'sequences' ? '<small>next</small>' : '') + '</a>'; }).join('') +
    '<button class="srow danger" type="button" id="so2m">' + ico('out') + '<span>Sign out</span></button></div>', 'modal sheet');
  $('#so2m', d).onclick = signOut;
}
function route() {
  var r = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/')[0];
  $$('.nav,.tab').forEach(function (a) { a.classList.toggle('on', a.dataset.r === r || (a.dataset.r === 'more' && (r === 'fields' || r === 'sequences' || r === 'barista'))); });
  window.scrollTo(0, 0);
  var m = $('#main'); if (!m) return;
  if (r === 'contacts') return contacts();
  if (r === 'fields') return fieldsView();
  if (r === 'pipelines') return pipelines();
  if (r === 'apps') return appsView();
  if (r === 'barista') return baristaView();
  if (r === 'sequences') return soon('Email sequences and flows', ['Steps like email → wait 2 days → email, started by a tag, a form or a pipeline stage', 'Per-step stats: sent, failed, unsubscribed', 'Takes over the welcome series and the weekly digest and story emails']);
  return dashboard();
}
function soon(t, items) {
  $('#main').innerHTML = '<div class="head"><h1>' + esc(t) + '</h1></div><div class="soon"><h2>Coming in the next build</h2><p class="note">This screen is planned and not built yet.</p><ul>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
}

/* ---------------- dashboard ---------------- */
function dashboard() {
  var m = $('#main');
  m.innerHTML = '<div class="head"><h1>Dashboard</h1><button class="btn" id="rf">Refresh</button></div><div id="dash"><p class="note">Loading…</p></div>';
  $('#rf').onclick = dashboard;
  loadPipes().catch(function () {}).then(function () { return api('stats'); }).then(function (s) {
    STATS = s;
    var daily = s.daily || [], max = Math.max.apply(null, daily.map(function (d) { return d.n; }).concat([1]));
    var total = s.total || 0;
    var src = (s.sources || []), tags = (s.tags || []), bc = (s.broadcasts || []);
    var srcMax = Math.max.apply(null, src.map(function (x) { return x.n; }).concat([1]));
    $('#dash').innerHTML = '<div id="appstrip"></div>' +
      '<div class="kpis">' +
      kpi('Contacts', s.total, num(s.new7) + ' new this week') +
      kpi('Subscribed', s.subscribed, total ? Math.round(s.subscribed / total * 100) + '% of contacts' : '') +
      kpi('Leads', s.leads, 'Not on the newsletter') +
      kpi('Emails sent (30 days)', s.sent30, num(s.failed30) + ' failed · ' + num(s.unsubscribed) + ' unsubscribed total') +
      '</div>' + dealsDash(s.deals) +
      '<div class="dash2"><div class="card"><h2>New contacts, last 30 days</h2><div class="chart">' +
      daily.map(function (d) { return '<div class="b" style="height:' + Math.max(2, Math.round(d.n / max * 100)) + '%" title="' + esc(d.d) + ': ' + d.n + '"></div>'; }).join('') +
      '</div><div class="axis"><span>' + esc(daily[0] ? fmtD(daily[0].d) : '') + '</span><span>' + num(s.new30) + ' in 30 days</span><span>Today</span></div></div>' +
      '<div class="card"><h2>Top sources</h2><div class="rows">' + (src.length ? src.map(function (x) { return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between"><span>' + esc(x.source) + '</span><b>' + num(x.n) + '</b></div><div class="meter"><i style="width:' + Math.round(x.n / srcMax * 100) + '%"></i></div></div>'; }).join('') : '<p class="note">No contacts yet.</p>') + '</div></div></div>' +
      '<div class="dash2"><div class="card"><h2>Recent newsletter sends</h2>' + (bc.length ? '<div class="rows">' + bc.map(function (b) { return '<div class="r"><span><span class="pill">' + esc(b.kind) + '</span>' + esc(b.subject) + '</span><span><b>' + num(b.sent) + '</b> sent' + (b.failed ? ' · ' + b.failed + ' failed' : '') + ' · ' + esc(b.status) + ' · ' + esc(fmtD(b.sent_at || b.send_at)) + '</span></div>'; }).join('') + '</div>' : '<p class="note">No newsletter sends yet. The Friday digest and Tuesday story emails will show here.</p>') + '</div>' +
      '<div class="card"><h2>Tags</h2>' + (tags.length ? tags.map(function (t) { return '<a class="pill" href="#/contacts" data-tag="' + esc(t.tag) + '">' + esc(t.tag) + ' · ' + num(t.n) + '</a>'; }).join('') : '<p class="note">No tags yet.</p>') + '</div></div>';
    appStrip();
    $$('#dash [data-tag]').forEach(function (a) { a.onclick = function () { L.tag = a.dataset.tag; L.page = 0; }; });
  }).catch(function (e) { $('#dash').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function kpi(l, n, s) { return '<div class="card kpi"><div class="l">' + esc(l) + '</div><div class="n">' + num(n) + '</div><div class="s">' + esc(s || '') + '</div></div>'; }

/* ---------------- contacts ---------------- */
function contacts() {
  var m = $('#main');
  m.innerHTML = '<div class="head"><h1>Contacts</h1><button class="btn" id="exp">Export CSV</button><button class="btn" id="imp">Import CSV</button><button class="btn pri" id="add">Add contact</button></div>' +
    '<div class="bar"><input class="in search" id="q" type="search" placeholder="Search name, email, company, phone" value="' + esc(L.q) + '">' +
    '<select class="in" id="fs"><option value="">All statuses</option>' + ['subscribed', 'lead', 'unsubscribed', 'bounced'].map(function (s) { return '<option' + (L.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
    '<select class="in" id="ft"><option value="">All tags</option></select>' +
    '<select class="in" id="so2"><option value="created_at">Newest first</option><option value="updated_at">Recently updated</option><option value="first_name">Name A–Z</option><option value="email">Email A–Z</option></select></div>' +
    '<div id="bulk"></div><div id="list"><p class="note">Loading…</p></div>';
  $('#so2').value = L.sort;
  var qt; $('#q').oninput = function (e) { clearTimeout(qt); qt = setTimeout(function () { L.q = e.target.value; L.page = 0; load(); }, 300); };
  $('#fs').onchange = function (e) { L.status = e.target.value; L.page = 0; load(); };
  $('#ft').onchange = function (e) { L.tag = e.target.value; L.page = 0; load(); };
  $('#so2').onchange = function (e) { L.sort = e.target.value; L.page = 0; load(); };
  $('#add').onclick = function () { editContact(null); };
  $('#imp').onclick = importDlg;
  $('#exp').onclick = exportCsv;
  api('tags.list').then(function (d) { var s = $('#ft'); if (!s) return; s.innerHTML = '<option value="">All tags</option>' + (d.tags || []).map(function (t) { return '<option value="' + esc(t.tag) + '"' + (L.tag === t.tag ? ' selected' : '') + '>' + esc(t.tag) + ' (' + t.n + ')</option>'; }).join(''); }).catch(function () {});
  loadFields().then(load);
}
function loadFields() { return api('fields.list').then(function (d) { FIELDS = d.fields || []; }).catch(function () { FIELDS = []; }); }
function load() {
  api('contacts.list', { q: L.q, status: L.status, tag: L.tag, sort: L.sort, page: L.page, size: L.size }).then(function (d) {
    L.rows = d.rows || []; L.total = d.total || 0; L.sel = {}; drawList();
  }).catch(function (e) { $('#list').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function drawList() {
  var el = $('#list'); if (!el) return;
  if (!L.rows.length) { el.innerHTML = '<div class="card empty">' + (L.q || L.status || L.tag ? 'No contacts match.' : 'No contacts yet. Add one or import a CSV.') + '</div>'; drawBulk(); return; }
  el.innerHTML = '<div class="tblwrap"><table class="tbl"><thead><tr><th class="cb"><input type="checkbox" id="all" aria-label="Select all"></th><th>Contact</th><th class="hide-m">Company</th><th>Status</th><th class="hide-m">Tags</th><th class="hide-m">Source</th><th class="hide-m">Added</th></tr></thead><tbody>' +
    L.rows.map(function (c) {
      var name = [c.first_name, c.last_name].filter(Boolean).join(' ');
      return '<tr data-id="' + c.id + '"><td class="cb"><input type="checkbox" data-sel="' + c.id + '" aria-label="Select"></td><td class="who"><b>' + esc(name || c.email) + '</b>' + (name ? '<span>' + esc(c.email) + '</span>' : '') + '</td><td class="hide-m">' + esc(c.company || '') + '</td><td><span class="pill st-' + esc(c.status) + '">' + esc(c.status) + '</span></td><td class="hide-m">' + (c.tags || []).slice(0, 4).map(function (t) { return '<span class="pill">' + esc(t) + '</span>'; }).join('') + ((c.tags || []).length > 4 ? '<span class="pill">+' + (c.tags.length - 4) + '</span>' : '') + '</td><td class="hide-m">' + esc(c.source || '') + '</td><td class="hide-m">' + esc(fmtD(c.created_at)) + '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    '<div class="pager"><span>' + num(L.page * L.size + 1) + '–' + num(L.page * L.size + L.rows.length) + ' of ' + num(L.total) + '</span><button class="btn sm" id="pv"' + (L.page ? '' : ' disabled') + '>Previous</button><button class="btn sm" id="nx"' + ((L.page + 1) * L.size < L.total ? '' : ' disabled') + '>Next</button></div>';
  $('#pv').onclick = function () { L.page--; load(); };
  $('#nx').onclick = function () { L.page++; load(); };
  $('#all').onchange = function (e) { L.rows.forEach(function (c) { if (e.target.checked) L.sel[c.id] = 1; else delete L.sel[c.id]; }); $$('[data-sel]').forEach(function (x) { x.checked = e.target.checked; }); drawBulk(); };
  $$('tbody tr').forEach(function (tr) {
    tr.onclick = function (e) {
      var cb = e.target.closest('[data-sel]');
      if (cb) { if (cb.checked) L.sel[cb.dataset.sel] = 1; else delete L.sel[cb.dataset.sel]; drawBulk(); return; }
      if (e.target.closest('.cb')) return;
      openContact(+tr.dataset.id);
    };
  });
  drawBulk();
}
function drawBulk() {
  var ids = Object.keys(L.sel), el = $('#bulk'); if (!el) return;
  if (!ids.length) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="bulk">' + ids.length + ' selected <input class="in" id="btag" placeholder="tag" style="width:140px"><button class="btn sm" data-op="tag_add">Add tag</button><button class="btn sm" data-op="tag_remove">Remove tag</button><button class="btn sm" data-op="lead">Mark as lead</button><button class="btn sm" data-op="unsubscribe">Unsubscribe</button><button class="btn sm danger" data-op="delete">Delete</button></div>';
  $$('#bulk [data-op]').forEach(function (b) {
    b.onclick = function () {
      var op = b.dataset.op, tag = $('#btag').value.trim();
      if ((op === 'tag_add' || op === 'tag_remove') && !tag) { toast('Type a tag first'); return; }
      if (op === 'delete') { confirmBox('Delete ' + ids.length + ' contact' + (ids.length > 1 ? 's' : '') + '?', 'This removes them and their email history permanently. It cannot be undone. To stop emails but keep the record, use Unsubscribe instead.', 'Delete permanently', function () { api('contacts.delete', { ids: ids }).then(function (d) { toast(d.deleted + ' deleted'); load(); }).catch(function (e) { toast(e.message); }); }); return; }
      api('contacts.bulk', { ids: ids, op: op, tag: tag }).then(function (d) { toast(d.updated + ' updated'); load(); }).catch(function (e) { toast(e.message); });
    };
  });
}

/* contact drawer */
function closeLayer() { $$('.scrim,.drawer,.modal').forEach(function (x) { x.remove(); }); document.body.classList.remove('locked'); }
function layer(html, cls) {
  closeLayer();
  var s = document.createElement('div'); s.className = 'scrim'; s.onclick = closeLayer; document.body.appendChild(s);
  var d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.appendChild(d);
  document.body.classList.add('locked');
  $$('[data-close], a.srow', d).forEach(function (b) { b.addEventListener('click', closeLayer); });
  return d;
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLayer(); });
function confirmBox(title, msg, okLabel, fn) {
  var d = layer('<div class="dh" style="display:flex;padding:16px 20px;border-bottom:1px solid var(--line)"><h2 style="font-size:17px;margin-right:auto">' + esc(title) + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"><p>' + esc(msg) + '</p></div><div class="df" style="display:flex;gap:8px;justify-content:flex-end;padding:12px 20px;border-top:1px solid var(--line)"><button class="btn" data-close>Cancel</button><button class="btn pri" id="ok" style="background:var(--red);border-color:var(--red)">' + esc(okLabel) + '</button></div>', 'modal');
  $('#ok', d).onclick = function () { closeLayer(); fn(); };
}
function openContact(id) {
  var d = layer('<div class="dh"><h2>Loading…</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"></div>', 'drawer');
  Promise.all([api('contacts.get', { id: id }), FIELDS.length ? Promise.resolve() : loadFields()]).then(function (r) { drawContact(r[0], 'details'); }).catch(function (e) { $('.db', d).innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function drawContact(data, tab) {
  var c = data.contact, d = $('.drawer'); if (!d) return;
  var name = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.email;
  d.innerHTML = '<div class="dh"><h2>' + esc(name) + '</h2><span class="pill st-' + esc(c.status) + '">' + esc(c.status) + '</span><button class="x" data-close aria-label="Close">×</button></div>' +
    '<div class="db"><div class="tabs"><button data-t="details" class="' + (tab === 'details' ? 'on' : '') + '">Details</button><button data-t="activity" class="' + (tab === 'activity' ? 'on' : '') + '">Activity</button><button data-t="emails" class="' + (tab === 'emails' ? 'on' : '') + '">Emails (' + data.sends.length + ')</button><button data-t="deals" class="' + (tab === 'deals' ? 'on' : '') + '">Deals</button></div><div id="tb"></div></div>' +
    '<div class="df" id="df"></div>';
  $$('[data-close]', d).forEach(function (b) { b.onclick = closeLayer; });
  $$('.tabs button', d).forEach(function (b) { b.onclick = function () { drawContact(data, b.dataset.t); }; });
  var tb = $('#tb'), df = $('#df');
  if (tab === 'details') { tb.innerHTML = formHTML(c); wireForm(c); df.innerHTML = '<button class="btn danger" id="del" style="margin-right:auto">Delete</button><button class="btn" data-close>Close</button><button class="btn pri" id="sv">Save</button>'; $('[data-close]', df).onclick = closeLayer; $('#sv').onclick = function () { saveContact(c); }; $('#del').onclick = function () { confirmBox('Delete ' + c.email + '?', 'This removes the contact and their email history permanently. It cannot be undone. To stop emails but keep the record, set the status to unsubscribed.', 'Delete permanently', function () { api('contacts.delete', { ids: [c.id] }).then(function () { toast('Deleted'); load(); }).catch(function (e) { toast(e.message); }); }); }; }
  if (tab === 'activity') {
    tb.innerHTML = '<div style="display:flex;gap:8px"><input class="in" id="nt" placeholder="Add a note (call summary, next step…)"><button class="btn pri" id="an">Add</button></div><div class="tl" style="margin-top:8px">' +
      (data.activity.length ? data.activity.map(function (a) { return '<div class="e"><time>' + esc(fmtDT(a.at)) + '</time><div><span class="k">' + esc(a.kind) + '</span> · ' + esc(a.detail || '') + '</div></div>'; }).join('') : '<p class="note">No activity yet.</p>') +
      '<div class="e"><time>' + esc(fmtDT(c.created_at)) + '</time><div><span class="k">Joined</span> · source ' + esc(c.source || '—') + (c.consent_text ? ' · ' + esc(c.consent_text) : '') + '</div></div></div>';
    df.innerHTML = '<button class="btn" data-close>Close</button>'; $('[data-close]', df).onclick = closeLayer;
    $('#an').onclick = function () { var t = $('#nt').value.trim(); if (!t) return; api('contacts.note', { id: c.id, text: t }).then(function () { return api('contacts.get', { id: c.id }); }).then(function (x) { drawContact(x, 'activity'); toast('Note added'); }).catch(function (e) { toast(e.message); }); };
  }
  if (tab === 'deals') {
    tb.innerHTML = '<p class="note">Loading…</p>';
    df.innerHTML = '<button class="btn" data-close>Close</button><button class="btn pri" id="nd">New deal</button>'; $('[data-close]', df).onclick = closeLayer;
    $('#nd').onclick = function () { loadPipes().then(function () { dealDlg({ contact_id: c.id, contact: c, pipeline_id: (PIPES[0] || {}).id }); }); };
    Promise.all([api('deals.list', { contact_id: c.id }), loadPipes()]).then(function (r) {
      var ds = r[0].deals || [];
      tb.innerHTML = ds.length ? '<div class="tl">' + ds.map(function (d) { var p = pipeOf(d.pipeline_id), st = stageOf(p, d.stage); return '<div class="e" data-deal="' + d.id + '" style="cursor:pointer"><time>' + esc(p ? p.name : '') + '</time><div><b>' + esc(d.title) + '</b> · ' + money(d.value, d.currency) + ' <span class="pill ' + kindCls(st && st.kind) + '">' + esc(st ? st.name : d.stage) + '</span></div></div>'; }).join('') + '</div>' : '<p class="note">No deals with this contact yet.</p>';
      $$('[data-deal]', tb).forEach(function (e) { e.onclick = function () { dealDlg(ds.filter(function (x) { return x.id === +e.dataset.deal; })[0]); }; });
    }).catch(function (e) { tb.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  }
  if (tab === 'emails') {
    tb.innerHTML = '<div class="tl">' + (data.sends.length ? data.sends.map(function (s) { return '<div class="e"><time>' + esc(fmtDT(s.created_at)) + '</time><div><span class="pill ' + (s.status === 'sent' ? 'st-subscribed' : 'st-unsubscribed') + '">' + esc(s.status) + '</span> <b>' + esc(s.kind) + '</b> · ' + esc(s.subject || '') + (s.error ? '<div class="note">' + esc(s.error) + '</div>' : '') + '</div></div>'; }).join('') : '<p class="note">No emails sent to this contact yet.</p>') + '</div>';
    df.innerHTML = '<button class="btn" data-close>Close</button>'; $('[data-close]', df).onclick = closeLayer;
  }
}
function fieldInput(f, v) {
  var id = 'cf_' + f.key, val = esc(v || '');
  if (f.type === 'select') return '<select class="in" id="' + id + '"><option value=""></option>' + (f.options || []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  if (f.type === 'textarea') return '<textarea class="in" id="' + id + '">' + val + '</textarea>';
  var t = { number: 'number', date: 'date', url: 'url' }[f.type] || 'text';
  return '<input class="in" id="' + id + '" type="' + t + '" value="' + val + '">';
}
function formHTML(c) {
  c = c || { status: 'lead', tags: [], fields: {} };
  return '<div class="grid2"><div><label class="lb" for="f_first">First name</label><input class="in" id="f_first" value="' + esc(c.first_name || '') + '"></div><div><label class="lb" for="f_last">Last name</label><input class="in" id="f_last" value="' + esc(c.last_name || '') + '"></div></div>' +
    '<div><label class="lb" for="f_email">Email</label><input class="in" id="f_email" type="email" value="' + esc(c.email || '') + '"></div>' +
    '<div class="grid2"><div><label class="lb" for="f_phone">Phone</label><input class="in" id="f_phone" value="' + esc(c.phone || '') + '"></div><div><label class="lb" for="f_co">Company</label><input class="in" id="f_co" value="' + esc(c.company || '') + '"></div></div>' +
    '<div class="grid2"><div><label class="lb" for="f_status">Status</label><select class="in" id="f_status">' + ['lead', 'subscribed', 'unsubscribed', 'bounced'].map(function (s) { return '<option' + (c.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div><div><label class="lb" for="f_tags">Tags (comma separated)</label><input class="in" id="f_tags" value="' + esc((c.tags || []).join(', ')) + '"></div></div>' +
    '<label class="check" id="consentRow" hidden><input type="checkbox" id="f_consent"><span>This person opted in to receive my emails. (Required to mark someone as subscribed.)</span></label>' +
    (FIELDS.length ? '<div class="grid2">' + FIELDS.map(function (f) { return '<div' + (f.type === 'textarea' ? ' style="grid-column:1/-1"' : '') + '><label class="lb" for="cf_' + esc(f.key) + '">' + esc(f.label) + '</label>' + fieldInput(f, (c.fields || {})[f.key]) + '</div>'; }).join('') + '</div>' : '<p class="note">Add your own fields (budget, industry, timezone…) under <a href="#/fields" data-close>Fields</a>.</p>') +
    '<div><label class="lb" for="f_notes">Notes</label><textarea class="in" id="f_notes">' + esc(c.notes || '') + '</textarea></div>' +
    '<div class="err" id="fe"></div>';
}
function wireForm(c) {
  var wasSub = c && c.status === 'subscribed';
  var sync = function () { $('#consentRow').hidden = !($('#f_status').value === 'subscribed' && !wasSub); };
  $('#f_status').onchange = sync; sync();
  $$('a[data-close]').forEach(function (a) { a.onclick = closeLayer; });
}
function readForm(c) {
  var fields = {}; FIELDS.forEach(function (f) { var el = $('#cf_' + f.key); if (el && el.value !== '') fields[f.key] = el.value; });
  var keep = (c && c.fields) || {}; Object.keys(keep).forEach(function (k) { if (!FIELDS.some(function (f) { return f.key === k; })) fields[k] = keep[k]; });
  return { id: c && c.id, email: $('#f_email').value, first_name: $('#f_first').value, last_name: $('#f_last').value, phone: $('#f_phone').value, company: $('#f_co').value, status: $('#f_status').value, tags: $('#f_tags').value, notes: $('#f_notes').value, fields: fields, consent: $('#f_consent').checked };
}
function saveContact(c) {
  var body = readForm(c);
  api('contacts.save', { contact: body }).then(function (d) { toast(c ? 'Saved' : 'Contact added'); if (location.hash.indexOf('contacts') >= 0) load(); return api('contacts.get', { id: d.contact.id }); })
    .then(function (x) { if ($('.drawer')) drawContact(x, 'details'); })
    .catch(function (e) { var fe = $('#fe'); if (fe) fe.textContent = e.message; else toast(e.message); });
}
function editContact() {
  var d = layer('<div class="dh"><h2>Add contact</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"></div><div class="df"><button class="btn" data-close>Cancel</button><button class="btn pri" id="sv">Add contact</button></div>', 'drawer');
  (FIELDS.length ? Promise.resolve() : loadFields()).then(function () {
    $('.db', d).innerHTML = formHTML(null); wireForm(null);
    $$('[data-close]', d).forEach(function (b) { b.onclick = closeLayer; });
    $('#sv').onclick = function () { saveContact(null); };
  });
}

/* CSV */
function parseCSV(text) {
  var rows = [], row = [], f = '', q = false, i = 0, c;
  text = text.replace(/^﻿/, '');
  var sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (; i < text.length; i++) {
    c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row); row = []; }
    else f += c;
  }
  row.push(f); if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
  return rows;
}
function guess(h) {
  var k = h.toLowerCase().replace(/[^a-z]/g, '');
  if (/^(email|emailaddress|mail|eemail)$/.test(k)) return 'email';
  if (/^(firstname|first|fname|givenname|name|fullname)$/.test(k)) return 'first_name';
  if (/^(lastname|last|lname|surname|familyname)$/.test(k)) return 'last_name';
  if (/(phone|mobile|cell|contactnumber|whatsapp)/.test(k)) return 'phone';
  if (/(company|business|organization|organisation|brand)/.test(k)) return 'company';
  if (/^(tags|tag|labels|segments?)$/.test(k)) return 'tags';
  var f = FIELDS.filter(function (x) { return x.key.replace(/_/g, '') === k || x.label.toLowerCase().replace(/[^a-z]/g, '') === k; })[0];
  return f ? 'f:' + f.key : '';
}
function importDlg() {
  var d = layer('<div class="dh" style="display:flex;padding:16px 20px;border-bottom:1px solid var(--line)"><h2 style="font-size:17px;margin-right:auto">Import contacts from CSV</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db" id="ib"><p class="note">Pick a CSV file with a header row. You map the columns on the next step. Up to 5,000 rows per import.</p><input type="file" accept=".csv,text/csv" id="file" class="in"></div>', 'modal');
  (FIELDS.length ? Promise.resolve() : loadFields()).then(function () {
    $('#file', d).onchange = function (e) {
      var file = e.target.files[0]; if (!file) return;
      var r = new FileReader(); r.onload = function () { mapStep(parseCSV(String(r.result)), file.name); }; r.readAsText(file);
    };
  });
}
function mapStep(rows, fname) {
  var ib = $('#ib'); if (!ib) return;
  if (rows.length < 2) { ib.innerHTML = '<p class="err">The file has no data rows.</p>'; return; }
  var head = rows[0], data = rows.slice(1, 5001);
  var opts = '<option value="">Ignore</option>' + STD.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') + FIELDS.map(function (f) { return '<option value="f:' + esc(f.key) + '">Field: ' + esc(f.label) + '</option>'; }).join('');
  ib.innerHTML = '<p class="note"><b>' + esc(fname) + '</b> · ' + num(data.length) + ' rows' + (rows.length - 1 > 5000 ? ' (only the first 5,000 will be imported; split the file for the rest)' : '') + '</p>' +
    '<div class="map"><div class="h">Column</div><div class="h ex">Example</div><div class="h">Import as</div>' +
    head.map(function (h, i) { return '<div><code>' + esc(h || '(blank)') + '</code></div><div class="ex"><code>' + esc((data[0] || [])[i] || '') + '</code></div><div><select class="in" data-col="' + i + '">' + opts + '</select></div>'; }).join('') + '</div>' +
    '<div class="grid2"><div><label class="lb" for="itags">Add these tags to everyone (optional)</label><input class="in" id="itags" placeholder="e.g. old-list, 2026-import"></div><div><label class="lb" for="isrc">Source label</label><input class="in" id="isrc" value="import"></div></div>' +
    '<label class="check"><input type="checkbox" id="iopt"><span><b>Everyone in this file opted in to my emails.</b> They are added as <i>subscribed</i> and will receive the newsletter. Leave unticked to add them as <i>leads</i> (no emails).</span></label>' +
    '<div class="warn">Existing contacts are updated (name, phone, company, tags, fields) but their status never changes, so people who unsubscribed stay unsubscribed. Imported contacts do not get the welcome email.</div>' +
    '<div class="err" id="ie"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-close>Cancel</button><button class="btn pri" id="go">Import ' + num(Math.min(data.length, 5000)) + ' rows</button></div>';
  $$('[data-col]').forEach(function (s) { s.value = guess(head[+s.dataset.col] || ''); });
  $$('[data-close]', ib).forEach(function (b) { b.onclick = closeLayer; });
  $('#go').onclick = function () {
    var map = {}; $$('[data-col]').forEach(function (s) { if (s.value) map[s.dataset.col] = s.value; });
    if (!Object.keys(map).some(function (k) { return map[k] === 'email'; })) { $('#ie').textContent = 'Map one column to Email.'; return; }
    var out = data.map(function (r) { var o = { fields: {} }; Object.keys(map).forEach(function (i) { var t = map[i], v = (r[i] || '').trim(); if (!v) return; if (t.indexOf('f:') === 0) o.fields[t.slice(2)] = v; else if (t === 'first_name' && /\s/.test(v) && !Object.keys(map).some(function (k) { return map[k] === 'last_name'; })) { var p = v.split(/\s+/); o.first_name = p.shift(); o.last_name = p.join(' '); } else o[t] = v; }); return o; });
    var b = $('#go'); b.disabled = true; b.textContent = 'Importing…';
    api('contacts.import', { rows: out, opted_in: $('#iopt').checked, tags: $('#itags').value, source: $('#isrc').value }).then(function (d) {
      closeLayer(); toast(num(d.created) + ' added · ' + num(d.updated) + ' updated · ' + num(d.skipped) + ' skipped'); L.page = 0; load();
    }).catch(function (e) { b.disabled = false; b.textContent = 'Import'; $('#ie').textContent = e.message; });
  };
}
function csvCell(v) { v = v == null ? '' : (Array.isArray(v) ? v.join(', ') : String(v)); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function exportCsv() {
  toast('Preparing export…');
  Promise.all([api('contacts.export'), loadFields()]).then(function (r) {
    var rows = r[0].rows || [];
    var cols = ['email', 'first_name', 'last_name', 'phone', 'company', 'status', 'tags', 'source', 'created_at', 'consent_at'];
    var fk = FIELDS.map(function (f) { return f.key; });
    var lines = [cols.concat(fk).join(',')].concat(rows.map(function (c) { return cols.map(function (k) { return csvCell(c[k]); }).concat(fk.map(function (k) { return csvCell((c.fields || {})[k]); })).join(','); }));
    var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'contacts-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }).catch(function (e) { toast(e.message); });
}

/* ---------------- fields ---------------- */
function fieldsView() {
  $('#main').innerHTML = '<div class="head"><h1>Fields</h1><button class="btn pri" id="nf">New field</button></div><p class="note" style="margin-bottom:14px">Custom fields appear on every contact and in CSV import and export. Standard fields (name, email, phone, company, tags, status) are built in.</p><div id="fl"><p class="note">Loading…</p></div>';
  $('#nf').onclick = function () { fieldDlg(null); };
  loadFields().then(function () {
    $('#fl').innerHTML = FIELDS.length ? '<div class="tblwrap"><table class="tbl"><thead><tr><th>Label</th><th>Key</th><th>Type</th><th class="hide-m">Options</th><th></th></tr></thead><tbody>' +
      FIELDS.map(function (f) { return '<tr data-k="' + esc(f.key) + '"><td><b>' + esc(f.label) + '</b></td><td><code>' + esc(f.key) + '</code></td><td>' + esc(f.type) + '</td><td class="hide-m">' + esc((f.options || []).join(', ')) + '</td><td style="text-align:right"><button class="btn sm danger" data-del="' + esc(f.key) + '">Delete</button></td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="card empty">No custom fields yet. Examples: Industry (dropdown), Monthly budget (number), Timezone (text), Website (link).</div>';
    $$('#fl tbody tr').forEach(function (tr) { tr.onclick = function (e) { var del = e.target.closest('[data-del]'); var f = FIELDS.filter(function (x) { return x.key === tr.dataset.k; })[0]; if (del) { confirmBox('Delete the field "' + f.label + '"?', 'The field disappears from forms and exports. Values already saved on contacts stay in the database.', 'Delete field', function () { api('fields.delete', { key: f.key }).then(fieldsView); }); return; } fieldDlg(f); }; });
  });
}
function fieldDlg(f) {
  var d = layer('<div class="dh" style="display:flex;padding:16px 20px;border-bottom:1px solid var(--line)"><h2 style="font-size:17px;margin-right:auto">' + (f ? 'Edit field' : 'New field') + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db">' +
    '<div><label class="lb" for="fl_l">Label</label><input class="in" id="fl_l" value="' + esc(f ? f.label : '') + '" placeholder="e.g. Industry"></div>' +
    '<div class="grid2"><div><label class="lb" for="fl_k">Key</label><input class="in" id="fl_k" value="' + esc(f ? f.key : '') + '"' + (f ? ' disabled' : '') + ' placeholder="industry"></div><div><label class="lb" for="fl_t">Type</label><select class="in" id="fl_t">' + [['text', 'Text'], ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown'], ['url', 'Link'], ['textarea', 'Long text']].map(function (t) { return '<option value="' + t[0] + '"' + (f && f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div></div>' +
    '<div id="fl_ow"><label class="lb" for="fl_o">Dropdown options (comma separated)</label><input class="in" id="fl_o" value="' + esc(f ? (f.options || []).join(', ') : '') + '"></div>' +
    '<div class="err" id="fle"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-close>Cancel</button><button class="btn pri" id="fls">Save field</button></div></div>', 'modal');
  var syncO = function () { $('#fl_ow').hidden = $('#fl_t').value !== 'select'; }; $('#fl_t').onchange = syncO; syncO();
  if (!f) $('#fl_l').oninput = function (e) { $('#fl_k').value = e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 40); };
  $('#fls').onclick = function () {
    api('fields.save', { field: { key: $('#fl_k').value, label: $('#fl_l').value, type: $('#fl_t').value, options: $('#fl_o').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), position: f ? f.position : FIELDS.length } })
      .then(function () { closeLayer(); toast('Field saved'); fieldsView(); }).catch(function (e) { $('#fle').textContent = e.message; });
  };
}

/* ---------------- pipelines & deals ---------------- */
function money(v, cur) { v = Number(v) || 0; var c = cur || 'PHP'; try { return v.toLocaleString('en-PH', { style: 'currency', currency: c, maximumFractionDigits: 0 }); } catch (e) { return c + ' ' + num(Math.round(v)); } }
function kindCls(k) { return k === 'won' ? 'st-subscribed' : k === 'lost' ? 'st-unsubscribed' : 'st-lead'; }
function pipeOf(id) { return PIPES.filter(function (p) { return p.id === id; })[0]; }
function stageOf(p, id) { return p ? (p.stages || []).filter(function (s) { return s.id === id; })[0] : null; }
function loadPipes() { return api('pipelines.list').then(function (d) { PIPES = d.pipelines || []; if (!pipeOf(PIPE) && PIPES[0]) PIPE = PIPES[0].id; }); }
function today() { var d = new Date(Date.now() + 8 * 3600e3); return d.toISOString().slice(0, 10); }
function dealsDash(d) {
  if (!d) return '';
  var by = d.by_stage || [], max = Math.max.apply(null, by.map(function (x) { return +x.value || 0; }).concat([1]));
  return '<div class="kpis">' + kpi('Open deals', d.open, money(d.open_value) + ' in the pipeline') + kpi('Won (30 days)', d.won30, money(d.won30_value)) + kpi('Lost (30 days)', d.lost30, d.won30 + d.lost30 ? Math.round(d.won30 / (d.won30 + d.lost30) * 100) + '% win rate' : 'No closed deals yet') + kpi('Follow-ups due', d.due, 'Next step date is today or earlier') + '</div>' +
    (by.length ? '<div class="card" style="margin-bottom:12px"><h2>Open pipeline by stage</h2><div class="rows">' + by.map(function (x) { return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between;gap:10px"><span>' + (PIPES.length > 1 || by.some(function (y) { return y.pipeline !== by[0].pipeline; }) ? esc(x.pipeline) + ' · ' : '') + esc(x.stage) + '</span><span><b>' + num(x.n) + '</b> · ' + money(x.value) + '</span></div><div class="meter"><i style="width:' + Math.round((+x.value || 0) / max * 100) + '%"></i></div></div>'; }).join('') + '</div></div>' : '');
}
function pipelines() {
  var m = $('#main');
  m.innerHTML = '<div class="head"><h1>Pipelines</h1><select class="in" id="pp" style="width:auto"></select><button class="btn" id="pe">Edit stages</button><button class="btn" id="pn">New pipeline</button><button class="btn pri" id="dn">New deal</button></div><div id="board"><p class="note">Loading…</p></div>';
  loadPipes().then(function () {
    var sel = $('#pp');
    sel.innerHTML = PIPES.map(function (p) { return '<option value="' + p.id + '"' + (p.id === PIPE ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('');
    sel.onchange = function () { PIPE = +sel.value; try { localStorage.setItem('crm_pipe', PIPE); } catch (e) {} loadBoard(); };
    $('#pe').onclick = function () { pipeDlg(pipeOf(PIPE)); };
    $('#pn').onclick = function () { pipeDlg(null); };
    $('#dn').onclick = function () { dealDlg({ pipeline_id: PIPE }); };
    loadBoard();
  }).catch(function (e) { $('#board').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function loadBoard() {
  if (!PIPE) { $('#board').innerHTML = '<div class="card empty">No pipeline yet. Click New pipeline.</div>'; return; }
  api('deals.list', { pipeline_id: PIPE }).then(function (d) { DEALS = d.deals || []; drawBoard(); }).catch(function (e) { $('#board').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function drawBoard() {
  var p = pipeOf(PIPE), el = $('#board'); if (!p || !el) return;
  var t = today();
  el.innerHTML = '<div class="board">' + p.stages.map(function (st) {
    var ds = DEALS.filter(function (d) { return d.stage === st.id; }).sort(function (a, b) { return a.position - b.position; });
    var sums = {}; ds.forEach(function (d) { var c = d.currency || 'PHP'; sums[c] = (sums[c] || 0) + (+d.value || 0); });
    var sumTxt = Object.keys(sums).length ? Object.keys(sums).map(function (c) { return money(sums[c], c); }).join(' + ') : money(0);
    return '<section class="col k-' + st.kind + '" data-stage="' + esc(st.id) + '"><header><b>' + esc(st.name) + '</b><span>' + ds.length + ' · ' + sumTxt + '</span></header><div class="cards">' +
      ds.map(function (d) {
        var who = d.contact ? ([d.contact.first_name, d.contact.last_name].filter(Boolean).join(' ') || d.contact.email) : '';
        var due = d.status === 'open' && d.next_date && d.next_date <= t;
        return '<article class="deal" draggable="true" data-id="' + d.id + '"><b>' + esc(d.title) + '</b>' + (who ? '<span class="who2">' + esc(who) + (d.contact && d.contact.company ? ' · ' + esc(d.contact.company) : '') + '</span>' : '') +
          '<div class="dm"><span>' + money(d.value, d.currency) + '</span>' + (d.next_date ? '<span class="' + (due ? 'due' : '') + '">' + (due ? '⚑ ' : '') + esc(fmtD(d.next_date)) + '</span>' : '') + '</div>' + (d.next_step ? '<span class="ns">' + esc(d.next_step) + '</span>' : '') + '</article>';
      }).join('') + '</div><button class="addd" data-add="' + esc(st.id) + '">+ Add deal</button></section>';
  }).join('') + '</div>';
  $$('.deal', el).forEach(function (c) {
    c.onclick = function () { dealDlg(DEALS.filter(function (d) { return d.id === +c.dataset.id; })[0]); };
    c.ondragstart = function (e) { e.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('drag'); };
    c.ondragend = function () { c.classList.remove('drag'); };
  });
  $$('.col', el).forEach(function (col) {
    col.ondragover = function (e) { e.preventDefault(); col.classList.add('over'); };
    col.ondragleave = function () { col.classList.remove('over'); };
    col.ondrop = function (e) {
      e.preventDefault(); col.classList.remove('over');
      var id = +e.dataTransfer.getData('text/plain'), d = DEALS.filter(function (x) { return x.id === id; })[0]; if (!d) return;
      var stage = col.dataset.stage, cards = $$('.deal', col).filter(function (c) { return +c.dataset.id !== id; });
      var after = null; cards.forEach(function (c) { var r = c.getBoundingClientRect(); if (e.clientY > r.top + r.height / 2) after = c; });
      var list = DEALS.filter(function (x) { return x.stage === stage && x.id !== id; }).sort(function (a, b) { return a.position - b.position; });
      var idx = after ? list.findIndex(function (x) { return x.id === +after.dataset.id; }) + 1 : 0;
      var prev = list[idx - 1], next = list[idx];
      var pos = prev && next ? (prev.position + next.position) / 2 : prev ? prev.position + 1 : next ? next.position - 1 : Date.now() / 1000;
      var st = stageOf(pipeOf(PIPE), stage);
      d.stage = stage; d.position = pos; d.status = st ? st.kind : d.status; drawBoard();
      api('deals.move', { id: id, stage: stage, position: pos }).then(function () { toast('Moved to ' + (st ? st.name : stage)); }).catch(function (er) { toast(er.message); loadBoard(); });
    };
  });
  $$('[data-add]', el).forEach(function (b) { b.onclick = function () { dealDlg({ pipeline_id: PIPE, stage: b.dataset.add }); }; });
}
function dealDlg(d) {
  d = d || {};
  var p = pipeOf(d.pipeline_id) || pipeOf(PIPE) || PIPES[0];
  if (!p) { toast('Create a pipeline first'); return; }
  var who = d.contact ? ([d.contact.first_name, d.contact.last_name].filter(Boolean).join(' ') || d.contact.email) : '';
  var dl = layer('<div class="dh"><h2>' + (d.id ? esc(d.title) : 'New deal') + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db">' +
    '<div><label class="lb" for="d_t">Deal title</label><input class="in" id="d_t" value="' + esc(d.title || '') + '" placeholder="e.g. Chatbot build for a clinic"></div>' +
    '<div class="grid2"><div><label class="lb" for="d_v">Value</label><input class="in" id="d_v" type="number" min="0" step="1" value="' + esc(d.value || '') + '"></div><div><label class="lb" for="d_c">Currency</label><select class="in" id="d_c">' + ['PHP', 'USD', 'CAD', 'AUD', 'SGD', 'EUR', 'GBP'].map(function (c) { return '<option' + ((d.currency || 'PHP') === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div></div>' +
    '<div class="grid2"><div><label class="lb" for="d_p">Pipeline</label><select class="in" id="d_p">' + PIPES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div><div><label class="lb" for="d_s">Stage</label><select class="in" id="d_s"></select></div></div>' +
    '<div><label class="lb" for="d_q">Contact</label><div class="picked" id="d_who"' + (d.contact_id ? '' : ' hidden') + '><span id="d_whot">' + esc(who) + '</span><button class="btn sm" id="d_clr" type="button">Change</button></div><div id="d_pick"' + (d.contact_id ? ' hidden' : '') + '><input class="in" id="d_q" placeholder="Search a contact by name, email or company"><div class="picklist" id="d_res"></div></div></div>' +
    '<div class="grid2"><div><label class="lb" for="d_nd">Next follow-up</label><input class="in" id="d_nd" type="date" value="' + esc(d.next_date || '') + '"></div><div><label class="lb" for="d_ns">Next step</label><input class="in" id="d_ns" value="' + esc(d.next_step || '') + '" placeholder="e.g. Send proposal"></div></div>' +
    '<div><label class="lb" for="d_n">Notes</label><textarea class="in" id="d_n">' + esc(d.notes || '') + '</textarea></div><div class="err" id="d_e"></div></div>' +
    '<div class="df">' + (d.id ? '<button class="btn danger" id="d_del" style="margin-right:auto">Delete</button>' : '') + '<button class="btn" data-close>Cancel</button><button class="btn pri" id="d_sv">' + (d.id ? 'Save' : 'Add deal') + '</button></div>', 'drawer');
  var contactId = d.contact_id || null;
  var fillStages = function () { var pp = pipeOf(+$('#d_p').value); $('#d_s').innerHTML = pp.stages.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === d.stage ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join(''); };
  $('#d_p').onchange = fillStages; fillStages();
  var qt; $('#d_q').oninput = function (e) { clearTimeout(qt); qt = setTimeout(function () { api('contacts.pick', { q: e.target.value }).then(function (r) { $('#d_res').innerHTML = r.rows.map(function (c) { return '<button type="button" data-c="' + c.id + '" data-n="' + esc([c.first_name, c.last_name].filter(Boolean).join(' ') || c.email) + '"><b>' + esc([c.first_name, c.last_name].filter(Boolean).join(' ') || c.email) + '</b> <span>' + esc(c.email) + (c.company ? ' · ' + esc(c.company) : '') + '</span></button>'; }).join('') || '<p class="note">No match. Add the contact first under Contacts.</p>'; $$('#d_res [data-c]').forEach(function (b) { b.onclick = function () { contactId = +b.dataset.c; $('#d_whot').textContent = b.dataset.n; $('#d_who').hidden = false; $('#d_pick').hidden = true; }; }); }); }, 250); };
  $('#d_clr').onclick = function () { contactId = null; $('#d_who').hidden = true; $('#d_pick').hidden = false; $('#d_q').focus(); };
  $$('[data-close]', dl).forEach(function (b) { b.onclick = closeLayer; });
  $('#d_sv').onclick = function () {
    var body = { id: d.id, title: $('#d_t').value, value: $('#d_v').value, currency: $('#d_c').value, pipeline_id: +$('#d_p').value, stage: $('#d_s').value, contact_id: contactId, next_date: $('#d_nd').value, next_step: $('#d_ns').value, notes: $('#d_n').value };
    api('deals.save', { deal: body }).then(function () { closeLayer(); toast(d.id ? 'Deal saved' : 'Deal added'); if (location.hash.indexOf('pipelines') >= 0) { PIPE = body.pipeline_id; pipelines(); } }).catch(function (e) { $('#d_e').textContent = e.message; });
  };
  if (d.id) $('#d_del').onclick = function () { confirmBox('Delete the deal "' + d.title + '"?', 'This removes the deal permanently. It cannot be undone. To keep a record, move it to Lost instead.', 'Delete deal', function () { api('deals.delete', { id: d.id }).then(function () { toast('Deal deleted'); if (location.hash.indexOf('pipelines') >= 0) loadBoard(); }).catch(function (e) { toast(e.message); }); }); };
}
function pipeDlg(p) {
  var stages = p ? p.stages.map(function (s) { return Object.assign({}, s); }) : [{ id: 'lead', name: 'New lead', kind: 'open' }, { id: 'won', name: 'Won', kind: 'won' }, { id: 'lost', name: 'Lost', kind: 'lost' }];
  var dl = layer('<div class="dh" style="display:flex;padding:16px 20px;border-bottom:1px solid var(--line)"><h2 style="font-size:17px;margin-right:auto">' + (p ? 'Edit pipeline' : 'New pipeline') + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"><div><label class="lb" for="p_n">Pipeline name</label><input class="in" id="p_n" value="' + esc(p ? p.name : '') + '" placeholder="e.g. Done-for-you builds"></div><div><label class="lb">Stages, in order</label><div id="p_st"></div><button class="btn sm" id="p_add" type="button" style="margin-top:8px">+ Add stage</button></div><p class="note">Won and Lost stages close the deal and count toward win rate. You can only remove a stage once it has no deals.</p><div class="err" id="p_e"></div><div style="display:flex;gap:8px;justify-content:flex-end">' + (p ? '<button class="btn danger" id="p_del" style="margin-right:auto">Delete pipeline</button>' : '') + '<button class="btn" data-close>Cancel</button><button class="btn pri" id="p_sv">Save</button></div></div>', 'modal');
  var draw = function () {
    $('#p_st').innerHTML = stages.map(function (s, i) { return '<div class="strow"><input class="in" data-i="' + i + '" value="' + esc(s.name) + '"><select class="in" data-k="' + i + '" style="width:110px"><option value="open"' + (s.kind === 'open' ? ' selected' : '') + '>Open</option><option value="won"' + (s.kind === 'won' ? ' selected' : '') + '>Won</option><option value="lost"' + (s.kind === 'lost' ? ' selected' : '') + '>Lost</option></select><button class="btn sm" data-up="' + i + '" type="button" aria-label="Move up">↑</button><button class="btn sm danger" data-rm="' + i + '" type="button" aria-label="Remove">×</button></div>'; }).join('');
    $$('#p_st [data-i]').forEach(function (x) { x.oninput = function () { stages[+x.dataset.i].name = x.value; }; });
    $$('#p_st [data-k]').forEach(function (x) { x.onchange = function () { stages[+x.dataset.k].kind = x.value; }; });
    $$('#p_st [data-up]').forEach(function (x) { x.onclick = function () { var i = +x.dataset.up; if (i > 0) { var t = stages[i - 1]; stages[i - 1] = stages[i]; stages[i] = t; draw(); } }; });
    $$('#p_st [data-rm]').forEach(function (x) { x.onclick = function () { stages.splice(+x.dataset.rm, 1); draw(); }; });
  };
  draw();
  $('#p_add').onclick = function () { var won = stages.findIndex(function (s) { return s.kind !== 'open'; }); var ns = { id: '', name: 'New stage', kind: 'open' }; if (won < 0) stages.push(ns); else stages.splice(won, 0, ns); draw(); };
  $$('[data-close]', dl).forEach(function (b) { b.onclick = closeLayer; });
  $('#p_sv').onclick = function () { api('pipelines.save', { pipeline: { id: p && p.id, name: $('#p_n').value, stages: stages, position: p ? p.position : PIPES.length } }).then(function (r) { PIPE = r.id; try { localStorage.setItem('crm_pipe', PIPE); } catch (e) {} closeLayer(); toast('Pipeline saved'); pipelines(); }).catch(function (e) { $('#p_e').textContent = e.message; }); };
  if (p) $('#p_del').onclick = function () { api('pipelines.delete', { id: p.id }).then(function () { PIPE = null; closeLayer(); toast('Pipeline deleted'); pipelines(); }).catch(function (e) { $('#p_e').textContent = e.message; }); };
}

/* ---------------- single sign-on to private apps ---------------- */
// which link signs in: the Tasker's main address, the jobs board's admin page
var SSO_API = 'https://qbubwemdvwflxvxwesrl.supabase.co/functions/v1/sso', SSO_APPS = { tasker: { key: 'tasker', on: 'url' }, 'remote-ai-jobs': { key: 'jobs', on: 'admin_url' }, 'micro1-funnel': { key: 'jobs', on: 'url' } };
function ssoField(a) { var s = SSO_APPS[a.slug]; return s ? s.on : null; }
function openApp(a, ev) {
  var s = SSO_APPS[a.slug], url = s && a[s.on], key = s && s.key; if (!key || !url) return false;
  a = { url: url };
  if (ev) ev.preventDefault();
  var w = window.open('about:blank', '_blank'); // opened first so the popup blocker allows it
  fetch(SSO_API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + TOK }, body: JSON.stringify({ action: 'issue', app: key }) })
    .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
    .then(function (x) { var u = a.url + (x.ok && x.d.pass ? '#sso=' + x.d.pass : ''); if (w) w.location.href = u; else location.href = u; })
    .catch(function () { if (w) w.location.href = a.url; else location.href = a.url; });
  return true;
}
// One-tap launchers for apps that sign you in from the CRM (no code needed).
var QUICK = [['micro1-funnel', 'micro1 funnel'], ['remote-ai-jobs', 'Jobs admin'], ['tasker', 'Tasker']];
function quick() {
  var xs = QUICK.filter(function (q) { var a = APPS.filter(function (y) { return y.slug === q[0]; })[0]; return a && a[ssoField(a)]; });
  return xs.length ? '<div class="quick">' + xs.map(function (q) { return '<button type="button" class="btn sm" data-qo="' + q[0] + '">' + esc(q[1]) + ' ↗</button>'; }).join('') + '</div>' : '';
}
// Most viewed and most active first: 7-day visits, then 30-day, then latest visit, then most recently updated.
function byActivity(a, b) {
  var x = ASTATS[a.slug] || {}, y = ASTATS[b.slug] || {};
  var t = function (v) { return v ? Date.parse(v) || 0 : 0; };
  return (y.d7 || 0) - (x.d7 || 0) || (y.d30 || 0) - (x.d30 || 0) || (y.today || 0) - (x.today || 0) || t(y.last) - t(x.last) || t(b.updated_at) - t(a.updated_at) || a.position - b.position;
}
/* ---------------- Barista City (game leads and stats, read only; edge function crm-bc) ---------------- */
var BC_API = 'https://qbubwemdvwflxvxwesrl.supabase.co/functions/v1/crm-bc', BCT = 'leads';
function bcBars(list) {
  var max = Math.max.apply(null, list.map(function (x) { return x.n; }).concat([1]));
  return list.length ? '<div class="rows">' + list.map(function (x) { return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(x.k) + '</span><b>' + num(x.n) + '</b></div><div class="meter"><i style="width:' + Math.round(x.n / max * 100) + '%"></i></div></div>'; }).join('') + '</div>' : '<p class="note">Nothing yet.</p>';
}
function bcScore(v) { return v == null ? '–' : v.toFixed(1) + ' / 5'; }
function baristaView() {
  var m = $('#main');
  m.innerHTML = '<div class="head"><h1>Barista City</h1><button class="btn" id="rf">Refresh</button></div>' +
    '<p class="note" style="margin:-6px 0 12px">Download links, update sign-ups and survey answers from the game. <a href="https://apps.dijaedadula.com/games/barista-city/" target="_blank" rel="noopener">Open the game</a> · <a href="https://apps.dijaedadula.com/games/barista-city/get/" target="_blank" rel="noopener">Download page</a></p><div id="bcv"><p class="note">Loading…</p></div>';
  $('#rf').onclick = baristaView;
  api('bc.stats', {}, BC_API).then(function (s) {
    var t = s.totals, days = s.days || [], max = Math.max.apply(null, days.map(function (d) { return d.links + d.downloads; }).concat([1]));
    var tab = function (k, l, n) { return '<button data-bt="' + k + '"' + (BCT === k ? ' class="on"' : '') + '>' + l + ' · ' + num(n) + '</button>'; };
    $('#bcv').innerHTML = '<div class="kpis">' +
      kpi('Download links', t.links, num(t.opened) + ' opened · ' + num(t.downloads) + ' downloaded') +
      kpi('Update sign-ups', t.emails, t.unsubscribed ? num(t.unsubscribed) + ' unsubscribed' : 'Asked for new versions') +
      kpi('Feedback', t.feedback, num(t.csat) + ' surveys' + (t.deletes ? ' · ' + t.deletes + ' delete requests' : '')) +
      kpi('Players sharing stats', t.players, num(t.active7) + ' played in the last 7 days') + '<div class="card kpi"><div class="l">Average rating</div><div class="n">' + (t.rating == null ? '–' : t.rating.toFixed(1) + '★') + '</div><div class="s">' + t.stars.map(function (n, i) { return (i + 1) + '★ ' + n; }).reverse().join(' · ') + '</div></div></div>' +
      bcEarlyCard(s) + bcFarmCard(s) +
      '<div class="card" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><h2 style="margin:0">Players</h2><span class="note" id="bpn"></span><input class="in search" id="bpq" type="search" placeholder="Search name, place, device" style="flex:1;min-width:160px"><select class="in" id="bps" style="width:auto"><option value="last_seen">Last played</option><option value="lvl">Level</option><option value="served">Drinks served</option><option value="rate5">Five-star rate</option><option value="best_shift">Best shift</option><option value="play_sec">Time played</option><option value="farms">Farm partners</option><option value="bean_cups">Partner bean cups</option><option value="certs">Bean certificates</option><option value="cal_best">Best calibration</option><option value="first_seen">Newest</option></select></div><div id="bpl"><p class="note">Loading…</p></div></div>' +
      '<div class="dash2"><div class="card"><h2>Last 30 days</h2><div class="chart">' +
      days.map(function (d) { return '<div class="b" style="height:' + Math.max(2, Math.round((d.links + d.downloads) / max * 100)) + '%" title="' + esc(d.d) + ': ' + d.links + ' links, ' + d.downloads + ' downloads, ' + d.emails + ' sign-ups"></div>'; }).join('') +
      '</div><div class="axis"><span>' + esc(days[0] ? fmtD(days[0].d) : '') + '</span><span>Links and downloads per day</span><span>Today</span></div></div>' +
      '<div class="card"><h2>Survey scores</h2><div class="rows">' +
      [['Easy to play', t.ease], ['Latte art fun', t.art], ['Feels like a real café', t.realism]].map(function (x) { return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between"><span>' + x[0] + '</span><b>' + bcScore(x[1]) + '</b></div><div class="meter"><i style="width:' + Math.round((x[1] || 0) / 5 * 100) + '%"></i></div></div>'; }).join('') +
      '</div><h2 style="margin-top:14px">Would recommend</h2>' + bcBars(s.recommend) + '<h2 style="margin-top:14px">Who they are</h2>' + bcBars(s.who) + '</div></div>' +
      '<div class="dash2"><div class="card"><h2>Countries</h2>' + bcBars(s.countries) + '<h2 style="margin-top:14px">Cities</h2>' + bcBars(s.cities.slice(0, 6)) + '</div>' +
      '<div class="card"><h2>Devices</h2>' + bcBars(s.devices) + '<h2 style="margin-top:14px">Languages</h2>' + bcBars(s.langs.slice(0, 6)) + '</div></div>' +
      '<div class="card"><div class="tabs" id="bct">' + tab('leads', 'Sign-ups', s.leads.length) + tab('downloads', 'Downloads', s.downloads.length) + tab('feedback', 'Feedback', s.feedback.length) + '</div><div id="bcl"></div></div>';
    var draw = function () {
      $$('#bct button').forEach(function (b) { b.classList.toggle('on', b.dataset.bt === BCT); });
      var rows;
      if (BCT === 'leads') rows = s.leads.map(function (r) { return '<div class="r"><span><b>' + esc(r.email) + '</b>' + (r.unsub ? ' <span class="pill st-unsubscribed">unsubscribed</span>' : '') + '<br><span class="note">' + esc(r.source || '') + (r.version ? ' · ' + esc(r.version) : '') + '</span></span><span class="note">' + esc(fmtDT(r.at)) + '</span></div>'; });
      else if (BCT === 'downloads') rows = s.downloads.map(function (r) { return '<div class="r"><span><b>' + esc(r.place || 'Unknown place') + '</b><br><span class="note">' + esc(r.device) + (r.lang ? ' · ' + esc(r.lang) : '') + '</span></span><span style="text-align:right"><span class="pill' + (r.state === 'downloaded' ? ' st-subscribed' : '') + '">' + esc(r.state) + '</span><br><span class="note">' + esc(fmtDT(r.at)) + '</span></span></div>'; });
      else rows = s.feedback.map(function (r) {
        var c = r.csat || {}, bits = [c.ease && 'easy ' + c.ease, c.art && 'art ' + c.art, c.realism && 'real ' + c.realism, c.recommend && 'recommend: ' + c.recommend, c.who, c.device].filter(Boolean).join(' · ');
        return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><span><span class="pill">' + esc(r.kind === 'csat' ? 'survey' : r.kind === 'delete' ? 'delete request' : 'feedback') + '</span>' + (r.rating ? ' <b>' + new Array(r.rating + 1).join('★') + '</b>' : '') + '</span><span class="note">' + esc(fmtDT(r.at)) + '</span></div>' + (r.message ? '<p style="margin:6px 0 2px">' + esc(r.message) + '</p>' : '') + '<span class="note">' + esc([bits, r.email, r.device, r.version].filter(Boolean).join(' · ')) + '</span></div>';
      });
      $('#bcl').innerHTML = rows.length ? '<div class="rows">' + rows.join('') + '</div>' : '<p class="note">Nothing yet.</p>';
    };
    $$('#bct button').forEach(function (b) { b.onclick = function () { BCT = b.dataset.bt; draw(); }; });
    draw(); bcPlayers(); bcEarlyBind(s);
  }).catch(function (e) { $('#bcv').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}

var BCP = [], BCPS = 'last_seen';
function bcDur(sec) { sec = sec || 0; var h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60); return h ? h + 'h ' + m + 'm' : m + 'm'; }
// latte art pictures for the player drawer, upright as served (same shapes as the game)
var BC_ART = {"Heart": "<path d=\"M0.0 -9.7L0.0 -10.2L0.4 -11.5L1.3 -13.5L2.8 -15.6L5.1 -17.6L7.9 -18.9L11.2 -19.4L14.5 -18.8L17.7 -17.2L20.2 -14.7L21.8 -11.7L22.4 -8.3L21.8 -4.8L20.2 -1.4L17.7 1.9L14.5 5.0L11.2 8.0L7.9 10.8L5.1 13.4L2.8 15.9L1.3 18.0L0.4 19.7L0.0 20.7L0.0 21.1L-0.0 20.7L-0.4 19.7L-1.3 18.0L-2.8 15.9L-5.1 13.4L-7.9 10.8L-11.2 8.0L-14.5 5.0L-17.7 1.9L-20.2 -1.4L-21.8 -4.8L-22.4 -8.3L-21.8 -11.7L-20.2 -14.7L-17.7 -17.2L-14.5 -18.8L-11.2 -19.4L-7.9 -18.9L-5.1 -17.6L-2.8 -15.6L-1.3 -13.5L-0.4 -11.5L-0.0 -10.2L-0.0 -9.7Z\" fill=\"#fdf8ee\"/>", "Tulip": "<path d=\"M0.0 -5.4L0.0 -5.6L0.2 -6.1L0.5 -6.9L1.1 -7.7L2.0 -8.5L3.1 -9.0L4.4 -9.2L5.7 -9.0L6.9 -8.3L7.9 -7.4L8.6 -6.2L8.8 -4.8L8.6 -3.5L7.9 -2.1L6.9 -0.8L5.7 0.4L4.4 1.5L3.1 2.6L2.0 3.7L1.1 4.7L0.5 5.5L0.2 6.1L0.0 6.6L0.0 6.7L-0.0 6.6L-0.2 6.1L-0.5 5.5L-1.1 4.7L-2.0 3.7L-3.1 2.6L-4.4 1.5L-5.7 0.4L-6.9 -0.8L-7.9 -2.1L-8.6 -3.5L-8.8 -4.8L-8.6 -6.2L-7.9 -7.4L-6.9 -8.3L-5.7 -9.0L-4.4 -9.2L-3.1 -9.0L-2.0 -8.5L-1.1 -7.7L-0.5 -6.9L-0.2 -6.1L-0.0 -5.6L-0.0 -5.4Z\" fill=\"#fdf8ee\"/><path fill-rule=\"evenodd\" d=\"M0.0 -2.6L0.0 -2.9L0.3 -3.9L0.9 -5.2L1.9 -6.7L3.5 -8.1L5.4 -9.0L7.7 -9.3L10.0 -8.9L12.1 -7.8L13.9 -6.1L15.0 -4.0L15.4 -1.7L15.0 0.8L13.9 3.1L12.1 5.4L10.0 7.5L7.7 9.5L5.4 11.4L3.5 13.3L1.9 15.0L0.9 16.4L0.3 17.6L0.0 18.3L0.0 18.6L-0.0 18.3L-0.3 17.6L-0.9 16.4L-1.9 15.0L-3.5 13.3L-5.4 11.4L-7.7 9.5L-10.0 7.5L-12.1 5.4L-13.9 3.1L-15.0 0.8L-15.4 -1.6L-15.0 -4.0L-13.9 -6.1L-12.1 -7.8L-10.0 -8.9L-7.7 -9.3L-5.4 -9.0L-3.5 -8.1L-1.9 -6.7L-0.9 -5.2L-0.3 -3.9L-0.0 -2.9L-0.0 -2.6ZM0.0 -4.5L0.0 -4.8L0.2 -5.5L0.7 -6.5L1.5 -7.6L2.6 -8.6L4.1 -9.3L5.8 -9.6L7.6 -9.3L9.2 -8.4L10.5 -7.2L11.4 -5.6L11.7 -3.8L11.4 -2.0L10.5 -0.2L9.2 1.5L7.6 3.1L5.8 4.7L4.1 6.1L2.6 7.5L1.5 8.8L0.7 9.9L0.2 10.8L0.0 11.3L0.0 11.5L-0.0 11.3L-0.2 10.8L-0.7 9.9L-1.5 8.8L-2.6 7.5L-4.1 6.1L-5.8 4.7L-7.6 3.1L-9.2 1.5L-10.5 -0.2L-11.4 -2.0L-11.7 -3.8L-11.4 -5.6L-10.5 -7.2L-9.2 -8.4L-7.6 -9.3L-5.8 -9.6L-4.1 -9.3L-2.6 -8.6L-1.5 -7.6L-0.7 -6.5L-0.2 -5.5L-0.0 -4.8L-0.0 -4.5Z\" fill=\"#fdf8ee\"/><path fill-rule=\"evenodd\" d=\"M0.0 0.5L0.0 -0.0L0.4 -1.4L1.3 -3.3L2.8 -5.5L5.1 -7.5L7.9 -8.8L11.2 -9.2L14.6 -8.6L17.7 -7.0L20.2 -4.6L21.9 -1.5L22.4 1.9L21.9 5.4L20.2 8.8L17.7 12.1L14.6 15.2L11.2 18.1L7.9 21.0L5.1 23.6L2.8 26.1L1.3 28.2L0.4 29.9L0.0 31.0L0.0 31.3L-0.0 31.0L-0.4 29.9L-1.3 28.2L-2.8 26.1L-5.1 23.6L-7.9 21.0L-11.2 18.1L-14.6 15.2L-17.7 12.1L-20.2 8.8L-21.9 5.4L-22.4 1.9L-21.9 -1.5L-20.2 -4.6L-17.7 -7.0L-14.6 -8.6L-11.2 -9.2L-7.9 -8.8L-5.1 -7.5L-2.8 -5.5L-1.3 -3.3L-0.4 -1.4L-0.0 -0.0L-0.0 0.5ZM0.0 -1.8L0.0 -2.2L0.3 -3.3L1.0 -4.9L2.3 -6.7L4.2 -8.3L6.5 -9.4L9.2 -9.8L12.0 -9.3L14.6 -8.0L16.7 -6.0L18.0 -3.5L18.5 -0.7L18.0 2.2L16.7 5.1L14.6 7.8L12.0 10.3L9.2 12.7L6.5 15.1L4.2 17.3L2.3 19.3L1.0 21.0L0.3 22.4L0.0 23.3L0.0 23.6L-0.0 23.3L-0.3 22.4L-1.0 21.0L-2.3 19.3L-4.2 17.3L-6.5 15.1L-9.2 12.7L-12.0 10.3L-14.6 7.8L-16.7 5.1L-18.0 2.2L-18.5 -0.7L-18.0 -3.5L-16.7 -6.0L-14.6 -8.0L-12.0 -9.3L-9.2 -9.8L-6.5 -9.4L-4.2 -8.3L-2.3 -6.7L-1.0 -4.9L-0.3 -3.3L-0.0 -2.2L-0.0 -1.8Z\" fill=\"#fdf8ee\"/><path d=\"M0.0 -27.0L0.0 -27.1L0.1 -27.6L0.4 -28.2L0.9 -29.0L1.7 -29.6L2.6 -30.1L3.7 -30.2L4.9 -30.0L5.9 -29.5L6.7 -28.7L7.3 -27.6L7.5 -26.5L7.3 -25.3L6.7 -24.2L5.9 -23.1L4.9 -22.1L3.7 -21.1L2.6 -20.1L1.7 -19.3L0.9 -18.4L0.4 -17.7L0.1 -17.2L0.0 -16.8L0.0 -16.7L-0.0 -16.8L-0.1 -17.2L-0.4 -17.7L-0.9 -18.4L-1.7 -19.3L-2.6 -20.1L-3.7 -21.1L-4.9 -22.1L-5.9 -23.1L-6.7 -24.2L-7.3 -25.3L-7.5 -26.5L-7.3 -27.6L-6.7 -28.7L-5.9 -29.5L-4.9 -30.0L-3.7 -30.2L-2.6 -30.1L-1.7 -29.6L-0.9 -29.0L-0.4 -28.2L-0.1 -27.6L-0.0 -27.1L-0.0 -27.0Z\" fill=\"#fdf8ee\"/>", "Rosetta": "<path d=\"M-3.7 -20.7Q-1.3 -18.3 0 -17.8\" stroke=\"#fdf8ee\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M3.7 -20.7Q1.3 -18.3 0 -17.8\" stroke=\"#fdf8ee\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-6.8 -17.4Q-2.4 -13.1 0 -12.2\" stroke=\"#fdf8ee\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M6.8 -17.4Q2.4 -13.1 0 -12.2\" stroke=\"#fdf8ee\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-9.4 -14.0Q-3.3 -8.0 0 -6.6\" stroke=\"#fdf8ee\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M9.4 -14.0Q3.3 -8.0 0 -6.6\" stroke=\"#fdf8ee\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-11.9 -10.5Q-4.2 -2.8 0 -1.2\" stroke=\"#fdf8ee\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M11.9 -10.5Q4.2 -2.8 0 -1.2\" stroke=\"#fdf8ee\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-14.4 -6.9Q-5.0 2.2 0 4.3\" stroke=\"#fdf8ee\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M14.4 -6.9Q5.0 2.2 0 4.3\" stroke=\"#fdf8ee\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-16.7 -3.4Q-5.9 7.3 0 9.7\" stroke=\"#fdf8ee\" stroke-width=\"2.1\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M16.7 -3.4Q5.9 7.3 0 9.7\" stroke=\"#fdf8ee\" stroke-width=\"2.1\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-19.1 0.2Q-6.7 12.4 0 15.1\" stroke=\"#fdf8ee\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M19.1 0.2Q6.7 12.4 0 15.1\" stroke=\"#fdf8ee\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-21.3 3.8Q-7.5 17.5 0 20.4\" stroke=\"#fdf8ee\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M21.3 3.8Q7.5 17.5 0 20.4\" stroke=\"#fdf8ee\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M0 -21.8V18.5\" stroke=\"#fdf8ee\" stroke-width=\"0.9\"/>"};
(function () { var st = document.createElement('style'); st.textContent = '.bcArts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.bcArt{text-align:center}.bcArt svg{width:100%;max-width:120px;display:block;margin:0 auto 4px}.bcArt span{display:block;font-weight:700}.bcArt b{font-size:13px;color:var(--muted,#888)}'; document.head.appendChild(st); })();
function bcPname(p) { return p.name || ('Player ' + String(p.id).slice(2, 8)); }
function bcRate5(p) { return p.served ? Math.round((p.five || 0) / p.served * 100) : 0; }
function bcPlayers() {
  api('bc.players', {}, BC_API).then(function (d) { BCP = d.players || []; bcDrawPlayers(); }).catch(function (e) { $('#bpl').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  var qt; $('#bpq').oninput = function () { clearTimeout(qt); qt = setTimeout(bcDrawPlayers, 200); };
  $('#bps').value = BCPS; $('#bps').onchange = function (e) { BCPS = e.target.value; bcDrawPlayers(); };
}
function bcDrawPlayers() {
  var el = $('#bpl'); if (!el) return;
  var q = ($('#bpq').value || '').toLowerCase().trim();
  var xs = BCP.filter(function (p) { return !q || [bcPname(p), p.city, p.country, p.device, p.env, p.version].join(' ').toLowerCase().indexOf(q) >= 0; });
  var k = BCPS; xs.sort(function (a, b) { var va = k === 'rate5' ? bcRate5(a) : a[k], vb = k === 'rate5' ? bcRate5(b) : b[k]; if (k === 'last_seen' || k === 'first_seen') { va = Date.parse(va) || 0; vb = Date.parse(vb) || 0; } return (vb || 0) - (va || 0); });
  $('#bpn').textContent = xs.length + ' of ' + BCP.length;
  el.innerHTML = xs.length ? '<div class="rows">' + xs.slice(0, 300).map(function (p) {
    return '<div class="r" data-pid="' + esc(p.id) + '" style="cursor:pointer"><span><b>' + esc(bcPname(p)) + '</b> <span class="pill">Lvl ' + (p.lvl || 1) + '</span>' + (p.env === 'dev' ? '<span class="pill">Dev</span>' : '') + ((p.grants || []).length ? '<span class="pill st-subscribed">Early access</span>' : '') + '<br><span class="note">' + num(p.served) + ' drinks · ' + (p.farms ? p.farms + ' farm' + (p.farms > 1 ? 's' : '') + ' · ' + num(p.bean_cups) + ' bean cups · ' + (p.cal_best ? 'dial-in ' + p.cal_best + '% · ' : '') : '') + bcRate5(p) + '% five-star · ' + (p.rep != null ? (+p.rep).toFixed(1) + '★' : '–') + ' · ' + esc([p.city, p.country].filter(Boolean).join(', ') || p.device || '') + '</span></span><span class="note" style="text-align:right">' + esc(fmtDT(p.last_seen)) + '<br>' + bcDur(p.play_sec) + ' played</span></div>';
  }).join('') + '</div>' : '<p class="note">' + (BCP.length ? 'No players match.' : 'No players yet. Players show here after they turn on Share gameplay stats in the game.') + '</p>';
  $$('#bpl [data-pid]').forEach(function (r) { r.onclick = function () { bcPlayer(r.dataset.pid); }; });
}
function bcPlayer(id) {
  var d = layer('<div class="dh"><h2>Loading…</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"></div>', 'drawer');
  api('bc.player', { id: id }, BC_API).then(function (x) {
    var p = x.player, ev = x.events || [], sn = p.snap || {}, st = sn.stats || {};
    var shifts = ev.filter(function (e) { return e.kind === 'shift' && e.data && e.data.shift; }).reverse(), sh = shifts.map(function (e) { return e.data.shift; });
    var maxP = Math.max.apply(null, sh.map(function (s) { return s.points || 0; }).concat([1]));
    var drinks = Object.keys(st.drinks || {}).map(function (k) { return { k: k, n: st.drinks[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var art = function (k, v) { return '<div class="bcArt"><svg viewBox="-50 -50 100 100" aria-hidden="true"><ellipse cx="47" cy="0" rx="6" ry="12" fill="#fbf8f2"/><circle r="46" fill="#fbf8f2"/><circle r="40" fill="#9a6038"/><g opacity="' + (v == null ? '.25' : '1') + '">' + BC_ART[k] + '</g></svg><span>' + k + '</span><b>' + (v == null ? 'not poured yet' : v + '%') + '</b></div>'; };
    $('.dh', d).innerHTML = '<h2>' + esc(bcPname(p)) + '</h2><span class="pill">Level ' + (p.lvl || 1) + '</span><button class="x" data-close aria-label="Close">×</button>';
    $('[data-close]', d).onclick = closeLayer;
    $('.db', d).innerHTML =
      '<p class="note">' + esc([[p.city, p.country].filter(Boolean).join(', '), p.device_label, p.lang, (p.version || '') + (p.build ? ' build ' + p.build : ''), p.mode ? p.mode + ' mode' : ''].filter(Boolean).join(' · ')) + '<br>First seen ' + esc(fmtDT(p.first_seen)) + ' · last played ' + esc(fmtDT(p.last_seen)) + ' · opened ' + num(p.opens) + ' times · ' + bcDur(p.play_sec) + ' played</p>' +
      '<div class="kpis">' + kpi('Drinks served', p.served, bcRate5(p) + '% five-star') + kpi('Shifts', p.shifts, num(p.clean_shifts) + ' with no walkouts') + kpi('Best shift', p.best_shift, 'points') + kpi('Coins', p.coins, (p.rep != null ? (+p.rep).toFixed(1) + '★ café rating' : '')) + '</div>' +
      '<div class="kpis">' + kpi('Walkouts', p.walkouts, '') + kpi('Best 5★ streak', p.best_streak, '') + kpi('Best combo', p.best_combo, '') + kpi('Perfect shots', p.perfect_shots, num(p.quests) + ' quests done') + '</div>' +
      '<div class="card"><h2>Points per shift</h2>' + (sh.length ? '<div class="chart">' + sh.slice(-40).map(function (s, i) { return '<div class="b" style="height:' + Math.max(2, Math.round((s.points || 0) / maxP * 100)) + '%" title="Shift ' + (i + 1) + ': ' + (s.points || 0) + ' points, ' + (s.served || 0) + ' served, ' + (s.avgStars || 0) + '★, grade ' + esc(s.grade || '') + '"></div>'; }).join('') + '</div><div class="axis"><span>Older</span><span>' + sh.length + ' shifts since sharing</span><span>Latest</span></div>' : '<p class="note">No shifts since this player started sharing.</p>') + '</div>' +
      bcFarmPlayer(p, x.grants || []) +
      '<div class="card"><h2>Best latte art</h2><div class="bcArts">' + art('Heart', p.art_heart) + art('Tulip', p.art_tulip) + art('Rosetta', p.art_rosetta) + '</div></div>' +
      '<div class="card"><h2>Drinks made</h2>' + bcBars(drinks.slice(0, 12)) + '</div>' +
      '<div class="card"><h2>Recent shifts</h2>' + (sh.length ? '<div class="rows">' + shifts.slice().reverse().slice(0, 25).map(function (e) { var s = e.data.shift; return '<div class="r"><span><b>Grade ' + esc(s.grade || '–') + '</b> · ' + num(s.points) + ' pts<br><span class="note">' + num(s.served) + ' served · ' + num(s.walkouts) + ' walked out · ' + (s.avgStars || 0) + '★ avg · ×' + (s.combo || 1) + ' combo · ' + num(s.perfShots) + ' perfect shots · ' + num(s.perfMilks) + ' perfect milks' + ((s.arts || []).length ? ' · art ' + s.arts.map(function (a) { return a.k + ' ' + Math.round(a.s * 100) + '%'; }).join(', ') : '') + '</span></span><span class="note" style="text-align:right">' + esc(fmtDT(e.at)) + '<br>' + bcDur(s.secs) + ' · lvl ' + (s.lvl || '') + '</span></div>'; }).join('') + '</div>' : '<p class="note">None yet.</p>') + '</div>' +
      '<p class="note">Player id ' + esc(p.id) + '. The player can delete this record by turning off Share gameplay stats in the game.</p>';
    $$('[data-grantoff]', d).forEach(function (bt) { bt.onclick = function () { if (!confirm('Turn off early access on this device? It goes back to the current features next time it opens.')) return; api('bc.grant_revoke', { id: +bt.dataset.grantoff }, BC_API).then(function () { bt.textContent = 'Turned off'; bt.disabled = true; }); }; });
  }).catch(function (e) { $('.db', d).innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}

/* Early access invites: make a one-time link per email, send it from your own mail; see who accepted and on which device */
var BCE = 'invites';
function bcEarlyCard(s) {
  var t = s.totals, feats = s.features || [];
  return '<div class="card" style="margin-bottom:12px"><h2>Early access invites</h2><p class="note" style="margin-top:-4px">New features turn on only on devices that accept an invite. Everyone else stays on the current version.</p><div class="kpis">' +
    kpi('Invites', t.invites, num(t.invites_sent) + ' sent · ' + num(t.invites_accepted) + ' accepted') + kpi('Devices unlocked', t.devices_unlocked, 'Up to 3 devices per invite') + kpi('Asked for invites', t.early_optins, 'From Settings in the game') + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0"><input class="in" id="bei" type="email" placeholder="player@email.com" style="flex:2;min-width:180px"><select class="in" id="bef" style="width:auto">' + feats.map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>'; }).join('') + '</select><select class="in" id="bee" style="width:auto"><option value="beta">Beta game</option><option value="dev">Dev game</option></select><button class="btn" id="bem">Make invite link</button></div><div id="beo"></div>' + bcBlastHtml(s) + bcGroupHtml(s) + '' +
    '<div class="tabs" id="bet"><button data-be="invites">Invites · ' + num((s.invites || []).length) + '</button><button data-be="grants">Unlocked devices · ' + num((s.grants || []).filter(function (g) { return !g.off; }).length) + '</button><button data-be="early">Asked for invites · ' + num((s.early || []).length) + '</button></div><div id="bel"></div></div>';
}
function bcEarlyBind(s) {
  if (!$('#bem')) return;
  bcGroupBind(s); bcBlastBind(s);
  var draw = function () {
    $$('#bet button').forEach(function (b) { b.classList.toggle('on', b.dataset.be === BCE); });
    var rows;
    if (BCE === 'invites') rows = (s.invites || []).map(function (r) { return '<div class="r"><span><b>' + esc(r.email) + '</b> <span class="pill' + (r.state === 'accepted' ? ' st-subscribed' : r.state === 'turned off' || r.state === 'expired' ? ' st-unsubscribed' : '') + '">' + esc(r.state) + '</span><br><span class="note">' + esc(r.feature) + ' · ' + r.devices + ' of ' + r.max + ' devices · made ' + esc(fmtDT(r.at)) + (r.sent ? ' · sent ' + esc(fmtDT(r.sent)) : '') + '</span></span><span>' + (r.state !== 'turned off' ? '<button class="btn sm" data-invoff="' + esc(r.token) + '">Turn off</button>' : '') + '</span></div>'; });
    else if (BCE === 'grants') rows = (s.grants || []).map(function (g) { return '<div class="r"><span><b>' + esc(g.name || g.email || g.pid) + '</b>' + (g.off ? ' <span class="pill st-unsubscribed">turned off</span>' : '') + '<br><span class="note">' + esc(g.feature) + ' · ' + esc(g.device) + (g.email ? ' · ' + esc(g.email) : '') + '</span></span><span class="note" style="text-align:right">' + esc(fmtDT(g.at)) + '<br><a href="#" data-gopid="' + esc(g.pid) + '">Player</a></span></div>'; });
    else rows = (s.early || []).map(function (r) { return '<div class="r"><span><b>' + esc(r.email) + '</b>' + (r.unsub ? ' <span class="pill st-unsubscribed">unsubscribed</span>' : '') + '</span><span><button class="btn sm" data-invfor="' + esc(r.email) + '">Invite</button></span></div>'; });
    $('#bel').innerHTML = rows.length ? '<div class="rows">' + rows.join('') + '</div>' : '<p class="note">Nothing yet.</p>';
    $$('#bel [data-invoff]').forEach(function (b) { b.onclick = function () { if (!confirm('Turn off this invite? Devices that already accepted keep the feature unless you turn them off too.')) return; api('bc.invite_revoke', { token: b.dataset.invoff }, BC_API).then(function () { b.textContent = 'Turned off'; b.disabled = true; }); }; });
    $$('#bel [data-gopid]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); bcPlayer(a.dataset.gopid); }; });
    $$('#bel [data-invfor]').forEach(function (b) { b.onclick = function () { $('#bei').value = b.dataset.invfor; $('#bei').focus(); $('#bei').scrollIntoView({ block: 'center' }); }; });
  };
  $$('#bet button').forEach(function (b) { b.onclick = function () { BCE = b.dataset.be; draw(); }; });
  draw();
  $('#bem').onclick = function () {
    var em = $('#bei').value.trim(), out = $('#beo'); out.innerHTML = '<p class="note">Making the link…</p>';
    api('bc.invite', { email: em, feature: $('#bef').value, env: $('#bee').value }, BC_API).then(function (r) {
      var subj = 'You\u2019re invited: ' + r.name + ' in Barista City';
      var body = 'Hi,\n\nYou\u2019re invited to try ' + r.name + ' in Barista City before everyone else.\n\nOpen this on the phone you play on and tap Get the update:\n' + r.link + '\n\nIt turns on for that device (up to 3 of your devices). If you skip it, your game stays as it is.\n\nDijae';
      out.innerHTML = '<div class="card" style="background:var(--soft,#f7f3ee)"><p style="margin:0 0 6px"><b>Invite for ' + esc(r.email) + '</b></p><input class="in" readonly value="' + esc(r.link) + '" id="bel1"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" id="bec">Copy link</button><a class="btn sm" style="text-decoration:none" id="bmail" href="mailto:' + encodeURIComponent(r.email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body) + '">Email it</a><button class="btn sm" id="bes">Mark as sent</button></div><p class="note" id="bemsg">The link works once per device, on up to 3 devices, for 60 days.</p></div>';
      $('#bec').onclick = function () { navigator.clipboard && navigator.clipboard.writeText(r.link).then(function () { $('#bemsg').textContent = 'Copied.'; }); };
      var sent = function () { api('bc.invite_sent', { token: r.token }, BC_API).then(function () { $('#bemsg').textContent = 'Marked as sent.'; }); };
      $('#bes').onclick = sent; $('#bmail').addEventListener('click', function () { setTimeout(sent, 500); });
    }).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  };
}
function bcBlastHtml(s) {
  var m = s.mail || {};
  return '<div class="card" style="background:var(--soft,#f7f3ee);margin:8px 0"><p style="margin:0 0 4px"><b>Email everyone</b></p><p class="note" style="margin:0 0 8px">Sends the invite for the feature picked above to everyone who left an email in the game or on the download page. Each person gets their own link, once. People who already got this invite or already have the feature are skipped.' + (m.provider ? ' Sends from ' + esc(m.from) + '.' : '') + '</p>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="bbm">Email everyone</button><input class="in" id="bbt" type="email" placeholder="Test to (your email)" style="flex:1;min-width:160px"><button class="btn sm" id="bbtg">Send test</button></div><div id="bbo"></div></div>';
}
function bcBlastSetup() {
  return '<div class="card" style="margin-top:8px"><p style="margin:0 0 6px"><b>Connect an email service first</b></p><p class="note" style="margin:0 0 6px">Sending to many people at once needs an email service. Resend is free for 100 emails a day.</p><ol class="note" style="margin:0;padding-left:18px"><li>In Resend, add and verify dijaedadula.com (Resend shows the DNS records to add).</li><li>In Resend, make an API key.</li><li>In Supabase, open Edge Functions, Secrets, and add RESEND_API_KEY with that key.</li></ol><p class="note" style="margin:6px 0 0">Then tap Email everyone again.</p></div>';
}
function bcBlastBind(s) {
  if (!$('#bbm')) return;
  var out = $('#bbo'), feat = function () { return $('#bef').value; }, env = function () { return $('#bee').value; };
  var done = function (r) { out.innerHTML = '<p class="note" style="margin-top:8px"><b>' + num(r.sent) + ' sent</b>' + (r.failed ? ', ' + num(r.failed) + ' failed' : '') + (r.capped ? '. Today\u2019s limit of ' + num(r.daily) + ' emails is used up. ' + num(r.left) + ' people will get it when you tap again tomorrow.' : r.left ? '. ' + num(r.left) + ' left for tomorrow (' + num(r.daily) + ' emails a day).' : '.') + '</p>' + (r.errors && r.errors.length ? '<p class="err">' + r.errors.map(function (x) { return esc(x.email) + ': ' + esc(x.error); }).join('<br>') + '</p>' : ''); };
  $('#bbtg').onclick = function () {
    var t = $('#bbt').value.trim(); if (!t) { out.innerHTML = '<p class="err">Type the email to send the test to.</p>'; return; }
    out.innerHTML = '<p class="note">Sending the test…</p>';
    api('bc.blast', { feature: feat(), env: env(), test_to: t }, BC_API).then(function (r) { if (!r.ready && r.provider === null) { out.innerHTML = bcBlastSetup(); return; } done(r); }).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  };
  $('#bbm').onclick = function () {
    out.innerHTML = '<p class="note">Counting…</p>';
    api('bc.blast', { feature: feat(), env: env(), dry_run: true }, BC_API).then(function (r) {
      if (!r.ready) { out.innerHTML = bcBlastSetup(); return; }
      var sk = r.skipped_invited + r.skipped_unlocked;
      if (!r.count) { out.innerHTML = '<p class="note" style="margin-top:8px">Nobody left to invite for ' + esc(r.name) + '.' + (sk ? ' ' + num(sk) + ' already got it or have it.' : '') + '</p>'; return; }
      var n = Math.min(r.count, r.limit);
      if (!n) { out.innerHTML = '<p class="note" style="margin-top:8px">Today\u2019s limit of ' + num(r.daily) + ' emails is used up. Tap again tomorrow to invite the ' + num(r.count) + ' people left.</p>'; return; }
      out.innerHTML = '<div class="card" style="margin-top:8px"><p style="margin:0 0 6px"><b>Send ' + num(n) + ' invite emails for ' + esc(r.name) + '?</b></p><p class="note" style="margin:0 0 8px">From ' + esc(r.sender) + ' to the ' + (env() === 'dev' ? 'Dev' : 'Beta') + ' game.' + (sk ? ' Skipping ' + num(sk) + ' who already got it or have it.' : '') + (r.count > n ? ' ' + num(r.count - n) + ' more go out tomorrow (' + num(r.daily) + ' emails a day).' : '') + ' This can\u2019t be taken back.</p><div style="display:flex;gap:8px"><button class="btn" id="bbgo">Send ' + num(n) + ' emails</button><button class="btn sm" id="bbno">Cancel</button></div></div>';
      $('#bbno').onclick = function () { out.innerHTML = ''; };
      $('#bbgo').onclick = function () { $('#bbgo').disabled = true; $('#bbgo').textContent = 'Sending…'; api('bc.blast', { feature: feat(), env: env() }, BC_API).then(done).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; }); };
    }).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  };
}
function bcInviteMail(name, link) {
  return { subj: 'You\u2019re invited: ' + name + ' in Barista City', body: 'Hi,\n\nYou\u2019re invited to try ' + name + ' in Barista City before everyone else.\n\nOpen this on the phone you play on and tap Get the update:\n' + link + '\n\nIt turns on for that device (up to 3 of your devices). If you skip it, your game stays as it is.\n\nDijae' };
}
function bcGroupHtml(s) {
  var vers = s.versions || [], leads = (s.leads || []).filter(function (r) { return !r.unsub; });
  return '<details class="card" style="background:var(--soft,#f7f3ee);margin:8px 0" id="bgd"><summary style="cursor:pointer;font-weight:600">Invite a group</summary>' +
    '<p class="note">Makes one invite link per person. Only people who left an email (and haven\u2019t unsubscribed) can get one.</p>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select class="in" id="bga" style="width:auto"><option value="all">Everyone with an email</option><option value="early">Asked for early access</option><option value="version">Players on one version</option><option value="picked">Pick players</option></select>' +
    '<select class="in" id="bgv" style="width:auto;display:none">' + (vers.length ? vers.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.k) + ' · ' + num(v.n) + '</option>'; }).join('') : '<option value="">No versions yet</option>') + '</select>' +
    '<label class="note" style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="bgs" checked> Skip people already invited or unlocked</label></div>' +
    '<div id="bgp" style="display:none;max-height:260px;overflow:auto;margin-top:8px">' + (leads.length ? '<label class="note"><input type="checkbox" id="bgall"> Select all</label>' + leads.map(function (r) { return '<label class="r" style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="bgk" value="' + esc(r.email) + '"><span><b>' + esc(r.email) + '</b><br><span class="note">' + esc(r.version || 'no version') + (r.early ? ' · asked for early access' : '') + '</span></span></label>'; }).join('') : '<p class="note">No sign-ups yet.</p>') + '</div>' +
    '<div style="margin-top:8px"><button class="btn" id="bgm">Make group links</button></div><div id="bgo"></div></details>';
}
function bcGroupBind(s) {
  if (!$('#bgm')) return;
  var a = $('#bga'), show = function () { $('#bgv').style.display = a.value === 'version' ? '' : 'none'; $('#bgp').style.display = a.value === 'picked' ? '' : 'none'; };
  a.onchange = show; show();
  if ($('#bgall')) $('#bgall').onchange = function () { $$('.bgk').forEach(function (k) { k.checked = $('#bgall').checked; }); };
  $('#bgm').onclick = function () {
    var body = { audience: a.value, feature: $('#bef').value, env: $('#bee').value, skip_invited: $('#bgs').checked }, out = $('#bgo');
    if (a.value === 'version') body.version = $('#bgv').value;
    if (a.value === 'picked') { body.emails = $$('.bgk').filter(function (k) { return k.checked; }).map(function (k) { return k.value; }); if (!body.emails.length) { out.innerHTML = '<p class="err">Pick at least one player.</p>'; return; } }
    out.innerHTML = '<p class="note">Making the links…</p>';
    api('bc.invite_bulk', body, BC_API).then(function (r) {
      var L = r.invites || [];
      if (!L.length) { out.innerHTML = '<p class="note">No new links. ' + (r.skipped ? num(r.skipped) + ' already had an invite or the feature.' : 'Nobody matched.') + '</p>'; return; }
      out.innerHTML = '<p style="margin:8px 0 4px"><b>' + num(L.length) + ' invite links made</b>' + (r.skipped ? ' <span class="note">(' + num(r.skipped) + ' skipped)</span>' : '') + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="bgc">Copy all (CSV)</button><button class="btn sm" id="bgsent">Mark all as sent</button></div><p class="note" id="bgmsg">Tap Email it on each row to send from your mail app. Each link is personal.</p>' +
        '<div class="rows">' + L.map(function (x) { var m = bcInviteMail(r.name, x.link); return '<div class="r"><span><b>' + esc(x.email) + '</b><br><span class="note" style="word-break:break-all">' + esc(x.link) + '</span></span><span><a class="btn sm" style="text-decoration:none" data-bgtok="' + esc(x.token) + '" href="mailto:' + encodeURIComponent(x.email) + '?subject=' + encodeURIComponent(m.subj) + '&body=' + encodeURIComponent(m.body) + '">Email it</a></span></div>'; }).join('') + '</div>';
      $('#bgc').onclick = function () { var csv = 'email,link\n' + L.map(function (x) { return x.email + ',' + x.link; }).join('\n'); navigator.clipboard && navigator.clipboard.writeText(csv).then(function () { $('#bgmsg').textContent = 'Copied ' + L.length + ' rows.'; }); };
      $('#bgsent').onclick = function () { api('bc.invites_sent', { tokens: L.map(function (x) { return x.token; }) }, BC_API).then(function () { $('#bgmsg').textContent = 'All marked as sent.'; }); };
      $$('#bgo [data-bgtok]').forEach(function (el) { el.addEventListener('click', function () { var t = el.dataset.bgtok; setTimeout(function () { api('bc.invite_sent', { token: t }, BC_API).then(function () { el.textContent = 'Sent'; }); }, 500); }); });
    }).catch(function (e) { out.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  };
}
function bcFarmCard(s) {
  var t = s.totals;
  return '<div class="card" style="margin-bottom:12px"><h2>Farms, beans and calibration</h2><p class="note" style="margin-top:-4px">From players who share gameplay stats (game build 76 and newer).</p><div class="kpis">' +
    kpi('Players with farm partners', t.farm_players, num(t.farms_partnered) + ' partnerships') + kpi('Partner bean cups', t.bean_cups, 'Cups served with farm beans') + kpi('Bean certificates', t.certs, 'Bronze or better') + kpi('Best dial-in', t.cal_best, '% · ' + num(t.dialed) + ' players dialed in a bag') + '</div>' +
    '<div class="dash2"><div><h2>Beans brewed</h2>' + bcBars(s.beans || []) + '</div><div><h2>Farm partners</h2>' + bcBars(s.partners || []) + '</div></div></div>';
}
var BC_TIER = ['', 'Bronze', 'Silver', 'Gold', 'Heritage'], BC_CERT = { prep: 'Well prepared', love: 'Loved by customers', cal: 'Calibrated' };
function bcFarmPlayer(p, grants) {
  var sn = p.snap || {}, f = sn.farm, sm = p.sum || {}, jn = sn.jn;
  var ea = '<div class="card"><h2>Early access</h2>' + (grants.length ? '<div class="rows">' + grants.map(function (g) { return '<div class="r"><span><b>' + esc(g.feature) + '</b>' + (g.revoked_at ? ' <span class="pill st-unsubscribed">turned off</span>' : ' <span class="pill st-subscribed">on</span>') + '<br><span class="note">' + esc(g.device) + (g.email ? ' · invite to ' + esc(g.email) : '') + ' · ' + esc(fmtDT(g.granted_at)) + '</span></span><span>' + (g.revoked_at ? '' : '<button class="btn sm" data-grantoff="' + g.id + '">Turn off</button>') + '</span></div>'; }).join('') + '</div>' : '<p class="note">No early access on this device. Unlocked now: ' + esc((sm.feats || []).join(', ') || 'nothing') + '.</p>') + '</div>';
  var js = jn ? '<p class="note">Journey stage ' + jn.stage + (jn.total ? ' of ' + jn.total : '') + (jn.name ? ' · ' + esc(jn.name) : '') + ' · ' + num(jn.claimed) + ' missions claimed</p>' : '';
  if (!f) return ea + '<div class="card"><h2>Farm partners and beans</h2>' + js + '<p class="note">No farm data yet. It arrives once this player runs game build 76 or newer with stats sharing on.</p></div>';
  var parts = Object.keys(f.partners || {}).map(function (k) { var x = f.partners[k]; return '<div class="r"><span><b>' + esc(x.name) + '</b></span><span>Trust level <b>' + x.trust + '</b> · ' + num(x.pts) + ' pts</span></div>'; });
  var beans = Object.keys(f.beans || {}).map(function (k) {
    var b = f.beans[k], c = b.certs || {}, rc = b.recipe;
    var certs = Object.keys(c).filter(function (id) { return c[id] > 0; }).map(function (id) { return (BC_CERT[id] || id) + ' ' + BC_TIER[c[id]]; }).join(' · ');
    return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(b.name) + (f.active === k ? ' <span class="pill">in the grinder</span>' : '') + '</b><span>' + num(b.grams) + ' g left' + (b.bags ? ' · ' + b.bags + ' bag' + (b.bags > 1 ? 's' : '') : '') + '</span></div><span class="note">' + [num(b.cups || 0) + ' cups', b.good ? num(b.good) + ' well made' : '', b.avg ? b.avg.toFixed(2) + '★ recent' : '', b.calBest ? 'best dial-in ' + b.calBest + '%' : 'not dialed in', rc ? 'recipe grind ' + rc.g + ' · ' + rc.d + ' g in · ' + rc.y + ' g out' : '', b.fresh || ''].filter(Boolean).map(esc).join(' · ') + '</span>' + (certs ? '<br><span class="note">Certificates: ' + esc(certs) + '</span>' : '') + '</div>';
  });
  return ea + '<div class="card"><h2>Farm partners and beans</h2>' + js + '<div class="kpis">' + kpi('Farm partners', sm.farms, 'Top trust ' + (sm.top_trust || 0)) + kpi('Partner bean cups', sm.bean_cups, num(sm.grams) + ' g in the pantry') + kpi('Certificates', sm.certs, num(sm.mastery) + ' mastery points') + kpi('Best dial-in', sm.cal_best, '%') + '</div>' +
    (parts.length ? '<h2 style="margin-top:10px">Farms</h2><div class="rows">' + parts.join('') + '</div>' : '') + (beans.length ? '<h2 style="margin-top:10px">Beans</h2><div class="rows">' + beans.join('') + '</div>' : '') + '</div>';
}

/* ---------------- apps gallery ---------------- */
var APPS_API = 'https://qbubwemdvwflxvxwesrl.supabase.co/functions/v1/crm-apps';
var APPS = [], ASTATS = {}, AF = { q: '', status: '', platform: '' };
var STATUS_TXT = { live: 'Live', private: 'Private', 'in progress': 'In progress', paused: 'Paused', archived: 'Archived', lost: 'Lost', unchecked: 'To check' };
function loadApps() { return api('apps.list', {}, APPS_API).then(function (d) { APPS = d.apps || []; ASTATS = d.stats || {}; }); }
function initials(n) { return String(n || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
function thumbHTML(a) {
  if (a.thumb) return '<img src="' + esc(a.thumb) + '" alt="" loading="lazy">';
  return '<div class="mono" style="--h:' + hue(a.slug) + '"><span>' + esc(initials(a.name)) + '</span><small>' + esc(a.platform || '') + '</small></div>';
}
function spark(arr) {
  arr = arr || []; var max = Math.max.apply(null, arr.concat([1]));
  return '<span class="spark">' + arr.map(function (n) { return '<i style="height:' + Math.max(8, Math.round(n / max * 100)) + '%"' + (n ? '' : ' class="z"') + '></i>'; }).join('') + '</span>';
}
function appCard(a) {
  var st = ASTATS[a.slug] || {};
  return '<article class="app" data-app="' + esc(a.slug) + '"><div class="thumb">' + thumbHTML(a) + '<span class="pill st-app st-' + esc(a.status.replace(' ', '-')) + '">' + esc(STATUS_TXT[a.status] || a.status) + '</span></div>' +
    '<div class="ab"><b>' + esc(a.name) + '</b><span class="as">' + esc(a.summary || '') + '</span>' +
    '<div class="am">' + (a.tracked ? '<span><b>' + num(st.d7) + '</b> visits · 7d</span>' + spark(st.daily) : '<span class="note">' + esc(a.platform || '') + '</span>') + '</div></div></article>';
}
function appStrip() {
  var el = $('#appstrip'); if (!el) return;
  loadApps().then(function () {
    var top = APPS.filter(function (a) { return ['live', 'private'].indexOf(a.status) >= 0 && a.url; }).sort(byActivity).slice(0, 6);
    var tracked = APPS.filter(function (a) { return a.tracked; }), v7 = tracked.reduce(function (t, a) { return t + ((ASTATS[a.slug] || {}).d7 || 0); }, 0), today = tracked.reduce(function (t, a) { return t + ((ASTATS[a.slug] || {}).today || 0); }, 0);
    el.innerHTML = '<div class="card" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><h2 style="margin:0">Your apps</h2><span class="note">' + APPS.length + ' apps · ' + num(today) + ' visits today · ' + num(v7) + ' in 7 days</span><a href="#/apps" class="btn sm" style="margin-left:auto;text-decoration:none">See all</a></div>' + quick() + '<div class="apps mini">' + top.map(appCard).join('') + '</div></div>';
    $$('#appstrip [data-app]').forEach(function (c) { c.onclick = function () { appDrawer(c.dataset.app); }; });
    $$('#appstrip [data-qo]').forEach(function (c) { c.onclick = function (ev) { var x = APPS.filter(function (y) { return y.slug === c.dataset.qo; })[0]; if (x) openApp(x, ev); }; });
  }).catch(function () { el.innerHTML = ''; });
}
function appsView() {
  var m = $('#main');
  m.innerHTML = '<div class="head"><h1>Apps</h1><button class="btn pri" id="na">Add app</button></div>' +
    '<div class="bar"><input class="in search" id="aq" type="search" placeholder="Search apps" value="' + esc(AF.q) + '">' +
    '<select class="in" id="as"><option value="">All statuses</option>' + Object.keys(STATUS_TXT).map(function (k) { return '<option value="' + k + '"' + (AF.status === k ? ' selected' : '') + '>' + STATUS_TXT[k] + '</option>'; }).join('') + '</select>' +
    '<select class="in" id="ap"><option value="">All platforms</option></select></div><div id="akpi"></div><div id="agrid"><p class="note">Loading…</p></div>';
  $('#na').onclick = function () { appEdit(null); };
  $('#aq').oninput = function (e) { AF.q = e.target.value; drawApps(); };
  $('#as').onchange = function (e) { AF.status = e.target.value; drawApps(); };
  $('#ap').onchange = function (e) { AF.platform = e.target.value; drawApps(); };
  loadApps().then(function () {
    var plats = {}; APPS.forEach(function (a) { (a.platform || '').split(/\s*\+\s*/).forEach(function (p) { if (p) plats[p] = 1; }); });
    $('#ap').innerHTML = '<option value="">All platforms</option>' + Object.keys(plats).sort().map(function (p) { return '<option' + (AF.platform === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('');
    drawApps();
  }).catch(function (e) { $('#agrid').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function drawApps() {
  var q = AF.q.toLowerCase();
  var list = APPS.filter(function (a) {
    if (AF.status && a.status !== AF.status) return false;
    if (AF.platform && (a.platform || '').indexOf(AF.platform) < 0) return false;
    return !q || (a.name + ' ' + (a.summary || '') + ' ' + (a.functions || []).join(' ') + ' ' + a.platform + ' ' + a.category).toLowerCase().indexOf(q) >= 0;
  });
  var tracked = APPS.filter(function (a) { return a.tracked; });
  var sum = function (k) { return tracked.reduce(function (t, a) { return t + ((ASTATS[a.slug] || {})[k] || 0); }, 0); };
  $('#akpi').innerHTML = '<div class="kpis">' + kpi('Apps', APPS.length, APPS.filter(function (a) { return a.status === 'live' || a.status === 'private'; }).length + ' live or private') + kpi('Visits today', sum('today'), tracked.length + ' apps tracked') + kpi('Visits, 7 days', sum('d7'), num(sum('u7')) + ' unique visitor-days') + kpi('Visits, 30 days', sum('d30'), 'Bots are skipped; your own visits count') + '</div>';
  list.sort(byActivity);
  var groups = [['Most viewed and most active', ['live', 'private', 'in progress', 'unchecked']], ['Paused, archived or lost', ['paused', 'archived', 'lost']]];
  $('#agrid').innerHTML = list.length ? groups.map(function (g) {
    var xs = list.filter(function (a) { return g[1].indexOf(a.status) >= 0; });
    return xs.length ? '<h2 class="ah">' + g[0] + ' <span>' + xs.length + '</span></h2><div class="apps">' + xs.map(appCard).join('') + '</div>' : '';
  }).join('') : '<div class="card empty">No apps match.</div>';
  $$('#agrid [data-app]').forEach(function (c) { c.onclick = function () { appDrawer(c.dataset.app); }; });
}
function appDrawer(slug) {
  var a = APPS.filter(function (x) { return x.slug === slug; })[0]; if (!a) return;
  var st = ASTATS[slug] || {};
  var links = [[a.url, (a.links || []).length ? 'Live' : 'Open app'], [a.admin_url, 'Admin']].concat((a.links || []).map(function (l) { return [l.url, esc(l.label)]; })).concat([[a.repo && !(a.links || []).some(function (l) { return /github\.com/.test(l.url); }) ? 'https://github.com/' + a.repo.split(' ')[0] : null, 'GitHub']]).filter(function (l) { return l[0]; });
  var d = layer('<div class="dh"><h2>' + esc(a.name) + '</h2><span class="pill st-app st-' + esc(a.status.replace(' ', '-')) + '">' + esc(STATUS_TXT[a.status] || a.status) + '</span><button class="x" data-close aria-label="Close">×</button></div>' +
    '<div class="db"><div class="bigthumb">' + thumbHTML(a) + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap">' + links.map(function (l, i) { return '<a class="btn' + (i ? '' : ' pri') + '"' + (ssoField(a) && l[0] === a[ssoField(a)] ? ' data-sso="1"' : '') + ' href="' + esc(l[0]) + '" target="_blank" rel="noopener" style="text-decoration:none">' + l[1] + ' ↗</a>'; }).join('') + '</div>' +
    '<p>' + esc(a.summary || '') + '</p>' +
    ((a.functions || []).length ? '<div><label class="lb">What it does</label><ul class="fl">' + a.functions.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>' : '') +
    '<div class="grid2 meta2"><div><label class="lb">Platform</label>' + esc(a.platform || '—') + '</div><div><label class="lb">Type</label>' + esc(a.category || '—') + '</div>' + (a.repo ? '<div><label class="lb">Repo</label>' + esc(a.repo) + '</div>' : '') + (a.url ? '<div><label class="lb">Address</label><span style="word-break:break-all">' + esc(a.url.replace(/^https?:\/\//, '')) + '</span></div>' : '') + '</div>' +
    (a.notes ? '<div class="warn" style="background:var(--grey-l);color:#333">' + esc(a.notes) + '</div>' : '') +
    (a.access ? '<div><label class="lb">Passcodes and access</label><div class="acc"><pre id="accv" class="accv" hidden>' + esc(a.access) + '</pre><div style="display:flex;gap:8px"><button class="btn sm" id="accs">Show</button><button class="btn sm" id="accc">Copy</button></div></div><p class="note">Only visible to you after signing in to the CRM.</p></div>' : '') +
    '<div><label class="lb">Visits</label>' + (a.tracked ? '<div class="kpis k3">' + kpi('Today', st.today, '') + kpi('7 days', st.d7, num(st.u7) + ' unique') + kpi('30 days', st.d30, st.last ? 'Last ' + fmtDT(st.last) : 'No visits yet') + '</div><div id="adet"><p class="note">Loading…</p></div>' : '<p class="note">Not tracked. Visit counting works on apps I host on Vercel; turn it on in Edit after the tracking snippet is added to the app.</p>') + '</div></div>' +
    '<div class="df"><button class="btn danger" id="adel" style="margin-right:auto">Remove</button><button class="btn" data-close>Close</button><button class="btn pri" id="aed">Edit</button></div>', 'drawer');
  $$('[data-close]', d).forEach(function (b) { b.onclick = closeLayer; });
  $('#aed').onclick = function () { appEdit(a); };
  if (a.access) { $('#accs').onclick = function () { var v = $('#accv'); v.hidden = !v.hidden; this.textContent = v.hidden ? 'Show' : 'Hide'; }; $('#accc').onclick = function () { var b = this; try { navigator.clipboard.writeText(a.access).then(function () { b.textContent = 'Copied'; }); } catch (e) { toast('Copy failed'); } }; }
  $$('[data-sso]', d).forEach(function (l) { l.onclick = function (ev) { openApp(a, ev); }; });
  $('#adel').onclick = function () { confirmBox('Remove ' + a.name + ' from the gallery?', 'This only removes the card and its settings here. The app itself and its visit history stay untouched.', 'Remove card', function () { api('apps.delete', { id: a.id }, APPS_API).then(function () { toast('Removed'); if (location.hash.indexOf('apps') >= 0) appsView(); else dashboard(); }).catch(function (e) { toast(e.message); }); }); };
  if (a.tracked) api('apps.get', { slug: slug }, APPS_API).then(function (x) {
    var daily = x.daily || [], max = Math.max.apply(null, daily.map(function (r) { return r.n; }).concat([1]));
    $('#adet').innerHTML = '<div class="chart" style="height:110px">' + daily.map(function (r) { return '<div class="b" style="height:' + Math.max(2, Math.round(r.n / max * 100)) + '%" title="' + esc(r.d) + ': ' + r.n + ' visits, ' + r.u + ' unique"></div>'; }).join('') + '</div><div class="axis"><span>30 days ago</span><span>Today</span></div>' +
      '<div class="grid2" style="margin-top:14px"><div><label class="lb">Top pages (30 days)</label><div class="rows">' + ((x.pages || []).map(function (r) { return '<div class="r"><span style="word-break:break-all">' + esc(r.path) + '</span><b>' + num(r.n) + '</b></div>'; }).join('') || '<p class="note">None yet.</p>') + '</div></div>' +
      '<div><label class="lb">Where visitors came from</label><div class="rows">' + ((x.refs || []).map(function (r) { return '<div class="r"><span>' + esc(r.ref) + '</span><b>' + num(r.n) + '</b></div>'; }).join('') || '<p class="note">None yet.</p>') + '</div></div></div>';
  }).catch(function (e) { $('#adet').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function appEdit(a) {
  var n = !a; a = a || { status: 'live', category: 'Web app', platform: 'Vercel', functions: [], position: 100 };
  var d = layer('<div class="dh"><h2>' + (n ? 'Add app' : 'Edit ' + esc(a.name)) + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db">' +
    '<div class="grid2"><div><label class="lb" for="e_n">Name</label><input class="in" id="e_n" value="' + esc(a.name || '') + '"></div><div><label class="lb" for="e_s">Status</label><select class="in" id="e_s">' + Object.keys(STATUS_TXT).map(function (k) { return '<option value="' + k + '"' + (a.status === k ? ' selected' : '') + '>' + STATUS_TXT[k] + '</option>'; }).join('') + '</select></div></div>' +
    '<div><label class="lb" for="e_sum">One-line summary</label><input class="in" id="e_sum" value="' + esc(a.summary || '') + '"></div>' +
    '<div><label class="lb" for="e_f">What it does (one per line)</label><textarea class="in" id="e_f">' + esc((a.functions || []).join('\n')) + '</textarea></div>' +
    '<div class="grid2"><div><label class="lb" for="e_c">Type</label><input class="in" id="e_c" value="' + esc(a.category || '') + '" placeholder="Web app, Website, Automation…"></div><div><label class="lb" for="e_p">Platform</label><input class="in" id="e_p" value="' + esc(a.platform || '') + '" placeholder="Vercel + Supabase"></div></div>' +
    '<div><label class="lb" for="e_u">App address</label><input class="in" id="e_u" type="url" value="' + esc(a.url || '') + '" placeholder="https://…"></div>' +
    '<div class="grid2"><div><label class="lb" for="e_a">Admin link</label><input class="in" id="e_a" type="url" value="' + esc(a.admin_url || '') + '"></div><div><label class="lb" for="e_r">GitHub repo</label><input class="in" id="e_r" value="' + esc(a.repo || '') + '" placeholder="metalearnhub/…"></div></div>' +
    '<div class="grid2"><div><label class="lb" for="e_t">Thumbnail image link</label><input class="in" id="e_t" value="' + esc(a.thumb || '') + '" placeholder="https://… (square works best)"></div><div><label class="lb" for="e_o">Order</label><input class="in" id="e_o" type="number" value="' + esc(a.position) + '"></div></div>' +
    '<label class="check"><input type="checkbox" id="e_tr"' + (a.tracked ? ' checked' : '') + '><span>Count visits for this app. The app needs the tracking snippet with the name <code>' + esc(a.slug || 'its-slug') + '</code>.</span></label>' +
    '<div><label class="lb" for="e_l">More buttons (one per line: Label | https://…)</label><textarea class="in" id="e_l" placeholder="Beta | https://…&#10;Vercel | https://vercel.com/…&#10;Supabase | https://supabase.com/dashboard/project/…">' + esc((a.links || []).map(function (l) { return l.label + ' | ' + l.url; }).join('\n')) + '</textarea></div>' +
    '<div><label class="lb" for="e_ac">Passcodes and access (private, hidden until you tap Show)</label><textarea class="in" id="e_ac" autocomplete="off" placeholder="Shop passcode: …&#10;Admin PIN: …">' + esc(a.access || '') + '</textarea></div>' +
    '<div><label class="lb" for="e_no">Notes</label><textarea class="in" id="e_no">' + esc(a.notes || '') + '</textarea></div><div class="err" id="e_e"></div></div>' +
    '<div class="df"><button class="btn" data-close>Cancel</button><button class="btn pri" id="e_sv">Save</button></div>', 'drawer');
  $$('[data-close]', d).forEach(function (b) { b.onclick = closeLayer; });
  $('#e_sv').onclick = function () {
    var body = { id: a.id, slug: a.slug, name: $('#e_n').value, status: $('#e_s').value, summary: $('#e_sum').value, functions: $('#e_f').value.split('\n'), category: $('#e_c').value, platform: $('#e_p').value, url: $('#e_u').value, admin_url: $('#e_a').value, repo: $('#e_r').value, thumb: $('#e_t').value, position: $('#e_o').value, tracked: $('#e_tr').checked, notes: $('#e_no').value, links: $('#e_l').value, access: $('#e_ac').value };
    api('apps.save', { app: body }, APPS_API).then(function () { closeLayer(); toast('Saved'); if (location.hash.indexOf('apps') >= 0) appsView(); else dashboard(); }).catch(function (e) { $('#e_e').textContent = e.message; });
  };
}

/* ---------------- boot ---------------- */
function boot() {
  if (!TOK) return login();
  shell(); route();
}
window.addEventListener('hashchange', function () { closeLayer(); if (TOK) route(); });
boot();
})();
