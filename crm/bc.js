/* Barista City CRM: one table for every lead (downloads, emails, players, devices), a board whose steps run your actions,
   batch email / in-app / push / unlock, and analytics that follow whatever filter you set. Data: edge function crm-leads. */
(function () {
'use strict';
var X = window.CRMX, $ = X.$, $$ = X.$$, esc = X.esc, num = X.num, fmtD = X.fmtD, fmtDT = X.fmtDT, toast = X.toast, layer = X.layer, closeLayer = X.closeLayer;
var API = 'https://qbubwemdvwflxvxwesrl.supabase.co/functions/v1/crm-leads', OLD = 'https://qbubwemdvwflxvxwesrl.supabase.co/functions/v1/crm-bc';
var GAME = 'https://apps.dijaedadula.com/games/barista-city/';
function api(a, b) { return X.api(a, b, API); }
var D = null, LOADED = 0, LOADING = null;
var S = { tab: 'leads', q: '', sort: 'last_at', f: {}, sel: {}, range: 30, metric: 'leads', dim: 'stage', page: 1, atab: 'players' };
try { var sv = JSON.parse(localStorage.getItem('bcx_state') || '{}'); ['sort', 'f', 'range', 'metric', 'dim', 'atab'].forEach(function (k) { if (sv[k] != null) S[k] = sv[k]; }); } catch (e) {}
function save() { try { localStorage.setItem('bcx_state', JSON.stringify({ sort: S.sort, f: S.f, range: S.range, metric: S.metric, dim: S.dim, atab: S.atab })); } catch (e) {} }

/* ---------- small helpers ---------- */
var ACT = { none: 'No action', email: 'Email', note: 'In-app notification', msg: 'In-app message', push: 'Push notification', field: 'Change a field', batch: 'Put in a batch', tag: 'Add a tag', untag: 'Remove a tag', unlock: 'Unlock a feature', stage: 'Move to a step' };
var SENDY = { email: 1, note: 1, msg: 1, push: 1, unlock: 1 };
var ACTIVITY = { active: 'Played this week', cooling: 'Played this month', dormant: 'Quiet 30+ days', opened: 'Opened the game · stats off', downloaded: 'Downloaded · stats off', none: 'Not in the game yet' };
var IC = {
  mail: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', dl: '<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>', filter: '<path d="M4 5h16l-6 8v5l-4 2v-7z"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="m11 11 8-8m-3 3 3 3"/>', more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2m10-10 2-2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>', check: '<path d="m5 12 5 5 9-10"/>'
};
function ic(k, s) { return '<svg class="bic" viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
function ago(s) { if (!s) return ''; var m = Math.round((Date.now() - Date.parse(s)) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + 'm ago'; var h = Math.round(m / 60); if (h < 24) return h + 'h ago'; var d = Math.round(h / 24); if (d < 31) return d + 'd ago'; return fmtD(s); }
function who(l) { return l.name || l.email || (l.city || l.country ? 'Download from ' + [l.city, l.country].filter(Boolean).join(', ') : l.pids.length ? 'Player ' + l.pids[0].slice(2, 8) : 'Unknown'); }
function sub(l) { return l.name && l.email ? l.email : l.email ? (l.source || '') : l.device || ''; }
function stageOf(id) { return (D.stages || []).filter(function (s) { return s.id === id; })[0]; }
function stageName(id) { var s = stageOf(id); return s ? s.name : id; }
function dayKey(t) { return new Date(t + 8 * 3600e3).toISOString().slice(0, 10); }
function manilaDay(iso) { return iso ? dayKey(Date.parse(iso)) : null; }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
function osOf(l) { return String(l.device || '').split(' · ')[0] || ''; }
function lvlBand(l) { var v = l.lvl; return v == null ? 'No game data' : v < 3 ? 'Level 1-2' : v < 6 ? 'Level 3-5' : v < 10 ? 'Level 6-9' : 'Level 10+'; }
function chans(l) { return '<span class="bch">' + (l.reach.email ? '<i title="Can get email">' + ic('mail', 15) + '</i>' : '') + (l.reach.push ? '<i title="Push on">' + ic('bell', 15) + '</i>' : '') + (l.pids.length ? '<i title="In-app' + (l.reach.inapp ? '' : ' after their next update') + '"' + (l.reach.inapp ? '' : ' class="dim"') + '>' + ic('chat', 15) + '</i>' : '') + '</span>'; }
function stPill(id) { var s = stageOf(id) || { name: id, color: '#64748b' }; return '<span class="bst" style="--c:' + esc(s.color || '#64748b') + '">' + esc(s.name) + '</span>'; }
function actDot(a) { return a === 'active' ? 'ok' : a === 'cooling' || a === 'opened' ? 'mid' : a === 'dormant' ? 'low' : 'off'; }
function hasStats(l) { return l.stats != null ? !!l.stats : l.lvl != null; }

/* ---------- data ---------- */
function load(force) {
  if (D && !force && Date.now() - LOADED < 60e3) return Promise.resolve(D);
  if (LOADING) return LOADING;
  LOADING = api('bc.leads').then(function (d) { D = d; LOADED = Date.now(); LOADING = null; var ks = {}; D.leads.forEach(function (l) { ks[l.key] = 1; }); Object.keys(S.sel).forEach(function (k) { if (!ks[k]) delete S.sel[k]; }); return D; })
    .catch(function (e) { LOADING = null; throw e; });
  return LOADING;
}

/* ---------- filters ---------- */
var QUICK = [
  ['All leads', {}], ['Downloaded', { dl: 'yes' }], ['Gave email', { email: 'opted' }], ['Playing this week', { activity: ['active'] }],
  ['Early access', { early: 'has' }], ['Asked for invites', { early: 'asked' }], ['Gone quiet', { activity: ['dormant'] }], ['Push on', { push: 'yes' }]
];
function match(l, f, q) {
  f = f || {};
  if (q) { var hay = [l.name, l.email, l.city, l.country, l.device, l.version, l.batch, (l.tags || []).join(' '), stageName(l.stage), l.note].join(' ').toLowerCase(); if (hay.indexOf(q) < 0) return false; }
  if (f.stage && f.stage.length && f.stage.indexOf(l.stage) < 0) return false;
  if (f.activity && f.activity.length && f.activity.indexOf(l.activity) < 0) return false;
  if (f.dl === 'yes' && !l.downloaded) return false; if (f.dl === 'no' && l.downloaded) return false;
  if (f.email === 'opted' && !l.reach.email) return false; if (f.email === 'unsub' && !l.unsub) return false; if (f.email === 'none' && l.email) return false;
  if (f.early === 'asked' && !l.early_ask) return false; if (f.early === 'has' && !l.feats.length) return false;
  if (f.early === 'invited' && !(l.invites.length && !l.feats.length)) return false; if (f.early === 'not' && (l.feats.length || l.invites.length)) return false;
  if (f.feat && l.feats.indexOf(f.feat) < 0) return false;
  if (f.push === 'yes' && !l.reach.push) return false; if (f.push === 'no' && l.reach.push) return false;
  if (f.inapp === 'yes' && !l.reach.inapp) return false;
  if (f.played === 'yes' && !hasStats(l)) return false; if (f.played === 'no' && hasStats(l)) return false;
  if (f.batch) { if (f.batch === '(none)' ? l.batch : l.batch !== f.batch) return false; }
  if (f.tag && (l.tags || []).indexOf(f.tag) < 0) return false;
  if (f.env && (l.envs || []).indexOf(f.env) < 0) return false;
  if (f.country && l.country !== f.country) return false;
  if (f.os && osOf(l) !== f.os) return false;
  if (f.version && l.version !== f.version) return false;
  if (f.joined && (!l.first_at || Date.now() - Date.parse(l.first_at) > f.joined * 864e5)) return false;
  if (f.lvl && !((l.lvl || 0) >= +f.lvl)) return false;
  if (f.src && l.source !== f.src) return false;
  return true;
}
function rows() {
  var q = (S.q || '').toLowerCase().trim();
  var xs = D.leads.filter(function (l) { return match(l, S.f, q); });
  var k = S.sort, t = function (v) { return Date.parse(v) || 0; };
  var by = {
    last_at: function (a, b) { return t(b.last_at) - t(a.last_at); }, first_at: function (a, b) { return t(b.first_at) - t(a.first_at); },
    lvl: function (a, b) { return (b.lvl || 0) - (a.lvl || 0); }, served: function (a, b) { return (b.served || 0) - (a.served || 0); },
    play: function (a, b) { return (b.play_sec || 0) - (a.play_sec || 0); }, name: function (a, b) { return who(a).localeCompare(who(b)); },
    stage: function (a, b) { var sa = stageOf(a.stage), sb = stageOf(b.stage); return (sa ? sa.position : 99) - (sb ? sb.position : 99); }
  };
  return xs.sort(by[k] || by.last_at);
}
function fCount() { var n = 0; Object.keys(S.f).forEach(function (k) { var v = S.f[k]; if (Array.isArray(v) ? v.length : v) n++; }); return n; }
function fLabel(k, v) {
  var L = {
    stage: function () { return 'Step: ' + v.map(stageName).join(', '); }, activity: function () { return v.map(function (a) { return ACTIVITY[a]; }).join(', '); },
    dl: function () { return v === 'yes' ? 'Downloaded' : 'Not downloaded'; }, email: function () { return { opted: 'Gave email', unsub: 'Unsubscribed', none: 'No email' }[v]; },
    early: function () { return { asked: 'Asked for invites', has: 'Has early access', invited: 'Invited, not unlocked', not: 'No invite yet' }[v]; },
    feat: function () { var f = (D.features || []).filter(function (x) { return x.id === v; })[0]; return 'Has ' + (f ? f.name : v); },
    push: function () { return v === 'yes' ? 'Push on' : 'No push'; }, inapp: function () { return 'In-app ready'; }, played: function () { return v === 'yes' ? 'Shares game stats' : 'No game stats'; },
    batch: function () { return v === '(none)' ? 'No batch' : 'Batch: ' + v; }, tag: function () { return 'Tag: ' + v; }, env: function () { return v === 'dev' ? 'Dev game' : 'Beta game'; },
    country: function () { return v; }, os: function () { return v; }, version: function () { return v; }, joined: function () { return 'New in ' + v + ' days'; }, lvl: function () { return 'Level ' + v + '+'; }, src: function () { return 'From ' + v; }
  };
  return L[k] ? L[k]() : k;
}
function chipsHTML() {
  var out = Object.keys(S.f).filter(function (k) { var v = S.f[k]; return Array.isArray(v) ? v.length : v; }).map(function (k) { return '<button class="bchip on" data-rmf="' + k + '">' + esc(fLabel(k, S.f[k])) + ic('x', 14) + '</button>'; });
  return out.join('');
}
function quickHTML() {
  var cur = JSON.stringify(S.f);
  var views = QUICK.concat((D.views || []).map(function (v) { return [v.name, v.f, 1]; }));
  return views.map(function (v, i) { return '<button class="bchip' + (JSON.stringify(v[1]) === cur ? ' on' : '') + '" data-qv="' + i + '">' + esc(v[0]) + '</button>'; }).join('');
}
function bindChips(root, redraw) {
  var views = QUICK.concat((D.views || []).map(function (v) { return [v.name, v.f, 1]; }));
  $$('[data-qv]', root).forEach(function (b) { b.onclick = function () { S.f = JSON.parse(JSON.stringify(views[+b.dataset.qv][1])); S.page = 1; save(); redraw(); }; });
  $$('[data-rmf]', root).forEach(function (b) { b.onclick = function () { delete S.f[b.dataset.rmf]; S.page = 1; save(); redraw(); }; });
}
function uniq(xs) { var m = {}; xs.forEach(function (x) { if (x) m[x] = (m[x] || 0) + 1; }); return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }); }
function filterSheet(redraw) {
  var f = JSON.parse(JSON.stringify(S.f)), L = D.leads;
  var seg = function (k, opts) { return '<div class="bseg" data-k="' + k + '">' + [['', 'Any']].concat(opts).map(function (o) { return '<button data-v="' + esc(o[0]) + '"' + ((f[k] || '') === o[0] ? ' class="on"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
  var multi = function (k, opts) { var cur = f[k] || []; return '<div class="bseg multi" data-k="' + k + '">' + opts.map(function (o) { return '<button data-v="' + esc(o[0]) + '"' + (cur.indexOf(o[0]) >= 0 ? ' class="on"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
  var sel = function (k, opts, any) { return '<select class="in" data-sk="' + k + '"><option value="">' + esc(any) + '</option>' + opts.map(function (o) { o = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(o[0]) + '"' + (String(f[k] || '') === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
  var batches = uniq(L.map(function (l) { return l.batch; })), tags = uniq([].concat.apply([], L.map(function (l) { return l.tags || []; })));
  var d = layer('<div class="sheet-grip" aria-hidden="true"></div><div class="dh"><h2>Filter leads</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db bfil">' +
    '<label class="lb">Step on the board</label>' + multi('stage', D.stages.map(function (s) { return [s.id, s.name]; })) +
    '<label class="lb">Activity</label>' + multi('activity', Object.keys(ACTIVITY).map(function (k) { return [k, ACTIVITY[k]]; })) +
    '<label class="lb">Downloaded</label>' + seg('dl', [['yes', 'Yes'], ['no', 'No']]) +
    '<label class="lb">Email</label>' + seg('email', [['opted', 'Gave email'], ['unsub', 'Unsubscribed'], ['none', 'No email']]) +
    '<label class="lb">Early access</label>' + seg('early', [['has', 'Has it'], ['invited', 'Invited'], ['asked', 'Asked'], ['not', 'Not yet']]) +
    '<label class="lb">Shares game stats</label>' + seg('played', [['yes', 'Yes'], ['no', 'No']]) +
    '<label class="lb">Push notifications</label>' + seg('push', [['yes', 'On'], ['no', 'Off']]) +
    '<div class="grid2"><div><label class="lb">Feature unlocked</label>' + sel('feat', (D.features || []).map(function (x) { return [x.id, x.name]; }), 'Any feature') + '</div>' +
    '<div><label class="lb">Batch</label>' + sel('batch', [['(none)', 'No batch']].concat(batches), 'Any batch') + '</div>' +
    '<div><label class="lb">Tag</label>' + sel('tag', tags, 'Any tag') + '</div>' +
    '<div><label class="lb">Game</label>' + sel('env', [['beta', 'Beta'], ['dev', 'Dev']], 'Beta or Dev') + '</div>' +
    '<div><label class="lb">Country</label>' + sel('country', uniq(L.map(function (l) { return l.country; })), 'Any country') + '</div>' +
    '<div><label class="lb">Device</label>' + sel('os', uniq(L.map(osOf)), 'Any device') + '</div>' +
    '<div><label class="lb">Version</label>' + sel('version', uniq(L.map(function (l) { return l.version; })), 'Any version') + '</div>' +
    '<div><label class="lb">Came from</label>' + sel('src', uniq(L.map(function (l) { return l.source; })), 'Anywhere') + '</div>' +
    '<div><label class="lb">New in the last</label>' + sel('joined', [[7, '7 days'], [30, '30 days'], [90, '90 days']], 'Any time') + '</div>' +
    '<div><label class="lb">Level at least</label>' + sel('lvl', [[2, '2'], [5, '5'], [10, '10'], [20, '20']], 'Any level') + '</div></div>' +
    '</div><div class="df"><button class="btn" id="fclr">Clear all</button><button class="btn" id="fsave">Save as view</button><button class="btn pri" id="fgo">Show <span id="fn"></span></button></div>', 'modal sheet');
  var count = function () { var n = D.leads.filter(function (l) { return match(l, f, (S.q || '').toLowerCase().trim()); }).length; $('#fn', d).textContent = n + ' lead' + (n === 1 ? '' : 's'); };
  $$('.bseg', d).forEach(function (g) {
    var k = g.dataset.k, multi2 = g.classList.contains('multi');
    $$('button', g).forEach(function (b) { b.onclick = function () {
      if (multi2) { var cur = f[k] || [], v = b.dataset.v, i = cur.indexOf(v); if (i >= 0) cur.splice(i, 1); else cur.push(v); f[k] = cur; b.classList.toggle('on'); }
      else { f[k] = b.dataset.v; $$('button', g).forEach(function (x) { x.classList.toggle('on', x === b); }); }
      count();
    }; });
  });
  $$('[data-sk]', d).forEach(function (s) { s.onchange = function () { f[s.dataset.sk] = s.value; count(); }; });
  $('#fclr', d).onclick = function () { f = {}; S.f = {}; save(); closeLayer(); redraw(); };
  $('#fgo', d).onclick = function () { Object.keys(f).forEach(function (k) { var v = f[k]; if (Array.isArray(v) ? !v.length : !v) delete f[k]; }); S.f = f; S.page = 1; save(); closeLayer(); redraw(); };
  $('#fsave', d).onclick = function () {
    var name = prompt('Name this view (for example: Batch 1 testers)'); if (!name) return;
    Object.keys(f).forEach(function (k) { var v = f[k]; if (Array.isArray(v) ? !v.length : !v) delete f[k]; });
    var views = (D.views || []).filter(function (v) { return v.name !== name; }).concat([{ name: name, f: f }]);
    api('bc.cfg', { k: 'crm_views', v: views }).then(function () { D.views = views; S.f = f; save(); closeLayer(); toast('View saved'); redraw(); }).catch(function (e) { toast(e.message); });
  };
  count();
}

/* ---------- page shell ---------- */
var TABS = [['leads', 'Leads'], ['board', 'Board'], ['stats', 'Analytics'], ['updates', 'Updates'], ['setup', 'Setup']];
function view() {
  var parts = location.hash.replace(/^#\/?/, '').split('/'); S.tab = TABS.some(function (t) { return t[0] === parts[1]; }) ? parts[1] : 'leads'; if (S.tab === 'stats') S.atab = parts[2] === 'traffic' ? 'traffic' : 'players';
  var m = $('#main');
  m.innerHTML = '<div class="bhead"><h1>Barista City</h1><button class="btn sm bicon" id="brf" aria-label="Refresh">' + ic('refresh') + '</button></div>' +
    '<nav class="btabs" aria-label="Barista City">' + TABS.map(function (t) { return '<a href="#/barista/' + t[0] + '"' + (S.tab === t[0] ? ' class="on" aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav><div id="bx"><p class="note">Loading…</p></div>';
  $('#brf').onclick = function () { $('#bx').innerHTML = '<p class="note">Loading…</p>'; load(true).then(draw).catch(fail); };
  load().then(draw).catch(fail);
}
function fail(e) { var b = $('#bx'); if (b) b.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; }
function draw() { if (!$('#bx')) return; ({ leads: leadsTab, board: boardTab, stats: statsTab, updates: updatesTab, setup: setupTab })[S.tab](); liveBanner(); }
function liveBanner() {
  var b = $('#bx'); if (!b || D.live || S.tab === 'setup' || S.tab === 'updates' || (S.tab === 'stats' && S.atab === 'traffic')) return;
  var w = document.createElement('div'); w.className = 'blive'; w.innerHTML = ic('bolt', 16) + '<span><b>Live sending is off.</b> Messages, pushes and unlocks to players are held and logged. Test sends to you still go out.</span><a href="#/barista/setup">Setup</a>';
  b.insertBefore(w, b.firstChild);
}

/* ---------- leads tab ---------- */
var PAGE = 60;
function leadsTab() {
  var b = $('#bx'), xs = rows(), n = fCount();
  var reach = { e: xs.filter(function (l) { return l.reach.email; }).length, p: xs.filter(function (l) { return l.reach.push; }).length, a: xs.filter(function (l) { return l.pids.length; }).length };
  b.innerHTML = '<div class="btool"><input class="in" id="bq" type="search" placeholder="Search name, email, place, tag" value="' + esc(S.q) + '"><button class="btn" id="bfl">' + ic('filter', 16) + ' Filters' + (n ? ' <span class="bn">' + n + '</span>' : '') + '</button>' +
    '<select class="in" id="bso" aria-label="Sort"><option value="last_at">Latest activity</option><option value="first_at">Newest</option><option value="stage">Board step</option><option value="lvl">Level</option><option value="served">Drinks served</option><option value="play">Time played</option><option value="name">Name</option></select></div>' +
    '<div class="bchips">' + quickHTML() + '</div>' + (n ? '<div class="bchips">' + chipsHTML() + '</div>' : '') +
    (D.pulse ? '<p class="note bpulse">Last 24 hours on Beta: <b>' + num(D.pulse.game_visitors_24h) + '</b> device' + (D.pulse.game_visitors_24h === 1 ? '' : 's') + ' opened the game (anonymous visit counter, not tied to a lead) · <b>' + num(D.pulse.stats_players_24h) + '</b> share game stats. <a href="#/barista/stats/traffic">Traffic</a></p>' : '') +
    '<div class="bsum"><label class="bcheck"><input type="checkbox" id="ball"' + (xs.length && xs.every(function (l) { return S.sel[l.key]; }) ? ' checked' : '') + '><span>' + num(xs.length) + ' lead' + (xs.length === 1 ? '' : 's') + '</span></label><span class="note">' + ic('mail', 14) + num(reach.e) + ' ' + ic('bell', 14) + num(reach.p) + ' ' + ic('chat', 14) + num(reach.a) + '</span></div>' +
    '<div id="bl"></div>';
  var qt; $('#bq').oninput = function (e) { clearTimeout(qt); qt = setTimeout(function () { S.q = e.target.value; S.page = 1; var p = e.target.selectionStart; leadsTab(); var q = $('#bq'); q.focus(); try { q.setSelectionRange(p, p); } catch (er) {} }, 250); };
  $('#bfl').onclick = function () { filterSheet(leadsTab); };
  $('#bso').value = S.sort; $('#bso').onchange = function (e) { S.sort = e.target.value; save(); leadsTab(); };
  $('#ball').onchange = function (e) { xs.forEach(function (l) { if (e.target.checked) S.sel[l.key] = 1; else delete S.sel[l.key]; }); leadsTab(); };
  bindChips(b, leadsTab);
  var shown = xs.slice(0, S.page * PAGE);
  $('#bl').innerHTML = xs.length ? '<div class="tblwrap"><table class="tbl btbl"><thead><tr><th class="cb"></th><th>Lead</th><th>Step</th><th class="hide-m">Activity</th><th class="hide-m">Reach</th><th class="hide-m">Level</th><th class="hide-m">Batch</th><th class="hide-m">Last seen</th></tr></thead><tbody>' +
    shown.map(function (l) {
      return '<tr data-k="' + esc(l.key) + '"' + (S.sel[l.key] ? ' class="sel"' : '') + '><td class="cb"><input type="checkbox" data-sel="' + esc(l.key) + '"' + (S.sel[l.key] ? ' checked' : '') + ' aria-label="Select"></td>' +
        '<td class="who"><b><i class="bdot ' + actDot(l.activity) + '"></i>' + esc(who(l)) + '</b><span>' + esc(sub(l)) + '</span><span class="show-m">' + esc([l.lvl != null ? 'Lvl ' + l.lvl : '', l.served ? num(l.served) + ' drinks' : '', l.city || l.country || '', l.last_at ? ago(l.last_at) : ''].filter(Boolean).join(' · ')) + ' ' + chans(l) + '</span></td>' +
        '<td>' + stPill(l.stage) + (l.batch ? '<span class="pill show-m">' + esc(l.batch) + '</span>' : '') + '</td>' +
        '<td class="hide-m">' + esc(ACTIVITY[l.activity]) + '</td><td class="hide-m">' + chans(l) + '</td><td class="hide-m">' + (l.lvl != null ? l.lvl : '–') + (l.served ? '<span class="note"> · ' + num(l.served) + ' drinks</span>' : '') + '</td>' +
        '<td class="hide-m">' + esc(l.batch || '') + (l.tags || []).map(function (t) { return '<span class="pill">' + esc(t) + '</span>'; }).join('') + '</td><td class="hide-m">' + esc(ago(l.last_at)) + '</td></tr>';
    }).join('') + '</tbody></table></div>' + (xs.length > shown.length ? '<button class="btn bmore" id="bmo">Show ' + Math.min(PAGE, xs.length - shown.length) + ' more</button>' : '')
    : '<div class="empty">' + (D.leads.length ? 'No leads match. <a href="#" id="bclr">Clear filters</a>' : 'No leads yet. People show here when they open a download link, leave an email or share game stats.') + '</div>';
  if ($('#bclr')) $('#bclr').onclick = function (e) { e.preventDefault(); S.f = {}; S.q = ''; save(); leadsTab(); };
  if ($('#bmo')) $('#bmo').onclick = function () { S.page++; leadsTab(); };
  $$('#bl tbody tr').forEach(function (tr) {
    tr.onclick = function (e) {
      var cb = e.target.closest('[data-sel]');
      if (cb) { if (cb.checked) S.sel[cb.dataset.sel] = 1; else delete S.sel[cb.dataset.sel]; tr.classList.toggle('sel', cb.checked); batchBar(); return; }
      if (e.target.closest('td.cb')) { var c = $('input', tr); c.checked = !c.checked; c.onchange && c.onchange(); if (c.checked) S.sel[tr.dataset.k] = 1; else delete S.sel[tr.dataset.k]; tr.classList.toggle('sel', c.checked); batchBar(); return; }
      openLead(tr.dataset.k);
    };
  });
  batchBar();
}
function selected() { return D.leads.filter(function (l) { return S.sel[l.key]; }); }
function batchBar() {
  var old = $('#bbar'); if (old) old.remove();
  var ks = Object.keys(S.sel); if (!ks.length || S.tab !== 'leads') return;
  var bar = document.createElement('div'); bar.id = 'bbar'; bar.className = 'bbar';
  bar.innerHTML = '<button class="bx" id="bbx" aria-label="Clear selection">' + ic('x') + '</button><b>' + ks.length + ' selected</b><div class="bbtn">' +
    '<button data-ba="email">' + ic('mail') + '<span>Email</span></button><button data-ba="note">' + ic('chat') + '<span>In-app</span></button><button data-ba="push">' + ic('bell') + '<span>Push</span></button><button data-ba="more">' + ic('more') + '<span>More</span></button></div>';
  document.body.appendChild(bar);
  $('#bbx').onclick = function () { S.sel = {}; leadsTab(); };
  $$('[data-ba]', bar).forEach(function (bt) { bt.onclick = function () { var a = bt.dataset.ba; if (a === 'more') moreActions(selected()); else composer(a, selected()); }; });
}
window.addEventListener('hashchange', function () { var b = $('#bbar'); if (b && location.hash.indexOf('#/barista') !== 0) b.remove(); });
function moreActions(leads) {
  var d = layer('<div class="sheet-grip" aria-hidden="true"></div><div class="dh"><h2>' + leads.length + ' selected</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db sheet-list">' +
    [['msg', 'chat', 'Send an in-app message'], ['stage', 'bolt', 'Move to a step'], ['unlock', 'key', 'Unlock a feature'], ['batch', 'plus', 'Put in a batch'], ['tag', 'plus', 'Add a tag'], ['untag', 'x', 'Remove a tag'], ['field', 'gear', 'Set a field'], ['csv', 'dl', 'Export as CSV']]
      .map(function (x) { return '<button class="srow" data-m="' + x[0] + '">' + ic(x[1], 22) + '<span>' + x[2] + '</span></button>'; }).join('') + '</div>', 'modal sheet');
  $$('[data-m]', d).forEach(function (b) { b.onclick = function () { var m = b.dataset.m; closeLayer(); if (m === 'csv') exportCsv(leads); else composer(m, leads); }; });
}
function exportCsv(leads) {
  var cols = ['name', 'email', 'stage', 'activity', 'batch', 'tags', 'downloaded', 'country', 'city', 'device', 'version', 'lvl', 'served', 'play_sec', 'push', 'feats', 'first_at', 'last_at'];
  var cell = function (v) { v = v == null ? '' : Array.isArray(v) ? v.join('; ') : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var lines = [cols.join(',')].concat(leads.map(function (l) { return cols.map(function (c) { return cell(c === 'stage' ? stageName(l.stage) : l[c]); }).join(','); }));
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'barista-city-leads-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
}

/* ---------- composer: one form for every action, on a selection, a single lead, or a board step ---------- */
function actFields(t, a, opts) {
  a = a || {}; opts = opts || {};
  var link = '<label class="check"><input type="checkbox" id="cl"' + (a.link ? ' checked' : '') + '><span>Add a button that opens the game</span></label>';
  var feats = (D.features || []).map(function (f) { return '<option value="' + esc(f.id) + '"' + (a.feature === f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join('');
  if (t === 'email') return '<div><label class="lb" for="ct">Subject</label><input class="in" id="ct" maxlength="140" value="' + esc(a.title || '') + '" placeholder="A new latte art camp is open, {name}"></div><div><label class="lb" for="cb">Message</label><textarea class="in" id="cb" rows="7" placeholder="Write it like a note to a friend. {name} becomes their café name.">' + esc(a.body || '') + '</textarea></div>' + link + '<p class="note">Sent from ' + esc((D.mail || {}).from || 'hello@dijaedadula.com') + ' with an unsubscribe link. Only people who gave their email and are still subscribed get it.</p>';
  if (t === 'note' || t === 'msg') return '<div class="bseg" id="ck"><button data-v="note"' + (t === 'note' ? ' class="on"' : '') + '>Pop-up notification</button><button data-v="msg"' + (t === 'msg' ? ' class="on"' : '') + '>Message in their inbox</button></div><div><label class="lb" for="ct">Title</label><input class="in" id="ct" maxlength="80" value="' + esc(a.title || '') + '" placeholder="Fresh beans arrived"></div><div><label class="lb" for="cb">Text</label><textarea class="in" id="cb" rows="4" maxlength="600" placeholder="Short and friendly. {name} becomes their café name.">' + esc(a.body || '') + '</textarea></div><p class="note">Shows the next time they open the game. A pop-up shows once; a message stays in their inbox. Needs game build ' + D.inbox_build + ' or newer, which is on Dev now; players on older builds see it after they update.</p>';
  if (t === 'push') return '<div><label class="lb" for="ct">Title</label><input class="in" id="ct" maxlength="60" value="' + esc(a.title || '') + '" placeholder="Your regulars miss you"></div><div><label class="lb" for="cb">Text</label><textarea class="in" id="cb" rows="3" maxlength="160" placeholder="The café line is forming. Come pour a latte.">' + esc(a.body || '') + '</textarea></div><p class="note">Goes to phones that turned on reminders in the game. Tapping it opens the game.</p>';
  if (t === 'unlock') return '<div><label class="lb" for="cf">Feature</label><select class="in" id="cf">' + feats + '</select></div><div><label class="lb" for="ce">Game for invite links</label><select class="in" id="ce"><option value="beta">Beta game</option><option value="dev"' + (a.link === 'dev' ? ' selected' : '') + '>Dev game</option></select></div><p class="note">Players whose device is known get it turned on right away. People with only an email get the invite email with their own link.</p>';
  if (t === 'stage') return '<div><label class="lb" for="cs">Step</label><select class="in" id="cs">' + D.stages.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + (s.action && s.action.type !== 'none' ? ' (runs: ' + esc(ACT[s.action.type]) + ')' : '') + '</option>'; }).join('') + '</select></div><label class="check"><input type="checkbox" id="crun" checked><span>Also run the step\'s action</span></label>';
  if (t === 'batch') return '<div><label class="lb" for="cv">Batch name</label><input class="in" id="cv" list="cvl" value="' + esc(a.value || '') + '" placeholder="Batch 1 testers"><datalist id="cvl">' + uniq(D.leads.map(function (l) { return l.batch; })).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div><p class="note">Leave empty to take them out of their batch.</p>';
  if (t === 'tag' || t === 'untag') return '<div><label class="lb" for="cv">Tag</label><input class="in" id="cv" list="cvl" value="' + esc(a.value || '') + '" placeholder="vip"><datalist id="cvl">' + uniq([].concat.apply([], D.leads.map(function (l) { return l.tags || []; }))).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>';
  if (t === 'field') return '<div class="grid2"><div><label class="lb" for="ckf">Field</label><input class="in" id="ckf" value="' + esc(a.key || '') + '" placeholder="favorite_drink"></div><div><label class="lb" for="cv">Value</label><input class="in" id="cv" value="' + esc(a.value || '') + '" placeholder="Flat white"></div></div><p class="note">Leave the value empty to clear the field.</p>';
  return '';
}
function readAct(t, root) {
  var v = function (id) { var e = $(id, root); return e ? e.value.trim() : ''; };
  var a = { type: t };
  if (t === 'note' || t === 'msg') { var k = $('#ck button.on', root); a.type = k ? k.dataset.v : t; }
  if ($('#ct', root)) a.title = v('#ct'); if ($('#cb', root)) a.body = v('#cb'); if ($('#cl', root)) a.link = $('#cl', root).checked ? 'auto' : null;
  if (t === 'unlock') { a.feature = v('#cf'); a.link = v('#ce'); }
  if (t === 'stage') a.stage = v('#cs');
  if (t === 'batch' || t === 'tag' || t === 'untag' || t === 'field') a.value = v('#cv');
  if (t === 'field') a.key = v('#ckf').toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  return a;
}
function needText(a) { return (a.type === 'email' || a.type === 'note' || a.type === 'msg' || a.type === 'push') && (!a.title || !a.body) ? 'Write a ' + (a.type === 'email' ? 'subject' : 'title') + ' and a message first.' : (a.type === 'field' && !a.key) ? 'Name the field.' : ((a.type === 'tag' || a.type === 'untag') && !a.value) ? 'Type the tag.' : ''; }
function composer(t, leads, done) {
  var keys = leads.map(function (l) { return l.key; });
  var title = { email: 'Email', note: 'In-app', msg: 'In-app', push: 'Push notification', unlock: 'Unlock a feature', stage: 'Move to a step', batch: 'Put in a batch', tag: 'Add a tag', untag: 'Remove a tag', field: 'Set a field' }[t];
  var test = (D.test || {}).email;
  var d = layer('<div class="dh"><h2>' + esc(title) + ' · ' + leads.length + ' lead' + (leads.length === 1 ? '' : 's') + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db" id="cbx">' + actFields(t, {}) + '<div id="creach" class="breach note">Checking who it reaches…</div><div class="err" id="cerr"></div></div>' +
    '<div class="df">' + (SENDY[t] ? '<button class="btn" id="ctest">Send test to me</button>' : '') + '<button class="btn pri" id="cgo">' + (SENDY[t] ? 'Send' : 'Apply') + '</button></div>', 'modal');
  $$('#ck button', d).forEach(function (b) { b.onclick = function () { $$('#ck button', d).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
  var r0 = null;
  api('bc.act', { keys: keys, act: { type: t === 'msg' ? 'msg' : t, feature: (D.features[0] || {}).id }, dry_run: true }).then(function (r) {
    r0 = r; var el = $('#creach', d); if (!el) return;
    var line = SENDY[t] ? (r.can + ' of ' + r.total + ' can get it' + (r.skipped ? '; ' + r.skipped + ' have no ' + (t === 'email' ? 'email (or unsubscribed)' : t === 'push' ? 'push turned on' : t === 'unlock' ? 'device or email' : 'game device') : '') + '.') : 'Changes ' + r.total + ' lead' + (r.total === 1 ? '' : 's') + '. Nothing is sent to anyone.';
    if (t === 'email') line += ' Email left today: ' + num(r.mail.left) + ' of ' + num(r.mail.daily) + '.';
    if ((t === 'note' || t === 'msg') && r.reach.inapp_now < r.reach.inapp) line += ' ' + (r.reach.inapp - r.reach.inapp_now) + ' see it after they update the game.';
    if (SENDY[t] && !D.live) line += ' Live sending is off, so sending only holds and logs it. Test sends to you still go out.';
    el.textContent = line;
    if (SENDY[t] && !D.live) $('#cgo', d).textContent = 'Hold and log';
    else if (SENDY[t]) $('#cgo', d).textContent = 'Send to ' + r.can;
  }).catch(function (e) { $('#creach', d).textContent = e.message; });
  if ($('#ctest', d)) $('#ctest', d).onclick = function () {
    var a = readAct(t, d), er = needText(a); if (er && t !== 'unlock') { $('#cerr', d).textContent = er; return; }
    if (t === 'unlock') { $('#cerr', d).textContent = 'Unlocks have no test send. Make an invite link for yourself in Setup instead.'; return; }
    if (!test) { $('#cerr', d).textContent = 'Set your test email in Setup first.'; return; }
    this.disabled = true; var bt = this;
    api('bc.act', { keys: keys, act: a, test: true }).then(function (r) { bt.disabled = false; $('#cerr', d).textContent = ''; toast(r.sent ? 'Test sent to you' + (a.type === 'email' ? ' at ' + test : '') : (r.errors && r.errors[0] ? r.errors[0].error : 'Nothing sent')); }).catch(function (e) { bt.disabled = false; $('#cerr', d).textContent = e.message; });
  };
  $('#cgo', d).onclick = function () {
    var a = readAct(t, d), er = needText(a); if (er) { $('#cerr', d).textContent = er; return; }
    var go = function () {
      var bt = $('#cgo', d); bt.disabled = true; bt.textContent = 'Working…';
      var body = t === 'stage' ? { keys: keys, stage: a.stage, run: $('#crun', d).checked } : { keys: keys, act: a };
      api('bc.act', body).then(function (r) { closeLayer(); toast(resultText(r)); if (done) done(r); return load(true).then(draw); }).catch(function (e) { bt.disabled = false; bt.textContent = 'Try again'; $('#cerr', d).textContent = e.message; });
    };
    if (SENDY[a.type] && D.live && r0 && r0.can > 0) {
      var ok = $('#cgo', d); if (ok.dataset.sure) return go();
      ok.dataset.sure = 1; ok.textContent = 'Tap again to send to ' + r0.can + ' player' + (r0.can === 1 ? '' : 's'); return;
    }
    go();
  };
}
function resultText(r) {
  if (r.held) return 'Held and logged for ' + r.held + ' (live sending is off)' + (r.moved ? ', ' + r.moved + ' moved' : '');
  if (r.error) return r.error;
  if (r.moved && !r.ran) return r.moved + ' moved';
  var s = (r.moved ? r.moved + ' moved, ' : '') + (r.type === 'none' ? 'no action' : (r.sent || 0) + ' ' + (SENDY[r.type] ? 'sent' : 'updated'));
  if (r.failed) s += ', ' + r.failed + ' failed'; return s;
}

/* ---------- board: drag a lead to a step; the step's action runs (asks first unless you said not to) ---------- */
function actSummary(a) {
  a = a || {}; if (!a.type || a.type === 'none') return 'No action yet';
  var x = ACT[a.type];
  if (a.title) x += ': ' + a.title; else if (a.type === 'unlock') { var f = (D.features || []).filter(function (y) { return y.id === a.feature; })[0]; x += ': ' + (f ? f.name : a.feature); }
  else if (a.value) x += ': ' + (a.key ? a.key + ' = ' : '') + a.value; else if (a.type === 'stage') x += ': ' + stageName(a.stage);
  return x;
}
function boardTab() {
  var b = $('#bx'), xs = rows(), n = fCount();
  b.innerHTML = '<div class="btool"><input class="in" id="bq" type="search" placeholder="Search the board" value="' + esc(S.q) + '"><button class="btn" id="bfl">' + ic('filter', 16) + ' Filters' + (n ? ' <span class="bn">' + n + '</span>' : '') + '</button><button class="btn" id="bstg">' + ic('gear', 16) + ' Steps</button></div>' +
    (n ? '<div class="bchips">' + chipsHTML() + '</div>' : '') + '<p class="note bhint">Drag a card to another step. Press and hold on a phone, then drag. The step\'s action runs when the card lands.</p>' +
    '<div class="board bboard" id="bbd">' + D.stages.map(function (s) {
      var cs = xs.filter(function (l) { return l.stage === s.id; }), a = s.action || {};
      return '<section class="col bcol" data-st="' + esc(s.id) + '" style="--c:' + esc(s.color || '#64748b') + '"><header><div class="bch1"><b>' + esc(s.name) + '</b><span class="bcnt">' + cs.length + '</span><button class="bx" data-es="' + esc(s.id) + '" aria-label="Edit step">' + ic('gear', 16) + '</button></div>' +
        '<button class="bact' + (a.type && a.type !== 'none' ? ' on' : '') + '" data-es="' + esc(s.id) + '">' + ic('bolt', 14) + '<span>' + esc(actSummary(a)) + '</span></button></header><div class="cards">' +
        cs.slice(0, 200).map(function (l) { return '<div class="deal bcard" data-k="' + esc(l.key) + '"><b><i class="bdot ' + actDot(l.activity) + '"></i>' + esc(who(l)) + '</b><div class="who2">' + esc([l.lvl != null ? 'Lvl ' + l.lvl : '', l.city || l.country || '', ago(l.last_at)].filter(Boolean).join(' · ')) + '</div><div class="dm"><span>' + (l.batch ? '<span class="pill">' + esc(l.batch) + '</span>' : '') + (l.stage_auto ? '<span class="pill" title="Placed by what they did; drag to set it yourself">auto</span>' : '') + '</span>' + chans(l) + '</div></div>'; }).join('') +
        (cs.length > 200 ? '<p class="note">+' + (cs.length - 200) + ' more. Use filters to narrow.</p>' : '') + '</div></section>';
    }).join('') + '<button class="addd baddst" id="badd">' + ic('plus', 16) + ' Add a step</button></div>';
  var qt; $('#bq').oninput = function (e) { clearTimeout(qt); qt = setTimeout(function () { S.q = e.target.value; var p = e.target.selectionStart; boardTab(); var q = $('#bq'); q.focus(); try { q.setSelectionRange(p, p); } catch (er) {} }, 250); };
  $('#bfl').onclick = function () { filterSheet(boardTab); };
  $('#bstg').onclick = stepsManager; $('#badd').onclick = function () { stepEditor(null); };
  bindChips(b, boardTab);
  $$('[data-es]', b).forEach(function (x) { x.onclick = function (e) { e.stopPropagation(); stepEditor(x.dataset.es); }; });
  $$('.bcard', b).forEach(dragify);
}
var DRAG = null;
function dragify(card) {
  var st = null, timer = null;
  var begin = function (e) {
    var r = card.getBoundingClientRect(), g = card.cloneNode(true);
    g.className = 'deal bcard bghost'; g.style.width = r.width + 'px'; document.body.appendChild(g);
    DRAG = { key: card.dataset.k, g: g, dx: st.x - r.left, dy: st.y - r.top, from: card.closest('.bcol').dataset.st, over: null };
    card.classList.add('drag'); document.body.classList.add('bdragging'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) {}
    move(e);
  };
  var move = function (e) {
    if (!DRAG) return;
    DRAG.g.style.transform = 'translate(' + (e.clientX - DRAG.dx) + 'px,' + (e.clientY - DRAG.dy) + 'px) rotate(2deg)';
    var el = document.elementFromPoint(e.clientX, e.clientY), col = el && el.closest('.bcol');
    $$('.bcol.over').forEach(function (c) { if (c !== col) c.classList.remove('over'); });
    if (col) col.classList.add('over'); DRAG.over = col ? col.dataset.st : null;
    var bd = $('#bbd'); if (bd) { var br = bd.getBoundingClientRect(); if (e.clientX > br.right - 40) bd.scrollLeft += 14; else if (e.clientX < br.left + 40) bd.scrollLeft -= 14; }
  };
  var end = function () {
    clearTimeout(timer); if (!DRAG) return;
    var d = DRAG; DRAG = null; d.g.remove(); card.classList.remove('drag'); document.body.classList.remove('bdragging'); $$('.bcol.over').forEach(function (c) { c.classList.remove('over'); });
    if (d.over && d.over !== d.from) dropTo(d.key, d.over);
  };
  card.addEventListener('pointerdown', function (e) {
    if (e.button) return; st = { x: e.clientX, y: e.clientY, id: e.pointerId, t: e.pointerType, moved: false };
    if (e.pointerType !== 'mouse') timer = setTimeout(function () { if (st && !st.moved) begin(e); }, 300);
  });
  card.addEventListener('pointermove', function (e) {
    if (!st) return;
    var far = Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) > 8;
    if (!DRAG) { if (far) { st.moved = true; clearTimeout(timer); if (st.t === 'mouse') { begin(e); try { card.setPointerCapture(e.pointerId); } catch (er) {} } } return; }
    move(e);
  });
  card.addEventListener('pointerup', function () { var tap = st && !st.moved && !DRAG; end(); if (tap) openLead(card.dataset.k); st = null; });
  card.addEventListener('pointercancel', function () { clearTimeout(timer); if (!DRAG) st = null; });
  card.addEventListener('touchmove', function (e) { if (DRAG) { e.preventDefault(); var t = e.touches[0]; move({ clientX: t.clientX, clientY: t.clientY }); } }, { passive: false });
  card.addEventListener('touchend', function () { if (DRAG) { end(); st = null; } });
  card.addEventListener('contextmenu', function (e) { if (st && st.t !== 'mouse') e.preventDefault(); });
}
function dropTo(key, stage, after) {
  var l = D.leads.filter(function (x) { return x.key === key; })[0], s = stageOf(stage); if (!l || !s) return;
  var a = s.action || {}, has = a.type && a.type !== 'none';
  var run = function (doRun) {
    var prev = l.stage; l.stage = stage; l.stage_auto = false; if (S.tab === 'board') boardTab();
    api('bc.act', { keys: [key], stage: stage, run: doRun }).then(function (r) { toast(resultText(r)); if (after) after(); return load(true).then(draw); })
      .catch(function (e) { l.stage = prev; toast(e.message); draw(); });
  };
  if (!has) return run(false);
  if (a.ask === false) return run(true);
  var held = SENDY[a.type] && !D.live;
  var d = layer('<div class="dh"><h2>Move to ' + esc(s.name) + '?</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"><p><b>' + esc(who(l)) + '</b> moves to <b>' + esc(s.name) + '</b>. This step is set to: <b>' + esc(actSummary(a)) + '</b>.</p>' +
    (held ? '<p class="warn">Live sending is off, so the action is held and logged, not sent.</p>' : SENDY[a.type] ? '<p class="note">This reaches the player.</p>' : '') + '</div>' +
    '<div class="df"><button class="btn" id="dm1">Move only</button><button class="btn pri" id="dm2">' + (held ? 'Move and hold the action' : 'Move and run it') + '</button></div>', 'modal');
  $('#dm1', d).onclick = function () { closeLayer(); run(false); };
  $('#dm2', d).onclick = function () { closeLayer(); run(true); };
}
var COLORS = ['#64748b', '#1d4ed8', '#007a66', '#7c3aed', '#c2410c', '#9a5b00', '#be185d', '#0e7490'];
function saveStages(list, msg) { return api('bc.stages_save', { stages: list }).then(function (r) { D.stages = r.stages; toast(msg || 'Steps saved'); return load(true).then(draw); }).catch(function (e) { toast(e.message); }); }
function stepEditor(id) {
  var s = id ? JSON.parse(JSON.stringify(stageOf(id))) : { id: '', name: '', color: COLORS[D.stages.length % COLORS.length], action: { type: 'none' } };
  var a = s.action || { type: 'none' };
  var d = layer('<div class="dh"><h2>' + (id ? 'Edit step' : 'New step') + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db">' +
    '<div><label class="lb" for="sn">Name</label><input class="in" id="sn" maxlength="40" value="' + esc(s.name) + '" placeholder="Invited to camps"></div>' +
    '<div><label class="lb">Color</label><div class="bcolors">' + COLORS.map(function (c) { return '<button data-c="' + c + '" style="background:' + c + '"' + (s.color === c ? ' class="on"' : '') + ' aria-label="Color"></button>'; }).join('') + '</div></div>' +
    '<div><label class="lb" for="sa">When a lead is moved here</label><select class="in" id="sa">' + Object.keys(ACT).map(function (k) { return '<option value="' + k + '"' + (a.type === k ? ' selected' : '') + '>' + ACT[k] + '</option>'; }).join('') + '</select></div>' +
    '<div id="saf" class="bstack"></div>' +
    '<label class="check"><input type="checkbox" id="sask"' + (a.ask !== false ? ' checked' : '') + '><span>Ask me before it runs</span></label>' +
    '<div class="err" id="serr"></div></div><div class="df">' + (id ? '<button class="btn danger" id="sdel" style="margin-right:auto">Delete step</button>' : '') + '<button class="btn" id="stst">Send test to me</button><button class="btn pri" id="ssv">Save</button></div>', 'modal');
  var fields = function () { var t = $('#sa', d).value; $('#saf', d).innerHTML = t === 'none' ? '<p class="note">Moving a lead here only changes the step.</p>' : actFields(t === 'msg' ? 'msg' : t, a); $$('#ck button', d).forEach(function (b) { b.onclick = function () { $$('#ck button', d).forEach(function (x) { x.classList.toggle('on', x === b); }); }; }); $('#stst', d).hidden = !SENDY[t] || t === 'unlock'; if (t === 'stage') { var cr = $('#crun', d); if (cr) cr.parentNode.remove(); } };
  $('#sa', d).onchange = fields; fields();
  $$('.bcolors button', d).forEach(function (b) { b.onclick = function () { s.color = b.dataset.c; $$('.bcolors button', d).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
  var read = function () { var t = $('#sa', d).value, na = t === 'none' ? { type: 'none' } : readAct(t, $('#saf', d)); na.ask = $('#sask', d).checked; return na; };
  $('#stst', d).onclick = function () { var na = read(), er = needText(na); if (er) { $('#serr', d).textContent = er; return; } api('bc.act', { keys: [], act: na, test: true }).then(function (r) { toast(r.sent ? 'Test sent to you' : 'Nothing sent'); }).catch(function (e) { $('#serr', d).textContent = e.message; }); };
  $('#ssv', d).onclick = function () {
    var name = $('#sn', d).value.trim(); if (!name) { $('#serr', d).textContent = 'Give the step a name.'; return; }
    var na = read(), er = na.type !== 'none' && na.type !== 'unlock' && na.type !== 'stage' && na.type !== 'batch' ? needText(na) : ''; if (er) { $('#serr', d).textContent = er; return; }
    s.name = name; s.action = na;
    var list = D.stages.map(function (x) { return x.id === id ? s : x; }); if (!id) { s.id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'step'; while (stageOf(s.id)) s.id += '-2'; list.push(s); }
    closeLayer(); saveStages(list);
  };
  if ($('#sdel', d)) $('#sdel', d).onclick = function () {
    if (D.stages.length < 2) { $('#serr', d).textContent = 'Keep at least one step.'; return; }
    var n = D.leads.filter(function (l) { return l.stage === id && !l.stage_auto; }).length;
    if (!confirm('Delete the step "' + s.name + '"?' + (n ? ' The ' + n + ' lead' + (n === 1 ? '' : 's') + ' you placed here go back to the step that fits what they did.' : ''))) return;
    closeLayer(); saveStages(D.stages.filter(function (x) { return x.id !== id; }), 'Step deleted');
  };
}
function stepsManager() {
  var list = D.stages.slice();
  var d = layer('<div class="dh"><h2>Steps</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"><p class="note">Order is left to right on the board. Tap a step to change its name, color or action.</p><div id="sml" class="rows"></div></div><div class="df"><button class="btn" id="smadd">' + ic('plus', 16) + ' Add a step</button><button class="btn pri" id="smsv">Save order</button></div>', 'modal');
  var drawL = function () {
    $('#sml', d).innerHTML = list.map(function (s, i) { return '<div class="r bsr"><span class="bsw" style="background:' + esc(s.color) + '"></span><button class="blink" data-ed="' + esc(s.id) + '"><b>' + esc(s.name) + '</b><span class="note">' + esc(actSummary(s.action)) + '</span></button><span><button class="bx" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Move left">' + ic('up', 16) + '</button><button class="bx" data-dn="' + i + '"' + (i < list.length - 1 ? '' : ' disabled') + ' aria-label="Move right">' + ic('down', 16) + '</button></span></div>'; }).join('');
    $$('[data-up]', d).forEach(function (b) { b.onclick = function () { var i = +b.dataset.up; list.splice(i - 1, 0, list.splice(i, 1)[0]); drawL(); }; });
    $$('[data-dn]', d).forEach(function (b) { b.onclick = function () { var i = +b.dataset.dn; list.splice(i + 1, 0, list.splice(i, 1)[0]); drawL(); }; });
    $$('[data-ed]', d).forEach(function (b) { b.onclick = function () { stepEditor(b.dataset.ed); }; });
  };
  drawL();
  $('#smadd', d).onclick = function () { stepEditor(null); };
  $('#smsv', d).onclick = function () { closeLayer(); saveStages(list, 'Order saved'); };
}
function bcBars(list) {
  var max = Math.max.apply(null, list.map(function (x) { return x.n; }).concat([1]));
  return list.length ? '<div class="rows">' + list.map(function (x) { return '<div class="r" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(x.k) + '</span><b>' + num(x.n) + '</b></div><div class="meter"><i style="width:' + Math.round(x.n / max * 100) + '%"></i></div></div>'; }).join('') + '</div>' : '<p class="note">Nothing yet.</p>';
}
function bcScore(v) { return v == null ? '–' : v.toFixed(1) + ' / 5'; }
function bcDur(sec) { sec = sec || 0; var h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60); return h ? h + 'h ' + m + 'm' : m + 'm'; }
// latte art pictures for the player drawer, upright as served (same shapes as the game)
var BC_ART = {"Heart": "<path d=\"M0.0 -9.7L0.0 -10.2L0.4 -11.5L1.3 -13.5L2.8 -15.6L5.1 -17.6L7.9 -18.9L11.2 -19.4L14.5 -18.8L17.7 -17.2L20.2 -14.7L21.8 -11.7L22.4 -8.3L21.8 -4.8L20.2 -1.4L17.7 1.9L14.5 5.0L11.2 8.0L7.9 10.8L5.1 13.4L2.8 15.9L1.3 18.0L0.4 19.7L0.0 20.7L0.0 21.1L-0.0 20.7L-0.4 19.7L-1.3 18.0L-2.8 15.9L-5.1 13.4L-7.9 10.8L-11.2 8.0L-14.5 5.0L-17.7 1.9L-20.2 -1.4L-21.8 -4.8L-22.4 -8.3L-21.8 -11.7L-20.2 -14.7L-17.7 -17.2L-14.5 -18.8L-11.2 -19.4L-7.9 -18.9L-5.1 -17.6L-2.8 -15.6L-1.3 -13.5L-0.4 -11.5L-0.0 -10.2L-0.0 -9.7Z\" fill=\"#fdf8ee\"/>", "Tulip": "<path d=\"M0.0 -5.4L0.0 -5.6L0.2 -6.1L0.5 -6.9L1.1 -7.7L2.0 -8.5L3.1 -9.0L4.4 -9.2L5.7 -9.0L6.9 -8.3L7.9 -7.4L8.6 -6.2L8.8 -4.8L8.6 -3.5L7.9 -2.1L6.9 -0.8L5.7 0.4L4.4 1.5L3.1 2.6L2.0 3.7L1.1 4.7L0.5 5.5L0.2 6.1L0.0 6.6L0.0 6.7L-0.0 6.6L-0.2 6.1L-0.5 5.5L-1.1 4.7L-2.0 3.7L-3.1 2.6L-4.4 1.5L-5.7 0.4L-6.9 -0.8L-7.9 -2.1L-8.6 -3.5L-8.8 -4.8L-8.6 -6.2L-7.9 -7.4L-6.9 -8.3L-5.7 -9.0L-4.4 -9.2L-3.1 -9.0L-2.0 -8.5L-1.1 -7.7L-0.5 -6.9L-0.2 -6.1L-0.0 -5.6L-0.0 -5.4Z\" fill=\"#fdf8ee\"/><path fill-rule=\"evenodd\" d=\"M0.0 -2.6L0.0 -2.9L0.3 -3.9L0.9 -5.2L1.9 -6.7L3.5 -8.1L5.4 -9.0L7.7 -9.3L10.0 -8.9L12.1 -7.8L13.9 -6.1L15.0 -4.0L15.4 -1.7L15.0 0.8L13.9 3.1L12.1 5.4L10.0 7.5L7.7 9.5L5.4 11.4L3.5 13.3L1.9 15.0L0.9 16.4L0.3 17.6L0.0 18.3L0.0 18.6L-0.0 18.3L-0.3 17.6L-0.9 16.4L-1.9 15.0L-3.5 13.3L-5.4 11.4L-7.7 9.5L-10.0 7.5L-12.1 5.4L-13.9 3.1L-15.0 0.8L-15.4 -1.6L-15.0 -4.0L-13.9 -6.1L-12.1 -7.8L-10.0 -8.9L-7.7 -9.3L-5.4 -9.0L-3.5 -8.1L-1.9 -6.7L-0.9 -5.2L-0.3 -3.9L-0.0 -2.9L-0.0 -2.6ZM0.0 -4.5L0.0 -4.8L0.2 -5.5L0.7 -6.5L1.5 -7.6L2.6 -8.6L4.1 -9.3L5.8 -9.6L7.6 -9.3L9.2 -8.4L10.5 -7.2L11.4 -5.6L11.7 -3.8L11.4 -2.0L10.5 -0.2L9.2 1.5L7.6 3.1L5.8 4.7L4.1 6.1L2.6 7.5L1.5 8.8L0.7 9.9L0.2 10.8L0.0 11.3L0.0 11.5L-0.0 11.3L-0.2 10.8L-0.7 9.9L-1.5 8.8L-2.6 7.5L-4.1 6.1L-5.8 4.7L-7.6 3.1L-9.2 1.5L-10.5 -0.2L-11.4 -2.0L-11.7 -3.8L-11.4 -5.6L-10.5 -7.2L-9.2 -8.4L-7.6 -9.3L-5.8 -9.6L-4.1 -9.3L-2.6 -8.6L-1.5 -7.6L-0.7 -6.5L-0.2 -5.5L-0.0 -4.8L-0.0 -4.5Z\" fill=\"#fdf8ee\"/><path fill-rule=\"evenodd\" d=\"M0.0 0.5L0.0 -0.0L0.4 -1.4L1.3 -3.3L2.8 -5.5L5.1 -7.5L7.9 -8.8L11.2 -9.2L14.6 -8.6L17.7 -7.0L20.2 -4.6L21.9 -1.5L22.4 1.9L21.9 5.4L20.2 8.8L17.7 12.1L14.6 15.2L11.2 18.1L7.9 21.0L5.1 23.6L2.8 26.1L1.3 28.2L0.4 29.9L0.0 31.0L0.0 31.3L-0.0 31.0L-0.4 29.9L-1.3 28.2L-2.8 26.1L-5.1 23.6L-7.9 21.0L-11.2 18.1L-14.6 15.2L-17.7 12.1L-20.2 8.8L-21.9 5.4L-22.4 1.9L-21.9 -1.5L-20.2 -4.6L-17.7 -7.0L-14.6 -8.6L-11.2 -9.2L-7.9 -8.8L-5.1 -7.5L-2.8 -5.5L-1.3 -3.3L-0.4 -1.4L-0.0 -0.0L-0.0 0.5ZM0.0 -1.8L0.0 -2.2L0.3 -3.3L1.0 -4.9L2.3 -6.7L4.2 -8.3L6.5 -9.4L9.2 -9.8L12.0 -9.3L14.6 -8.0L16.7 -6.0L18.0 -3.5L18.5 -0.7L18.0 2.2L16.7 5.1L14.6 7.8L12.0 10.3L9.2 12.7L6.5 15.1L4.2 17.3L2.3 19.3L1.0 21.0L0.3 22.4L0.0 23.3L0.0 23.6L-0.0 23.3L-0.3 22.4L-1.0 21.0L-2.3 19.3L-4.2 17.3L-6.5 15.1L-9.2 12.7L-12.0 10.3L-14.6 7.8L-16.7 5.1L-18.0 2.2L-18.5 -0.7L-18.0 -3.5L-16.7 -6.0L-14.6 -8.0L-12.0 -9.3L-9.2 -9.8L-6.5 -9.4L-4.2 -8.3L-2.3 -6.7L-1.0 -4.9L-0.3 -3.3L-0.0 -2.2L-0.0 -1.8Z\" fill=\"#fdf8ee\"/><path d=\"M0.0 -27.0L0.0 -27.1L0.1 -27.6L0.4 -28.2L0.9 -29.0L1.7 -29.6L2.6 -30.1L3.7 -30.2L4.9 -30.0L5.9 -29.5L6.7 -28.7L7.3 -27.6L7.5 -26.5L7.3 -25.3L6.7 -24.2L5.9 -23.1L4.9 -22.1L3.7 -21.1L2.6 -20.1L1.7 -19.3L0.9 -18.4L0.4 -17.7L0.1 -17.2L0.0 -16.8L0.0 -16.7L-0.0 -16.8L-0.1 -17.2L-0.4 -17.7L-0.9 -18.4L-1.7 -19.3L-2.6 -20.1L-3.7 -21.1L-4.9 -22.1L-5.9 -23.1L-6.7 -24.2L-7.3 -25.3L-7.5 -26.5L-7.3 -27.6L-6.7 -28.7L-5.9 -29.5L-4.9 -30.0L-3.7 -30.2L-2.6 -30.1L-1.7 -29.6L-0.9 -29.0L-0.4 -28.2L-0.1 -27.6L-0.0 -27.1L-0.0 -27.0Z\" fill=\"#fdf8ee\"/>", "Rosetta": "<path d=\"M-3.7 -20.7Q-1.3 -18.3 0 -17.8\" stroke=\"#fdf8ee\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M3.7 -20.7Q1.3 -18.3 0 -17.8\" stroke=\"#fdf8ee\" stroke-width=\"1.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-6.8 -17.4Q-2.4 -13.1 0 -12.2\" stroke=\"#fdf8ee\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M6.8 -17.4Q2.4 -13.1 0 -12.2\" stroke=\"#fdf8ee\" stroke-width=\"1.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-9.4 -14.0Q-3.3 -8.0 0 -6.6\" stroke=\"#fdf8ee\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M9.4 -14.0Q3.3 -8.0 0 -6.6\" stroke=\"#fdf8ee\" stroke-width=\"1.5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-11.9 -10.5Q-4.2 -2.8 0 -1.2\" stroke=\"#fdf8ee\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M11.9 -10.5Q4.2 -2.8 0 -1.2\" stroke=\"#fdf8ee\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-14.4 -6.9Q-5.0 2.2 0 4.3\" stroke=\"#fdf8ee\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M14.4 -6.9Q5.0 2.2 0 4.3\" stroke=\"#fdf8ee\" stroke-width=\"1.9\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-16.7 -3.4Q-5.9 7.3 0 9.7\" stroke=\"#fdf8ee\" stroke-width=\"2.1\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M16.7 -3.4Q5.9 7.3 0 9.7\" stroke=\"#fdf8ee\" stroke-width=\"2.1\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-19.1 0.2Q-6.7 12.4 0 15.1\" stroke=\"#fdf8ee\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M19.1 0.2Q6.7 12.4 0 15.1\" stroke=\"#fdf8ee\" stroke-width=\"2.2\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M-21.3 3.8Q-7.5 17.5 0 20.4\" stroke=\"#fdf8ee\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M21.3 3.8Q7.5 17.5 0 20.4\" stroke=\"#fdf8ee\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M0 -21.8V18.5\" stroke=\"#fdf8ee\" stroke-width=\"0.9\"/>"};
(function () { var st = document.createElement('style'); st.textContent = '.bcArts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.bcArt{text-align:center}.bcArt svg{width:100%;max-width:120px;display:block;margin:0 auto 4px}.bcArt span{display:block;font-weight:700}.bcArt b{font-size:13px;color:var(--muted,#888)}'; document.head.appendChild(st); })();
function bcPname(p) { return p.name || ('Player ' + String(p.id).slice(2, 8)); }
function bcRate5(p) { return p.served ? Math.round((p.five || 0) / p.served * 100) : 0; }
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

/* ---------- one lead: everything about them, and actions for just them ---------- */
var kpi = X.kpi;
function kpiT(l, v, s2) { return '<div class="card kpi"><div class="l">' + esc(l) + '</div><div class="n">' + esc(v) + '</div><div class="s">' + esc(s2 || '') + '</div></div>'; }
function openLead(key, tab) {
  var l = D.leads.filter(function (x) { return x.key === key; })[0]; if (!l) return;
  tab = tab || 'overview';
  var d = layer('<div class="dh"><h2>' + esc(who(l)) + '</h2>' + stPill(l.stage) + '<button class="x" data-close aria-label="Close">×</button></div>' +
    '<div class="db"><div class="bqa"><button data-qa="email"' + (l.reach.email ? '' : ' disabled') + '>' + ic('mail') + '<span>Email</span></button><button data-qa="note"' + (l.pids.length ? '' : ' disabled') + '>' + ic('chat') + '<span>In-app</span></button><button data-qa="push"' + (l.reach.push ? '' : ' disabled') + '>' + ic('bell') + '<span>Push</span></button><button data-qa="unlock">' + ic('key') + '<span>Unlock</span></button><button data-qa="stage">' + ic('bolt') + '<span>Step</span></button></div>' +
    '<div class="tabs" id="ltb">' + [['overview', 'Overview'], ['game', 'Game'], ['activity', 'Activity'], ['notes', 'Notes & fields']].map(function (t) { return '<button data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div><div id="lbx" class="bstack"></div></div>', 'drawer');
  $$('[data-qa]', d).forEach(function (b) { b.onclick = function () { var a = b.dataset.qa; composer(a, [l], function () { setTimeout(function () { openLead(key, 'activity'); }, 400); }); }; });
  $$('#ltb button', d).forEach(function (b) { b.onclick = function () { $$('#ltb button', d).forEach(function (x) { x.classList.toggle('on', x === b); }); leadTab(l, b.dataset.t); }; });
  leadTab(l, tab);
}
function fact(k, v) { return v ? '<div class="r"><span class="note">' + esc(k) + '</span><span>' + v + '</span></div>' : ''; }
function leadTab(l, t) {
  var bx = $('#lbx'); if (!bx) return;
  if (t === 'overview') {
    var inv = l.invites.map(function (i) { return esc(i.feature) + ' ' + esc(i.state); }).join(', ');
    bx.innerHTML = '<div class="card"><div class="rows">' +
      fact('Step', stPill(l.stage) + (l.stage_auto ? ' <span class="note">placed by what they did</span>' : l.stage_at ? ' <span class="note">since ' + esc(fmtD(l.stage_at)) + '</span>' : '')) +
      fact('Activity', '<i class="bdot ' + actDot(l.activity) + '"></i>' + esc(ACTIVITY[l.activity]) + (l.last_seen ? ' · ' + esc(ago(l.last_seen)) : l.opened_at ? ' · first opened ' + esc(fmtD(l.opened_at)) : '') + (!hasStats(l) && (l.activity === 'opened' || l.activity === 'downloaded') ? '<br><span class="note">They play without sharing game stats, so levels, shifts and last played stay hidden until they turn Share game stats on.</span>' : '')) +
      fact('Email', l.email ? esc(l.email) + (l.unsub ? ' <span class="pill st-unsubscribed">unsubscribed</span>' : l.early_ask ? ' <span class="pill st-subscribed">asked for invites</span>' : '') + (l.email_at ? '<br><span class="note">gave it ' + esc(fmtD(l.email_at)) + (l.source ? ' · ' + esc(l.source) : '') + '</span>' : '') : '<span class="note">none</span>') +
      fact('Download', l.dl_at ? (l.downloaded ? 'Downloaded' : l.dl_opened ? 'Opened the link' : 'Link made') + ' · ' + esc(fmtD(l.dl_done_at || l.dl_at)) : l.pids.length ? 'Plays without a download link' : '') +
      fact('Place', esc([l.city, l.country].filter(Boolean).join(', '))) + fact('Device', esc([l.device, l.lang].filter(Boolean).join(' · '))) +
      fact('Game', l.pids.length ? esc((l.envs || []).map(function (e) { return e === 'dev' ? 'Dev' : 'Beta'; }).join(' + ') + (l.version ? ' · ' + l.version : '') + (l.build ? ' · build ' + l.build : '')) + ' · ' + l.pids.length + ' device' + (l.pids.length > 1 ? 's' : '') : '') +
      fact('Reach', chans(l) + ' <span class="note">' + [l.reach.email ? 'email' : '', l.reach.push ? 'push' : '', l.reach.inapp ? 'in-app' : l.pids.length ? 'in-app after update' : ''].filter(Boolean).join(', ') + '</span>') +
      fact('Early access', (l.feats.length ? '<b>' + esc(l.feats.join(', ')) + '</b> unlocked' : '') + (inv ? (l.feats.length ? '<br>' : '') + '<span class="note">Invites: ' + inv + '</span>' : '')) +
      fact('Batch', l.batch ? '<span class="pill">' + esc(l.batch) + '</span>' : '') + fact('Tags', (l.tags || []).map(function (x) { return '<span class="pill">' + esc(x) + '</span>'; }).join('')) +
      fact('Feedback', l.fb ? l.fb + ' note' + (l.fb > 1 ? 's' : '') + (l.rating ? ' · ' + l.rating + '★' : '') : '') +
      fact('First seen', esc(fmtDT(l.first_at))) + '</div></div>' +
      (l.lvl != null ? '<div class="kpis">' + kpi('Level', l.lvl, l.mode ? l.mode + ' mode' : '') + kpi('Drinks served', l.served, l.served ? Math.round((l.five || 0) / l.served * 100) + '% five-star' : '') + kpi('Shifts', l.shifts, l.best_shift ? 'best ' + num(l.best_shift) + ' pts' : '') + kpiT('Time played', bcDur(l.play_sec), num(l.opens) + ' opens') + '</div>' : '') +
      activityStrip(l);
  } else if (t === 'game') {
    var pid = l.pids.filter(function (p) { return true; });
    if (!pid.length || !hasStats(l)) { bx.innerHTML = '<p class="note">' + (pid.length ? 'This person has opened the game' + (l.opened_at ? ' (first on ' + esc(fmtD(l.opened_at)) + ')' : '') + ', but game stats sharing is off, so there are no levels or shifts to show.' : l.downloaded ? 'Downloaded the game. Game stats sharing is off, so there is no play data yet.' : 'No game data yet.') + '</p>'; return; }
    bx.innerHTML = (pid.length > 1 ? '<div class="bseg" id="lpd">' + pid.map(function (p, i) { return '<button data-p="' + esc(p) + '"' + (i ? '' : ' class="on"') + '>Device ' + (i + 1) + '</button>'; }).join('') + '</div>' : '') + '<div id="lgm"><p class="note">Loading…</p></div>';
    var show = function (p) { gameDetail(p); };
    $$('#lpd button').forEach(function (b) { b.onclick = function () { $$('#lpd button').forEach(function (x) { x.classList.toggle('on', x === b); }); show(b.dataset.p); }; });
    show(pid[0]);
  } else if (t === 'activity') {
    bx.innerHTML = activityStrip(l) + '<div class="card"><h2>History</h2><div id="llog"><p class="note">Loading…</p></div></div>';
    api('bc.lead', { key: l.key, email: l.email, pids: l.pids }).then(function (x) {
      var ev = [];
      x.log.forEach(function (e) { ev.push({ at: e.at, k: e.kind, t: e.detail }); });
      x.inbox.forEach(function (i) { ev.push({ at: i.created_at, k: i.kind === 'note' ? 'pop-up' : 'message', t: (i.title || '') + (i.read_at ? ' · read' : i.seen_at ? ' · seen' : ' · not opened yet') }); });
      x.invites.forEach(function (i) { ev.push({ at: i.created_at, k: 'invite', t: i.feature + (i.sent_at ? ' · sent' : ' · link made') + (i.revoked_at ? ' · turned off' : '') + (i.send_error ? ' · failed: ' + i.send_error : '') }); });
      if (l.email_at) ev.push({ at: l.email_at, k: 'email', t: 'Left their email' + (l.source ? ' (' + l.source + ')' : '') });
      if (l.dl_at) ev.push({ at: l.dl_at, k: 'download', t: l.downloaded ? 'Download link used' : 'Download link made' });
      if (l.played_at) ev.push({ at: l.played_at, k: 'game', t: 'First game stats' });
      ev.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      $('#llog').innerHTML = ev.length ? '<div class="tl">' + ev.map(function (e) { return '<div class="e"><time>' + esc(fmtDT(e.at)) + '</time><div><span class="k">' + esc(e.k) + '</span> · ' + esc(e.t || '') + '</div></div>'; }).join('') + '</div>' : '<p class="note">Nothing yet.</p>';
    }).catch(function (e) { $('#llog').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
  } else {
    var f = l.fields || {};
    bx.innerHTML = '<div><label class="lb" for="lbt">Batch</label><input class="in" id="lbt" list="lbtl" value="' + esc(l.batch || '') + '" placeholder="Batch 1 testers"><datalist id="lbtl">' + uniq(D.leads.map(function (x) { return x.batch; })).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
      '<div><label class="lb" for="ltg">Tags (comma separated)</label><input class="in" id="ltg" value="' + esc((l.tags || []).join(', ')) + '"></div>' +
      '<div><label class="lb">Fields</label><div id="lfs" class="bstack">' + Object.keys(f).map(function (k) { return '<div class="bkv"><input class="in" value="' + esc(k) + '" data-fk><input class="in" value="' + esc(f[k]) + '" data-fv></div>'; }).join('') + '</div><button class="btn sm" id="lfa" style="margin-top:6px">' + ic('plus', 14) + ' Add a field</button></div>' +
      '<div><label class="lb" for="lnt">Note</label><textarea class="in" id="lnt" rows="5" placeholder="Anything to remember about this player">' + esc(l.note || '') + '</textarea></div>' +
      '<div class="err" id="lerr"></div><button class="btn pri" id="lsv">Save</button>';
    $('#lfa').onclick = function () { var r = document.createElement('div'); r.className = 'bkv'; r.innerHTML = '<input class="in" placeholder="favorite_drink" data-fk><input class="in" placeholder="Flat white" data-fv>'; $('#lfs').appendChild(r); $('input', r).focus(); };
    $('#lsv').onclick = function () {
      var fields = {}; $$('#lfs .bkv').forEach(function (r) { var k = $('[data-fk]', r).value.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'), v = $('[data-fv]', r).value.trim(); if (k && v) fields[k] = v; });
      var body = { key: l.key, email: l.email, pids: l.pids, batch: $('#lbt').value.trim(), tags: $('#ltg').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean), fields: fields, note: $('#lnt').value.trim() };
      api('bc.lead_save', body).then(function () { toast('Saved'); l.batch = body.batch || null; l.tags = body.tags; l.fields = fields; l.note = body.note; load(true).then(draw); }).catch(function (e) { $('#lerr').textContent = e.message; });
    };
  }
}
function activityStrip(l) {
  if (!l.days || !l.days.length) return '';
  var m = {}; l.days.forEach(function (d) { m[d[0]] = d[1] + d[2]; });
  var cells = [], mx = 1; for (var i = 29; i >= 0; i--) { var k = dayKey(Date.now() - i * 864e5); cells.push([k, m[k] || 0]); mx = Math.max(mx, m[k] || 0); }
  return '<div class="card"><h2>Last 30 days in the game</h2><div class="bheat">' + cells.map(function (c) { return '<i title="' + c[0] + ': ' + c[1] + '" style="opacity:' + (c[1] ? 0.25 + 0.75 * c[1] / mx : 1) + '"' + (c[1] ? ' class="on"' : '') + '></i>'; }).join('') + '</div><div class="axis"><span>30 days ago</span><span>' + l.days.filter(function (d) { return Date.parse(d[0]) > Date.now() - 31 * 864e5; }).length + ' days played</span><span>Today</span></div></div>';
}
function gameDetail(id) {
  X.api('bc.player', { id: id }, OLD).then(function (x) {
    var el = $('#lgm'); if (!el) return;
    var p = x.player, ev = x.events || [], sn = p.snap || {}, st = sn.stats || {};
    var shifts = ev.filter(function (e) { return e.kind === 'shift' && e.data && e.data.shift; }).reverse(), sh = shifts.map(function (e) { return e.data.shift; });
    var maxP = Math.max.apply(null, sh.map(function (s) { return s.points || 0; }).concat([1]));
    var drinks = Object.keys(st.drinks || {}).map(function (k) { return { k: k, n: st.drinks[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var art = function (k, v) { return '<div class="bcArt"><svg viewBox="-50 -50 100 100" aria-hidden="true"><ellipse cx="47" cy="0" rx="6" ry="12" fill="#fbf8f2"/><circle r="46" fill="#fbf8f2"/><circle r="40" fill="#9a6038"/><g opacity="' + (v == null ? '.25' : '1') + '">' + BC_ART[k] + '</g></svg><span>' + k + '</span><b>' + (v == null ? 'not poured yet' : v + '%') + '</b></div>'; };
    el.innerHTML = '<p class="note">' + esc([p.name || 'No café name', p.device_label, (p.version || '') + (p.build ? ' build ' + p.build : ''), p.env === 'dev' ? 'Dev game' : 'Beta game'].filter(Boolean).join(' · ')) + '<br>First seen ' + esc(fmtDT(p.first_seen)) + ' · last played ' + esc(fmtDT(p.last_seen)) + '</p>' +
      '<div class="kpis">' + kpi('Drinks served', p.served, bcRate5(p) + '% five-star') + kpi('Shifts', p.shifts, num(p.clean_shifts) + ' with no walkouts') + kpi('Best shift', p.best_shift, 'points') + kpi('Coins', p.coins, p.rep != null ? (+p.rep).toFixed(1) + '★ café rating' : '') + '</div>' +
      '<div class="card"><h2>Points per shift</h2>' + (sh.length ? '<div class="chart">' + sh.slice(-40).map(function (s, i) { return '<div class="b" style="height:' + Math.max(2, Math.round((s.points || 0) / maxP * 100)) + '%" title="Shift ' + (i + 1) + ': ' + (s.points || 0) + ' points"></div>'; }).join('') + '</div>' : '<p class="note">No shifts since this player started sharing.</p>') + '</div>' +
      bcFarmPlayer(p, x.grants || []) +
      '<div class="card"><h2>Best latte art</h2><div class="bcArts">' + art('Heart', p.art_heart) + art('Tulip', p.art_tulip) + art('Rosetta', p.art_rosetta) + '</div></div>' +
      '<div class="card"><h2>Drinks made</h2>' + bcBars(drinks.slice(0, 12)) + '</div>' +
      '<p class="note">Player id ' + esc(p.id) + '. The player can delete this record by turning off Share gameplay stats in the game.</p>';
    $$('[data-grantoff]', el).forEach(function (bt) { bt.onclick = function () { if (!confirm('Turn off early access on this device? It goes back to the current features next time it opens.')) return; X.api('bc.grant_revoke', { id: +bt.dataset.grantoff }, OLD).then(function () { bt.textContent = 'Turned off'; bt.disabled = true; load(true); }); }; });
  }).catch(function (e) { var el = $('#lgm'); if (el) el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}

/* ---------- analytics: everything follows the filter you set on Leads ---------- */
var METRICS = [['leads', 'New leads'], ['downloads', 'Downloads'], ['emails', 'Email sign-ups'], ['active', 'Players who played'], ['shifts', 'Shifts played'], ['opens', 'Game opens'], ['sends', 'Messages sent']];
var DIMS = [['stage', 'Board step'], ['activity', 'Activity'], ['country', 'Country'], ['city', 'City'], ['os', 'Device'], ['version', 'Game version'], ['env', 'Beta or Dev'], ['batch', 'Batch'], ['source', 'Came from'], ['lvl', 'Level'], ['feat', 'Early access'], ['reach', 'How you can reach them']];
function series(xs, metric, days) {
  var out = [], ix = {}; for (var i = days - 1; i >= 0; i--) { var k = dayKey(Date.now() - i * 864e5); ix[k] = out.length; out.push({ d: k, n: 0 }); }
  var add = function (iso, n) { var k = manilaDay(iso); if (k && ix[k] != null) out[ix[k]].n += n || 1; };
  if (metric === 'sends') { (D.sends || []).forEach(function (s) { if (!s.test) add(s.at, s.sent || 0); }); return out; }
  xs.forEach(function (l) {
    if (metric === 'leads') add(l.first_at); else if (metric === 'downloads') { if (l.dl_done_at) add(l.dl_done_at); } else if (metric === 'emails') add(l.email_at);
    else (l.days || []).forEach(function (d) { if (ix[d[0]] == null) return; out[ix[d[0]]].n += metric === 'active' ? 1 : metric === 'shifts' ? d[2] : d[1]; });
  });
  return out;
}
function prevTotal(xs, metric, days) {
  var lo = Date.now() - 2 * days * 864e5, hi = Date.now() - days * 864e5, n = 0, inR = function (iso) { var t = Date.parse(iso); return t >= lo && t < hi; };
  if (metric === 'sends') { (D.sends || []).forEach(function (s) { if (!s.test && inR(s.at)) n += s.sent || 0; }); return n; }
  xs.forEach(function (l) {
    if (metric === 'leads') { if (l.first_at && inR(l.first_at)) n++; } else if (metric === 'downloads') { if (l.dl_done_at && inR(l.dl_done_at)) n++; } else if (metric === 'emails') { if (l.email_at && inR(l.email_at)) n++; }
    else (l.days || []).forEach(function (d) { if (inR(d[0] + 'T04:00:00Z')) n += metric === 'active' ? 1 : metric === 'shifts' ? d[2] : d[1]; });
  });
  return n;
}
function dimOf(l, k) {
  if (k === 'stage') return [stageName(l.stage)]; if (k === 'activity') return [ACTIVITY[l.activity]]; if (k === 'os') return [osOf(l) || 'Unknown'];
  if (k === 'city') return [[l.city, l.country].filter(Boolean).join(', ') || 'Unknown']; if (k === 'env') return l.envs && l.envs.length ? l.envs.map(function (e) { return e === 'dev' ? 'Dev' : 'Beta'; }) : ['Not playing yet'];
  if (k === 'batch') return [l.batch || 'No batch']; if (k === 'lvl') return [lvlBand(l)]; if (k === 'feat') return l.feats.length ? l.feats : [l.invites.length ? 'Invited, not unlocked' : l.early_ask ? 'Asked, not invited' : 'None'];
  if (k === 'reach') { var r = []; if (l.reach.email) r.push('Email'); if (l.reach.push) r.push('Push'); if (l.reach.inapp) r.push('In-app now'); else if (l.pids.length) r.push('In-app after update'); return r.length ? r : ['Cannot reach yet']; }
  return [l[k] || 'Unknown'];
}
var DIMF = { stage: function (l) { return { stage: [l.stage] }; }, activity: function (l) { return { activity: [l.activity] }; }, country: function (l) { return l.country ? { country: l.country } : null; }, os: function (l) { return osOf(l) ? { os: osOf(l) } : null; }, version: function (l) { return l.version ? { version: l.version } : null; }, batch: function (l) { return { batch: l.batch || '(none)' }; }, source: function (l) { return l.source ? { src: l.source } : null; } };
function bars(list, total, clickable) {
  var max = Math.max.apply(null, list.map(function (x) { return x.n; }).concat([1]));
  return list.length ? '<div class="rows">' + list.map(function (x, i) { return '<div class="r bbar1' + (clickable ? ' click' : '') + '" data-bi="' + i + '"><div class="bbl"><span>' + esc(x.k) + '</span><b>' + num(x.n) + (total ? ' <span class="note">' + pct(x.n, total) + '%</span>' : '') + '</b></div><div class="meter"><i style="width:' + Math.round(x.n / max * 100) + '%"></i></div></div>'; }).join('') + '</div>' : '<p class="note">Nothing yet.</p>';
}
function statsTab() {
  if (S.atab === 'traffic') return trafficTab();
  var b = $('#bx'), xs = rows(), n = fCount(), R = S.range, T = xs.length;
  var c = function (fn) { return xs.filter(fn).length; };
  var dl = c(function (l) { return l.downloaded; }), em = c(function (l) { return l.reach.email; }), pl = c(function (l) { return hasStats(l); }), act7 = c(function (l) { return l.activity === 'active'; }), ea = c(function (l) { return l.feats.length; });
  var opened = c(function (l) { return l.dl_opened || l.pids.length; }), linked = c(function (l) { return l.dl_at || l.pids.length; });
  var s = series(xs, S.metric, R), tot = s.reduce(function (a, x) { return a + x.n; }, 0), prev = prevTotal(xs, S.metric, R), mx = Math.max.apply(null, s.map(function (x) { return x.n; }).concat([1]));
  var delta = prev ? Math.round((tot - prev) / prev * 100) : null;
  var dm = {}; xs.forEach(function (l) { dimOf(l, S.dim).forEach(function (k) { dm[k] = (dm[k] || 0) + 1; }); });
  var dlist = Object.keys(dm).map(function (k) { return { k: k, n: dm[k] }; }).sort(function (a, b2) { return b2.n - a.n; }).slice(0, 15);
  var players = xs.filter(function (l) { return l.lvl != null; }), avg = function (f) { var v = players.map(f).filter(function (x) { return x != null; }); return v.length ? v.reduce(function (a, x) { return a + x; }, 0) / v.length : null; };
  var sendsR = (D.sends || []).filter(function (x) { return !x.test && Date.parse(x.at) > Date.now() - R * 864e5; });
  var byCh = {}; sendsR.forEach(function (x) { var k = ACT[x.channel] || x.channel, o = byCh[k] = byCh[k] || { sent: 0, failed: 0, held: 0, n: 0 }; o.sent += x.sent || 0; o.failed += x.failed || 0; o.held += x.held || 0; o.n++; });
  var fbk = (D.feedback || []), cs = fbk.filter(function (f) { return f.kind === 'csat'; }), q = function (k) { var v = cs.map(function (f) { return +(f.csat || {})[k]; }).filter(function (x) { return x >= 1 && x <= 5; }); return v.length ? (v.reduce(function (a, x) { return a + x; }, 0) / v.length).toFixed(1) + ' / 5' : '–'; };
  var funnel = [['Got a download link', linked], ['Opened it or played', opened], ['Played with stats on', pl], ['Gave their email', em], ['Played this week', act7], ['Has early access', ea]];
  b.innerHTML = aSeg() + '<div class="btool"><button class="btn" id="bfl">' + ic('filter', 16) + ' ' + (n ? n + ' filter' + (n > 1 ? 's' : '') : 'All leads') + '</button><select class="in" id="brg" aria-label="Period"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div>' +
    '<div class="bchips">' + quickHTML() + '</div>' + (n ? '<div class="bchips">' + chipsHTML() + '</div>' : '') +
    '<div class="kpis bk6">' + kpi('Leads', T, c(function (l) { return l.first_at && Date.parse(l.first_at) > Date.now() - R * 864e5; }) + ' new in ' + R + ' days') + kpi('Downloaded', dl, pct(dl, T) + '% of leads') + kpi('Gave email', em, pct(em, T) + '% can get email') +
    kpi('Played', pl, pct(pl, T) + '% share game stats') + kpi('Played this week', act7, pct(act7, pl) + '% of players') + kpi('Early access', ea, c(function (l) { return l.early_ask && !l.feats.length; }) + ' asked and waiting') + '</div>' +
    '<div class="dash2"><div class="card"><div class="bch2"><h2>Trend</h2><select class="in" id="bmt">' + METRICS.map(function (m) { return '<option value="' + m[0] + '"' + (S.metric === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div>' +
    '<div class="btot"><b>' + num(tot) + '</b><span class="note">in ' + R + ' days' + (delta != null ? ' · <span class="' + (delta >= 0 ? 'up' : 'dn') + '">' + (delta >= 0 ? '+' : '') + delta + '%</span> vs the ' + R + ' days before' : prev === 0 && tot ? ' · new this period' : '') + '</span></div>' +
    '<div class="chart bchart">' + s.map(function (x) { return '<div class="b" style="height:' + Math.max(x.n ? 4 : 1, Math.round(x.n / mx * 100)) + '%" title="' + esc(fmtD(x.d + 'T04:00:00Z')) + ': ' + x.n + '"></div>'; }).join('') + '</div><div class="axis"><span>' + esc(fmtD(s[0].d + 'T04:00:00Z')) + '</span><span>Busiest day: ' + num(mx === 1 && !tot ? 0 : mx) + '</span><span>Today</span></div></div>' +
    '<div class="card"><h2>Funnel</h2><p class="note" style="margin:-8px 0 8px">Of ' + num(T) + ' leads in this view</p>' + bars(funnel.map(function (f) { return { k: f[0], n: f[1] }; }), T) + '</div></div>' +
    '<div class="dash2"><div class="card"><div class="bch2"><h2>Break down by</h2><select class="in" id="bdm">' + DIMS.map(function (m) { return '<option value="' + m[0] + '"' + (S.dim === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div>' + bars(dlist, T, !!DIMF[S.dim]) + (DIMF[S.dim] ? '<p class="note" style="margin-top:8px">Tap a bar to see those leads.</p>' : '') + '</div>' +
    '<div class="card"><h2>How they play</h2>' + (players.length ? '<div class="rows">' + fact('Players in this view', num(players.length)) + fact('Average level', avg(function (l) { return l.lvl; }).toFixed(1)) + fact('Average drinks served', num(Math.round(avg(function (l) { return l.served; }) || 0))) +
    fact('Average time played', bcDur(avg(function (l) { return l.play_sec; }))) + fact('Five-star drinks', pct(players.reduce(function (a, l) { return a + (l.five || 0); }, 0), players.reduce(function (a, l) { return a + (l.served || 0); }, 0)) + '%') + fact('Push turned on', pct(c(function (l) { return l.reach.push; }), players.length) + '% of players') + '</div>' : '<p class="note">No game stats in this view yet.</p>') + '</div></div>' +
    '<div class="dash2"><div class="card"><h2>What you sent in ' + R + ' days</h2>' + (Object.keys(byCh).length ? '<div class="rows">' + Object.keys(byCh).map(function (k) { var o = byCh[k]; return fact(k, '<b>' + num(o.sent) + '</b> sent' + (o.failed ? ' · ' + o.failed + ' failed' : '') + (o.held ? ' · ' + o.held + ' held' : '') + ' <span class="note">(' + o.n + ' time' + (o.n > 1 ? 's' : '') + ')</span>'); }).join('') + '</div>' : '<p class="note">Nothing sent in this period.</p>') + '<p class="note" style="margin-top:8px">All sends are listed in Setup.</p></div>' +
    '<div class="card"><h2>What players say</h2><div class="rows">' + fact('Easy to play', q('ease')) + fact('Latte art fun', q('art')) + fact('Feels like a real café', q('realism')) + fact('Surveys', num(cs.length)) + '</div>' +
    (fbk.filter(function (f) { return f.message; }).slice(0, 4).map(function (f) { return '<p class="bquote">' + esc(f.message) + '<span class="note">' + esc(fmtD(f.at)) + (f.rating ? ' · ' + f.rating + '★' : '') + '</span></p>'; }).join('')) + '</div></div>';
  bindASeg(b);
  $('#brg').value = String(R); $('#brg').onchange = function (e) { S.range = +e.target.value; save(); statsTab(); };
  $('#bmt').onchange = function (e) { S.metric = e.target.value; save(); statsTab(); };
  $('#bdm').onchange = function (e) { S.dim = e.target.value; save(); statsTab(); };
  $('#bfl').onclick = function () { filterSheet(statsTab); };
  bindChips(b, statsTab);
  if (DIMF[S.dim]) $$('.bbar1.click', b).forEach(function (r) { r.onclick = function () {
    var k = dlist[+r.dataset.bi].k, l = xs.filter(function (x) { return dimOf(x, S.dim).indexOf(k) >= 0; })[0], add = l && DIMF[S.dim](l);
    if (!add) return; Object.keys(add).forEach(function (kk) { S.f[kk] = add[kk]; }); save(); location.hash = '#/barista/leads';
  }; });
}

/* ---------- traffic: anonymous visits to the download page, the game and the Apps hub (edge fn bc-track), where they came from,
   and how many go on to get the game, give an email, play and come back. Data: crm-leads bc.traffic (SQL bc_traffic). ---------- */
var TS = { range: 30, from: '', to: '', env: 'beta', f: {}, metric: 'visitors', dim: 'src' };
try { var tsv = JSON.parse(localStorage.getItem('bcx_tr') || '{}'); Object.keys(TS).forEach(function (k) { if (tsv[k] != null) TS[k] = tsv[k]; }); } catch (e) {}
function tsave() { try { localStorage.setItem('bcx_tr', JSON.stringify(TS)); } catch (e) {} }
var TR = {};
function trSpan() {
  var today = dayKey(Date.now()), lo, hi;
  if (TS.range === 'custom' && TS.from) { lo = TS.from; hi = TS.to && TS.to >= TS.from ? TS.to : today; }
  else { hi = today; lo = dayKey(Date.now() - ((+TS.range || 30) - 1) * 864e5); }
  var t0 = Date.parse(lo + 'T04:00:00Z'), len = Math.round((Date.parse(hi + 'T04:00:00Z') - t0) / 864e5) + 1;
  return { lo: lo, hi: hi, len: len, plo: dayKey(t0 - len * 864e5), phi: dayKey(t0 - 864e5) };
}
function trLoad(force) {
  var sp = trSpan(), key = TS.env + '|' + sp.plo;
  if (!force && TR[key] && Date.now() - TR[key].t < 60e3) return Promise.resolve(TR[key].d);
  return api('bc.traffic', { env: TS.env, from: sp.plo }).then(function (d) { TR[key] = { t: Date.now(), d: d }; return d; });
}
var SRCN = { linkedin: 'LinkedIn', facebook: 'Facebook', messenger: 'Messenger', instagram: 'Instagram', threads: 'Threads', x: 'X', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', youtube: 'YouTube', reddit: 'Reddit', tiktok: 'TikTok', whatsapp: 'WhatsApp', telegram: 'Telegram', line: 'LINE', challenge: "A friend's challenge", email: 'Email', newsletter: 'Newsletter' };
var PAGEN = { get: 'Download page', game: 'Game', hub: 'Apps hub' }, DEVN = { phone: 'Phone', tablet: 'Tablet', computer: 'Computer' };
var regionN = null;
function countryName(c) { if (!c) return 'Unknown'; try { regionN = regionN || new Intl.DisplayNames(['en'], { type: 'region' }); return regionN.of(c) || c; } catch (e) { return c; } }
function srcName(v) { return v.src ? (SRCN[v.src] || v.src) + (v.med === 'app' ? ' (app)' : '') : 'Direct or unknown'; }
var TDIMS = [['src', 'Source'], ['camp', 'Campaign'], ['med', 'Medium'], ['ref', 'Referring site'], ['dev', 'Device type'], ['os', 'System'], ['country', 'Country'], ['land', 'First page']];
function tdim(v, k) {
  if (k === 'src') return srcName(v); if (k === 'dev') return DEVN[v.dev] || 'Unknown'; if (k === 'country') return countryName(v.country); if (k === 'land') return PAGEN[v.land] || v.land || 'Unknown';
  if (k === 'med') return v.med || (v.src ? '(none)' : 'Direct'); if (k === 'camp') return v.camp || '(none)'; if (k === 'ref') return v.ref || '(none)'; return v[k] || 'Unknown';
}
var hasStep = function (v, s) { return (v.steps || []).indexOf(s) >= 0; };
var FUN = [['visit', 'Visited'], ['link', 'Got a download link'], ['game', 'Opened the game'], ['email', 'Gave their email'], ['shift', 'Played a shift'], ['back', 'Came back another day']];
function reached(v, k) {
  if (k === 'visit') return true; if (k === 'link') return hasStep(v, 'start') || hasStep(v, 'open') || hasStep(v, 'download'); if (k === 'game') return v.game_days > 0;
  if (k === 'email') return hasStep(v, 'email'); if (k === 'shift') return hasStep(v, 'shift'); if (k === 'back') return v.game_days >= 2; return false;
}
var TMET = [['visitors', 'Visitors'], ['views', 'Page views'], ['new', 'New visitors'], ['link', 'Got a link'], ['email', 'Gave email'], ['shift', 'First shift played']];
function stepDay(v, k) { var a = v.step_at || {}; if (k === 'link') { var ts = ['start', 'open', 'download'].map(function (s) { return a[s]; }).filter(Boolean).sort(); return ts[0] ? manilaDay(ts[0]) : null; } return a[k] ? manilaDay(a[k]) : null; }
function trIn(d, lo, hi) { return !!d && d >= lo && d <= hi; }
function seen(v, lo, hi) { return (v.days || []).some(function (d) { return trIn(d[0], lo, hi); }); }
function viewsOf(v, lo, hi) { return (v.days || []).reduce(function (a, d) { return a + (trIn(d[0], lo, hi) ? d[1] : 0); }, 0); }
function trCalc(vs, lo, hi) {
  var vis = vs.filter(function (v) { return seen(v, lo, hi); }), co = vs.filter(function (v) { return trIn(manilaDay(v.first_at), lo, hi); });
  var f = {}; FUN.forEach(function (s) { f[s[0]] = co.filter(function (v) { return reached(v, s[0]); }).length; });
  return { vis: vis, co: co, f: f, views: vs.reduce(function (a, v) { return a + viewsOf(v, lo, hi); }, 0) };
}
function trDelta(a, b) { return b ? Math.round((a - b) / b * 100) : null; }
function trKpi(label, n, sub, d) { return '<div class="card kpi"><div class="l">' + esc(label) + '</div><div class="n">' + num(n) + '</div><div class="s">' + esc(sub || '') + (d != null ? ' <span class="' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '+' : '') + d + '%</span>' : '') + '</div></div>'; }
function trSeries(vs, sp, metric) {
  var out = [], ix = {}, t0 = Date.parse(sp.lo + 'T04:00:00Z');
  for (var i = 0; i < sp.len; i++) { var k = dayKey(t0 + i * 864e5); ix[k] = out.length; out.push({ d: k, n: 0 }); }
  vs.forEach(function (v) {
    if (metric === 'visitors' || metric === 'views') (v.days || []).forEach(function (d) { if (ix[d[0]] != null) out[ix[d[0]]].n += metric === 'views' ? d[1] : 1; });
    else { var k = metric === 'new' ? manilaDay(v.first_at) : stepDay(v, metric); if (k && ix[k] != null) out[ix[k]].n++; }
  });
  return out;
}
function trFiltered(vs) { var ks = Object.keys(TS.f); return ks.length ? vs.filter(function (v) { return ks.every(function (k) { return tdim(v, k) === TS.f[k]; }); }) : vs; }
function trHead() {
  var nf = Object.keys(TS.f).length;
  return '<div class="btool trtool"><div class="bseg" id="tenv"><button data-e="beta"' + (TS.env === 'beta' ? ' class="on"' : '') + '>Beta</button><button data-e="dev"' + (TS.env === 'dev' ? ' class="on"' : '') + '>Dev</button></div>' +
    '<select class="in" id="trg" aria-label="Period"><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option><option value="custom">Pick dates</option></select>' +
    '<button class="btn" id="tfl">' + ic('filter', 16) + ' Filters' + (nf ? ' <span class="bn">' + nf + '</span>' : '') + '</button></div>' +
    (TS.range === 'custom' ? '<div class="btool trdates"><label class="lb" for="tfr">From</label><input class="in" type="date" id="tfr" value="' + esc(TS.from) + '"><label class="lb" for="tto">To</label><input class="in" type="date" id="tto" value="' + esc(TS.to) + '"></div>' : '') +
    (nf ? '<div class="bchips">' + Object.keys(TS.f).map(function (k) { var nm = (TDIMS.filter(function (d) { return d[0] === k; })[0] || [k, k])[1]; return '<button class="bchip on" data-tx="' + esc(k) + '">' + esc(nm) + ': ' + esc(TS.f[k]) + ic('x', 14) + '</button>'; }).join('') + '<button class="bchip" data-tx="*">Clear all</button></div>' : '');
}
function trafficTab() {
  var b = $('#bx');
  b.innerHTML = aSeg() + trHead() + '<div id="trx"><p class="note">Loading visits…</p></div>';
  bindASeg(b); trBindHead(b);
  trLoad().then(function (d) { trDraw(d); }).catch(function (e) { var x = $('#trx'); if (x) x.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}
function trBindHead(b) {
  $$('#tenv button', b).forEach(function (x) { x.onclick = function () { TS.env = x.dataset.e; tsave(); trafficTab(); }; });
  var rg = $('#trg'); rg.value = String(TS.range); rg.onchange = function (e) { TS.range = e.target.value === 'custom' ? 'custom' : +e.target.value; if (TS.range === 'custom' && !TS.from) { TS.from = dayKey(Date.now() - 13 * 864e5); TS.to = dayKey(Date.now()); } tsave(); trafficTab(); };
  if ($('#tfr')) { $('#tfr').onchange = function (e) { TS.from = e.target.value; tsave(); trafficTab(); }; $('#tto').onchange = function (e) { TS.to = e.target.value; tsave(); trafficTab(); }; }
  $$('[data-tx]', b).forEach(function (x) { x.onclick = function () { if (x.dataset.tx === '*') TS.f = {}; else delete TS.f[x.dataset.tx]; tsave(); trafficTab(); }; });
  $('#tfl').onclick = trFilterSheet;
}
function trFilterSheet() {
  var key = Object.keys(TR).filter(function (k) { return k.indexOf(TS.env + '|') === 0; }).sort().pop(), vs = key ? TR[key].d.visitors : [];
  var opts = function (k) { var m = {}; vs.forEach(function (v) { m[tdim(v, k)] = (m[tdim(v, k)] || 0) + 1; }); return Object.keys(m).sort(function (a, c) { return m[c] - m[a]; }).map(function (x) { return '<option value="' + esc(x) + '"' + (TS.f[k] === x ? ' selected' : '') + '>' + esc(x) + ' (' + m[x] + ')</option>'; }).join(''); };
  var d = layer('<div class="sheet-grip" aria-hidden="true"></div><div class="dh"><h2>Filter visits</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db bfil">' +
    TDIMS.map(function (t) { return '<label class="lb" for="tf_' + t[0] + '">' + esc(t[1]) + '</label><select class="in" id="tf_' + t[0] + '" data-k="' + t[0] + '"><option value="">Any</option>' + opts(t[0]) + '</select>'; }).join('') +
    '</div><div class="df"><button class="btn" id="tfc">Clear</button><button class="btn pri" id="tfo">Show</button></div>', 'drawer');
  $('#tfc', d).onclick = function () { TS.f = {}; tsave(); closeLayer(); trafficTab(); };
  $('#tfo', d).onclick = function () { TS.f = {}; $$('select[data-k]', d).forEach(function (s) { if (s.value) TS.f[s.dataset.k] = s.value; }); tsave(); closeLayer(); trafficTab(); };
}
function trDraw(d) {
  var x = $('#trx'); if (!x) return;
  var sp = trSpan(), all = d.visitors || [], vs = trFiltered(all), cur = trCalc(vs, sp.lo, sp.hi), prv = trCalc(vs, sp.plo, sp.phi), C = cur.co.length, fn = cur.f;
  var since = d.counting_since ? fmtD(d.counting_since) : null;
  if (!all.length) {
    x.innerHTML = '<div class="card"><h2>No visits counted yet' + (TS.env === 'beta' ? ' on Beta' : ' on Dev') + '</h2><p class="note">' + (TS.env === 'beta' ? 'The live download page, game and Apps hub start counting once tracking is turned on there.' : 'Open the Dev game to count a visit.') + ' Visits from browsers that ask sites not to track are never counted.</p></div>' + linkCard();
    bindLink(x); return;
  }
  var per = sp.len === 1 ? 'today' : 'in ' + sp.len + ' days', vsP = 'vs the ' + sp.len + ' days before';
  var s = trSeries(vs, sp, TS.metric), tot = s.reduce(function (a, q) { return a + q.n; }, 0), mx = Math.max.apply(null, s.map(function (q) { return q.n; }).concat([1]));
  // funnel
  var fun = FUN.map(function (st, i) { var n = fn[st[0]], prev = i ? fn[FUN[i - 1][0]] : n; return '<div class="r bbar1 trf"><div class="bbl"><span>' + esc(st[1]) + '</span><b>' + num(n) + ' <span class="note">' + pct(n, C) + '%</span></b></div><div class="meter"><i style="width:' + pct(n, C) + '%"></i></div>' + (i ? '<div class="note trstep">' + pct(n, prev) + '% of the step before</div>' : '') + '</div>'; }).join('');
  // sources, compared
  var sm = {}; cur.co.forEach(function (v) { var k = srcName(v), o = sm[k] = sm[k] || { n: 0, link: 0, shift: 0, back: 0, email: 0 }; o.n++; ['link', 'shift', 'back', 'email'].forEach(function (q) { if (reached(v, q)) o[q]++; }); });
  var sl = Object.keys(sm).map(function (k) { return { k: k, o: sm[k] }; }).sort(function (a, c) { return c.o.n - a.o.n; }).slice(0, 12);
  var srcT = sl.length ? '<div class="tblwrap"><table class="tbl trt"><thead><tr><th>Source</th><th>New</th><th>Got link</th><th>Played</th><th class="hide-m">Email</th><th>Came back</th></tr></thead><tbody>' +
    sl.map(function (r) { var o = r.o, c = function (q) { return '<td><b>' + pct(o[q], o.n) + '%</b><span class="note"> ' + o[q] + '</span></td>'; }; return '<tr data-src="' + esc(r.k) + '"><td>' + esc(r.k) + '</td><td>' + num(o.n) + '</td>' + c('link') + c('shift') + '<td class="hide-m"><b>' + pct(o.email, o.n) + '%</b><span class="note"> ' + o.email + '</span></td>' + c('back') + '</tr>'; }).join('') + '</tbody></table></div>' : '<p class="note">No new visitors in this period.</p>';
  // break down
  var dm = {}; cur.co.forEach(function (v) { var k = tdim(v, TS.dim), o = dm[k] = dm[k] || { n: 0, shift: 0 }; o.n++; if (reached(v, 'shift')) o.shift++; });
  var dl = Object.keys(dm).map(function (k) { return { k: k, n: dm[k].n, p: pct(dm[k].shift, dm[k].n) }; }).sort(function (a, c) { return c.n - a.n; }).slice(0, 12), dmx = Math.max.apply(null, dl.map(function (q) { return q.n; }).concat([1]));
  var dHTML = dl.length ? '<div class="rows">' + dl.map(function (q, i) { return '<div class="r bbar1 click" data-di="' + i + '"><div class="bbl"><span>' + esc(q.k) + '</span><b>' + num(q.n) + ' <span class="note">' + q.p + '% played</span></b></div><div class="meter"><i style="width:' + Math.round(q.n / dmx * 100) + '%"></i></div></div>'; }).join('') + '</div><p class="note" style="margin-top:8px">Tap a bar to filter by it.</p>' : '<p class="note">Nothing yet.</p>';
  // pages
  var pg = {}; vs.forEach(function (v) { (v.days || []).forEach(function (q) { if (!trIn(q[0], sp.lo, sp.hi)) return; Object.keys(q[2] || {}).forEach(function (p) { var o = pg[p] = pg[p] || { u: {}, n: 0 }; o.u[v.vid] = 1; }); }); });
  var pv = {}; vs.forEach(function (v) { var pp = v.pages || {}; Object.keys(pp).forEach(function (p) { pv[p] = (pv[p] || 0) + pp[p]; }); });
  var dlN = cur.co.filter(function (v) { return hasStep(v, 'download'); }).length;
  x.innerHTML = '<div class="kpis bk6">' + trKpi('Visitors', cur.vis.length, per, trDelta(cur.vis.length, prv.vis.length)) + trKpi('New visitors', C, per, trDelta(C, prv.co.length)) + trKpi('Page views', cur.views, per, trDelta(cur.views, prv.views)) +
    trKpi('Got a download link', fn.link, pct(fn.link, C) + '% of new', trDelta(fn.link, prv.f.link)) + trKpi('Played a shift', fn.shift, pct(fn.shift, C) + '% of new', trDelta(fn.shift, prv.f.shift)) + trKpi('Came back', fn.back, pct(fn.back, C) + '% of new', trDelta(fn.back, prv.f.back)) + '</div>' +
    '<div class="dash2"><div class="card"><div class="bch2"><h2>Trend</h2><select class="in" id="tmt">' + TMET.map(function (m) { return '<option value="' + m[0] + '"' + (TS.metric === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div>' +
    '<div class="btot"><b>' + num(tot) + '</b><span class="note">' + (TS.metric === 'visitors' ? 'visitor-days ' : '') + per + '</span></div>' +
    '<div class="chart bchart">' + s.map(function (q) { return '<div class="b" style="height:' + Math.max(q.n ? 4 : 1, Math.round(q.n / mx * 100)) + '%" title="' + esc(fmtD(q.d + 'T04:00:00Z')) + ': ' + q.n + '"></div>'; }).join('') + '</div><div class="axis"><span>' + esc(fmtD(s[0].d + 'T04:00:00Z')) + '</span><span>Busiest day: ' + num(tot ? mx : 0) + '</span><span>' + esc(sp.hi === dayKey(Date.now()) ? 'Today' : fmtD(sp.hi + 'T04:00:00Z')) + '</span></div></div>' +
    '<div class="card"><h2>Conversion</h2><p class="note" style="margin:-8px 0 8px">Of ' + num(C) + ' people who first visited ' + per + ', how far they got so far</p><div class="rows">' + fun + '</div>' + (dlN ? '<p class="note" style="margin-top:8px">' + num(dlN) + ' also saved the launcher to their phone.</p>' : '') + '</div></div>' +
    '<div class="card" style="margin-bottom:12px"><h2>Sources compared</h2><p class="note" style="margin:-8px 0 8px">New visitors ' + per + ' by where they first came from. Tap a row to see only that source.</p>' + srcT + '</div>' +
    '<div class="dash2"><div class="card"><div class="bch2"><h2>New visitors by</h2><select class="in" id="tdm">' + TDIMS.map(function (m) { return '<option value="' + m[0] + '"' + (TS.dim === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div>' + dHTML + '</div>' +
    '<div class="card"><h2>Pages</h2><div class="rows">' + ['get', 'game', 'hub'].map(function (p) { return fact(PAGEN[p], '<b>' + num(pv[p] || 0) + '</b> views · ' + num(pg[p] ? Object.keys(pg[p].u).length : 0) + ' visitors'); }).join('') + '</div>' +
    '<p class="note" style="margin-top:8px">' + (since ? 'Counting since ' + esc(since) + '. ' : '') + 'Anonymous: a random id per browser, no IP or email. Browsers that ask not to be tracked are skipped.</p></div></div>' + linkCard();
  $('#tmt').onchange = function (e) { TS.metric = e.target.value; tsave(); trDraw(d); };
  $('#tdm').onchange = function (e) { TS.dim = e.target.value; tsave(); trDraw(d); };
  $$('tr[data-src]', x).forEach(function (r) { r.onclick = function () { TS.f.src = r.dataset.src; tsave(); trafficTab(); }; });
  $$('[data-di]', x).forEach(function (r) { r.onclick = function () { TS.f[TS.dim] = dl[+r.dataset.di].k; tsave(); trafficTab(); }; });
  bindLink(x);
}
/* a link with utm tags, so a post's visitors show up under its source */
var LBASE = [['get', 'Download page', GAME + 'get/'], ['game', 'Game', GAME], ['hub', 'Apps hub', 'https://apps.dijaedadula.com/']];
var LSRC = [['linkedin', 'LinkedIn', 'social'], ['facebook', 'Facebook', 'social'], ['threads', 'Threads', 'social'], ['instagram', 'Instagram', 'social'], ['x', 'X', 'social'], ['youtube', 'YouTube', 'video'], ['email', 'Email', 'email'], ['newsletter', 'Newsletter', 'email'], ['messenger', 'Messenger', 'chat'], ['whatsapp', 'WhatsApp', 'chat']];
function linkCard() {
  return '<div class="card trlink"><h2>Make a tracked link</h2><p class="note" style="margin:-8px 0 10px">Use it in a post or email so its visitors show up under that source here.</p><div class="grid2">' +
    '<div><label class="lb" for="tlb">Page</label><select class="in" id="tlb">' + LBASE.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></div>' +
    '<div><label class="lb" for="tls">Where you post it</label><select class="in" id="tls">' + LSRC.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></div>' +
    '<div><label class="lb" for="tlc">Name for this post (optional)</label><input class="in" id="tlc" placeholder="for example launch-post"></div></div>' +
    '<div class="trout"><code id="tlo"></code><button class="btn sm" id="tlk">Copy</button></div></div>';
}
function bindLink(x) {
  var mk = function () {
    var b = LBASE.filter(function (o) { return o[0] === $('#tlb').value; })[0], s = LSRC.filter(function (o) { return o[0] === $('#tls').value; })[0], c = $('#tlc').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    var u = b[2] + '?utm_source=' + s[0] + '&utm_medium=' + s[2] + (c ? '&utm_campaign=' + c : ''); $('#tlo').textContent = u; return u;
  };
  if (!$('#tlb', x)) return;
  ['tlb', 'tls'].forEach(function (id) { $('#' + id).onchange = mk; }); $('#tlc').oninput = mk; mk();
  $('#tlk').onclick = function () { var u = mk(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast('Link copied'); }).catch(function () { toast('Press and hold the link to copy'); }); };
}
/* Analytics has two views: players (leads) and traffic */
function aSeg() { return '<div class="bseg aseg" id="aseg"><button data-a="players"' + (S.atab !== 'traffic' ? ' class="on"' : '') + '>Players</button><button data-a="traffic"' + (S.atab === 'traffic' ? ' class="on"' : '') + '>Traffic and conversion</button></div>'; }
function bindASeg(b) { $$('#aseg button', b).forEach(function (x) { x.onclick = function () { S.atab = x.dataset.a; save(); location.hash = '#/barista/stats' + (S.atab === 'traffic' ? '/traffic' : ''); }; }); }

/* ---------- setup: live switch, test target, steps, sends, email service ---------- */
function setupTab() {
  var b = $('#bx'), t = D.test || {}, m = D.mail || {};
  b.innerHTML = '<div class="card blivec' + (D.live ? ' on' : '') + '"><div class="bch2"><h2>' + ic('bolt', 16) + ' Live sending is ' + (D.live ? 'on' : 'off') + '</h2><button class="btn ' + (D.live ? '' : 'pri') + '" id="blv">' + (D.live ? 'Turn off' : 'Turn on') + '</button></div>' +
    '<p class="note">' + (D.live ? 'Batch sends and board steps reach real players: email, in-app, push and unlocks.' : 'While off, batch sends and board steps only hold and log what they would send. Field, batch, tag and step changes still work. Test sends to you still go out.') + '</p></div>' +
    '<div class="card"><h2>Send tests to</h2><div class="grid2"><div><label class="lb" for="tem">Your email</label><input class="in" id="tem" type="email" value="' + esc(t.email || '') + '"></div><div><label class="lb" for="tpd">Your game devices (player ids, comma separated)</label><input class="in" id="tpd" value="' + esc((t.pids || []).join(', ')) + '"></div></div><p class="note" style="margin:6px 0">Send test to me uses these: email to the address, in-app and push to these devices.</p><button class="btn" id="tsv">Save</button></div>' +
    '<div class="card"><div class="bch2"><h2>Board steps and their actions</h2><button class="btn sm" id="bstg">Edit steps</button></div><div class="rows">' + D.stages.map(function (s) { return '<div class="r"><span><span class="bsw" style="background:' + esc(s.color) + '"></span><b>' + esc(s.name) + '</b></span><span class="note">' + esc(actSummary(s.action)) + (s.action && s.action.type !== 'none' ? (s.action.ask === false ? ' · runs right away' : ' · asks first') : '') + '</span></div>'; }).join('') + '</div></div>' +
    '<div class="card"><h2>Email service</h2><div class="rows">' + fact('Service', esc(m.provider ? m.provider[0].toUpperCase() + m.provider.slice(1) : 'Not connected')) + fact('Sends from', esc(m.from || '')) + fact('Today', num(m.sent_today) + ' of ' + num(m.daily) + ' sent · ' + num(m.left) + ' left') + '</div></div>' +
    '<div class="card"><h2>Early access features</h2><div class="rows">' + (D.features || []).map(function (f) { var n = D.leads.filter(function (l) { return l.feats.indexOf(f.id) >= 0; }).length, w = D.leads.filter(function (l) { return l.invites.some(function (i) { return i.feature === f.id; }) && l.feats.indexOf(f.id) < 0; }).length; return fact(f.name, '<b>' + n + '</b> unlocked · ' + w + ' invited' + (f.released_to_all ? ' · <span class="pill st-subscribed">for everyone</span>' : '')); }).join('') + '</div><p class="note" style="margin-top:8px">To give a feature to people, pick them on Leads and choose More, Unlock a feature. Or set a board step to unlock it.</p></div>' +
    '<div class="card"><h2>Everything sent</h2>' + ((D.sends || []).length ? '<div class="rows">' + D.sends.map(function (s) { return '<div class="r"><span><span class="pill">' + esc(ACT[s.channel] || s.channel) + '</span>' + (s.test ? '<span class="pill">test</span>' : '') + (s.held ? '<span class="pill st-lead">held</span>' : '') + ' <b>' + esc(s.title || '') + '</b><br><span class="note">' + esc(s.source === 'batch' ? 'Batch' : String(s.source || '').indexOf('stage:') === 0 ? 'Board step ' + stageName(s.source.slice(6)) : s.source || '') + '</span></span><span class="note" style="text-align:right">' + (s.held ? num(s.held) + ' held' : num(s.sent) + ' done' + (s.failed ? ', ' + s.failed + ' failed' : '')) + ' of ' + num(s.total) + '<br>' + esc(fmtDT(s.at)) + '</span></div>'; }).join('') + '</div>' : '<p class="note">Nothing sent yet.</p>') + '</div>';
  $('#bstg').onclick = stepsManager;
  $('#tsv').onclick = function () { var v = { email: $('#tem').value.trim(), pids: $('#tpd').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) }; api('bc.cfg', { k: 'crm_test', v: v }).then(function () { D.test = v; toast('Saved'); }).catch(function (e) { toast(e.message); }); };
  $('#blv').onclick = function () {
    if (D.live) { api('bc.live', { on: false }).then(function () { D.live = false; toast('Live sending is off'); setupTab(); }); return; }
    var d = layer('<div class="dh"><h2>Turn on live sending?</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"><p>From now on, batch sends and board steps reach real players: emails go out, pop-ups and messages show in their game, pushes reach their phones, and unlocks turn features on.</p><p class="note">Remember your rule: new features on Beta stay behind an email invite. You can turn this off again any time.</p></div><div class="df"><button class="btn" data-close>Keep it off</button><button class="btn pri" id="lvok">Turn on</button></div>', 'modal');
    $('#lvok', d).onclick = function () { api('bc.live', { on: true }).then(function () { D.live = true; closeLayer(); toast('Live sending is on'); setupTab(); }).catch(function (e) { toast(e.message); }); };
  };
}

/* ---------- updates tab: update notes (new / better / fixed) with Show me tours, read by the game from bc-inbox ---------- */
var DEV_GAME = 'https://metalearnhub.github.io/barista-city-dev/';
var U = { list: null, tours: null, dev: null };
var TOURS0 = [['updates', 'Update notes'], ['messages', 'Messages'], ['tabs', 'Main menu tabs'], ['pills', 'Coins, rating and fame'], ['journey', 'The Barista Journey'], ['farms', 'Farm partners', 'farms'], ['camps', 'Barista camps', 'camps'], ['cup', 'Golden Pitcher Cup', 'camps'], ['stars', 'Star guests', 'camps']];
var UTYPE = { new: 'New', updated: 'Better', fixed: 'Fixed' };
var USTAT = { draft: ['Draft', '', 'Only here in the CRM.'], test: ['Test', 'st-lead', 'Only your test devices see it.'], live: ['Live', 'st-subscribed', 'Every player on this build or newer sees it.'] };
function devInfo() {
  if (U.dev) return Promise.resolve(U.dev);
  return fetch(DEV_GAME + 'version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { U.dev = j || {}; if (Array.isArray(j.tours)) U.tours = j.tours.map(function (t) { return [t.id, t.name, t.feat]; }); return U.dev; }).catch(function () { U.dev = {}; return U.dev; });
}
function tours() { return U.tours || TOURS0; }
function tourName(id) { var t = tours().filter(function (x) { return x[0] === id; })[0]; return t ? t[1] : id; }
function featName(id) { var f = (D.features || []).filter(function (x) { return x.id === id; })[0]; return f ? f.name : id; }
function updatesTab() {
  var b = $('#bx');
  if (!U.list) { b.innerHTML = '<p class="note">Loading…</p>'; Promise.all([api('bc.updates'), devInfo()]).then(function (r) { U.list = r[0].updates || []; updatesTab(); }).catch(fail); return; }
  var dv = U.dev && U.dev.v;
  b.innerHTML = '<div class="card"><div class="bch2"><h2>' + ic('chat', 16) + ' Update notes</h2><button class="btn pri" id="unew">' + ic('plus', 15) + ' New note</button></div>' +
    '<p class="note">Players read these in the game under Me, Messages, and a new note pops up once between shifts. Lines marked New can carry a Show me tour that walks them to the feature. Lines tied to an invite only show to players who have it.</p>' +
    (U.dev && U.dev.notes ? '<button class="btn" id="ufromdev" style="margin-top:10px">' + ic('dl', 15) + ' Start from Dev build ' + esc(dv) + ' notes</button>' : '') + '</div>' +
    (U.list.length ? U.list.map(noteCard).join('') : '<div class="card"><p class="note">No notes yet.</p></div>');
  $('#unew').onclick = function () { noteEditor(null); };
  if ($('#ufromdev')) $('#ufromdev').onclick = function () { var n = U.dev.notes; noteEditor({ title: n.title, ver: n.ver, intro: n.intro, items: n.items, min_build: dv }); };
  $$('[data-uact]', b).forEach(function (x) { x.onclick = function () { noteAct(+x.dataset.uid, x.dataset.uact); }; });
}
function noteLines(u) {
  return ['new', 'updated', 'fixed'].map(function (k) { var ys = (u.items || []).filter(function (x) { return (x.type || 'new') === k; }); if (!ys.length) return '';
    return '<div class="unSec"><span class="unTag ' + k + '">' + UTYPE[k] + '</span><ul>' + ys.map(function (x) { return '<li>' + esc(x.text) + (x.tour ? ' <span class="pill">Tour: ' + esc(tourName(x.tour)) + '</span>' : '') + (x.feat ? ' <span class="pill st-lead">Invite: ' + esc(featName(x.feat)) + '</span>' : '') + '</li>'; }).join('') + '</ul></div>'; }).join('');
}
function noteCard(u) {
  var st = USTAT[u.status] || [u.status, '', ''];
  var btn = function (a, t, cls) { return '<button class="btn sm' + (cls ? ' ' + cls : '') + '" data-uact="' + a + '" data-uid="' + u.id + '">' + t + '</button>'; };
  var acts = u.status === 'live' ? btn('edit', 'Edit') + btn('draft', 'Take off the game', 'danger')
    : btn('edit', 'Edit') + (u.status === 'test' ? btn('draft', 'Back to draft') : btn('test', 'Show on my test devices')) + btn('live', 'Publish to players', 'pri') + btn('del', 'Delete', 'danger');
  return '<div class="card unCard"><div class="bch2"><div><span class="pill ' + st[1] + '">' + st[0] + '</span>' + (u.kind === 'gameplay' ? '<span class="pill unGp">Gameplay update</span>' : '') + (u.ver ? '<span class="pill">' + esc(u.ver) + '</span>' : '') + '<span class="pill">Build ' + (u.min_build || 0) + '+</span><h3 style="margin:6px 0 0">' + esc(u.title) + '</h3></div></div>' +
    '<p class="note" style="margin:4px 0">' + esc(st[2]) + (u.published_at ? ' Published ' + esc(fmtDT(u.published_at)) + '.' : '') + '</p>' + (u.intro ? '<p style="margin:6px 0">' + esc(u.intro) + '</p>' : '') + noteLines(u) +
    '<div class="unActs">' + acts + '</div></div>';
}
function noteAct(id, a) {
  var u = U.list.filter(function (x) { return x.id === id; })[0]; if (!u) return;
  var done = function (msg) { return function (r) { if (r && r.update) U.list = U.list.map(function (x) { return x.id === id ? r.update : x; }); toast(msg); updatesTab(); }; };
  if (a === 'edit') return noteEditor(u);
  if (a === 'test') return api('bc.update_status', { id: id, status: 'test' }).then(done('Showing on your test devices. Open the Dev game to see it.')).catch(function (e) { toast(e.message); });
  if (a === 'draft') return api('bc.update_status', { id: id, status: 'draft' }).then(done(u.status === 'live' ? 'Taken off the game' : 'Back to draft')).catch(function (e) { toast(e.message); });
  if (a === 'del') { if (!confirm('Delete this note?')) return; return api('bc.update_del', { id: id }).then(function () { U.list = U.list.filter(function (x) { return x.id !== id; }); toast('Deleted'); updatesTab(); }).catch(function (e) { toast(e.message); }); }
  if (a === 'live') {
    var d = layer('<div class="dh"><h2>Publish this note to players?</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db"><p><b>' + esc(u.title) + '</b> will show to every player on game build ' + (u.min_build || 0) + ' or newer, as a pop-up once and in Messages.</p>' +
      '<p class="note">Lines tied to an invite still only show to players with that invite. Beta players only see notes once their game has this feature (it is in Dev now).</p></div><div class="df"><button class="btn" data-close>Not yet</button><button class="btn pri" id="ulvok">Publish</button></div>', 'modal');
    $('#ulvok', d).onclick = function () { api('bc.update_status', { id: id, status: 'live', confirm: true }).then(function (r) { closeLayer(); done('Published')(r); }).catch(function (e) { toast(e.message); }); };
  }
}
function itemRow(x, i) {
  x = x || { type: 'new', text: '' };
  var tsel = '<select class="in" data-k="tour"><option value="">No tour</option>' + tours().map(function (t) { return '<option value="' + esc(t[0]) + '"' + (x.tour === t[0] ? ' selected' : '') + '>' + esc(t[1]) + (t[2] ? ' (invite: ' + esc(featName(t[2])) + ')' : '') + '</option>'; }).join('') + '</select>';
  var fsel = '<select class="in" data-k="feat"><option value="">Everyone</option>' + (D.features || []).map(function (f) { return '<option value="' + esc(f.id) + '"' + (x.feat === f.id ? ' selected' : '') + '>Only with invite: ' + esc(f.name) + '</option>'; }).join('') + '</select>';
  return '<div class="unItem" data-i="' + i + '"><div class="bseg" data-k="type">' + Object.keys(UTYPE).map(function (k) { return '<button type="button" data-v="' + k + '"' + ((x.type || 'new') === k ? ' class="on"' : '') + '>' + UTYPE[k] + '</button>'; }).join('') + '<button type="button" class="unRm" aria-label="Remove this line">' + ic('x', 16) + '</button></div>' +
    '<textarea class="in" data-k="text" rows="2" maxlength="400" placeholder="What changed, in plain words">' + esc(x.text || '') + '</textarea><div class="grid2">' + tsel + fsel + '</div></div>';
}
function parseLines(t) {
  return String(t || '').split(/\n+/).map(function (l) { l = l.trim().replace(/^[-•*]\s*/, ''); if (!l) return null; var m = l.match(/^(new|added|updated|better|improved|changed|fixed|fix)\s*[:\-]\s*(.+)$/i);
    var ty = !m ? 'new' : /^fix/i.test(m[1]) ? 'fixed' : /^(updated|better|improved|changed)$/i.test(m[1]) ? 'updated' : 'new'; return { type: ty, text: m ? m[2] : l }; }).filter(Boolean);
}
function noteEditor(u) {
  var isNew = !u || !u.id; u = u || {};
  var items = (u.items && u.items.length ? u.items : [{ type: 'new', text: '' }]).map(function (x) { return Object.assign({}, x); });
  var d = layer('<div class="dh"><h2>' + (isNew ? 'New update note' : 'Edit update note') + '</h2><button class="x" data-close aria-label="Close">×</button></div><div class="db">' +
    '<label class="lb">Kind</label><div class="bseg" id="ukind"><button type="button" data-v="update"' + (u.kind !== 'gameplay' ? ' class="on"' : '') + '>Update notes</button><button type="button" data-v="gameplay"' + (u.kind === 'gameplay' ? ' class="on"' : '') + '>Gameplay update</button></div><p class="note" style="margin:4px 0 10px">Gameplay update is for big updates and changes to how the game plays. Small fixes and updates stay as update notes.</p>' +
    '<label class="lb" for="ut">Title</label><input class="in" id="ut" maxlength="120" value="' + esc(u.title || '') + '" placeholder="Update notes and tours">' +
    '<div class="grid2"><div><label class="lb" for="uv">Version label</label><input class="in" id="uv" maxlength="40" value="' + esc(u.ver || '') + '" placeholder="Beta 1.8"></div><div><label class="lb" for="ub">Game build (and newer)</label><input class="in" id="ub" type="number" min="0" value="' + (u.min_build != null ? u.min_build : (U.dev && U.dev.v) || 0) + '"></div></div>' +
    '<label class="lb" for="ui">Short intro (optional)</label><textarea class="in" id="ui" rows="2" maxlength="600">' + esc(u.intro || '') + '</textarea>' +
    '<label class="lb">Lines</label><div id="uitems"></div><button class="btn sm" id="uadd" type="button">' + ic('plus', 14) + ' Add a line</button>' +
    '<details style="margin-top:12px"><summary class="note">Paste lines instead</summary><textarea class="in" id="upaste" rows="4" placeholder="New: Star guests visit your café&#10;Better: Steadier foam&#10;Fixed: A crash on start"></textarea><button class="btn sm" id="upgo" type="button" style="margin-top:6px">Add these lines</button></details>' +
    '</div><div class="df"><button class="btn" data-close>Cancel</button><button class="btn pri" id="usv">Save</button></div>', 'drawer');
  var paint = function () { $('#uitems', d).innerHTML = items.map(itemRow).join(''); bindItems(); };
  var read = function () { $$('.unItem', d).forEach(function (r) { var i = +r.dataset.i, x = items[i]; x.text = $('[data-k="text"]', r).value; x.tour = $('[data-k="tour"]', r).value || null; x.feat = $('[data-k="feat"]', r).value || null; }); };
  var bindItems = function () {
    $$('.unItem', d).forEach(function (r) { var i = +r.dataset.i;
      $$('[data-k="type"] [data-v]', r).forEach(function (bt) { bt.onclick = function () { read(); items[i].type = bt.dataset.v; paint(); }; });
      $('.unRm', r).onclick = function () { read(); items.splice(i, 1); if (!items.length) items.push({ type: 'new', text: '' }); paint(); };
      $('[data-k="tour"]', r).onchange = function () { read(); var t = tours().filter(function (x) { return x[0] === items[i].tour; })[0]; if (t && t[2] && !items[i].feat) { items[i].feat = t[2]; paint(); } };
    });
  };
  paint();
  var kind = u.kind === 'gameplay' ? 'gameplay' : 'update';
  $$('#ukind [data-v]', d).forEach(function (bt) { bt.onclick = function () { kind = bt.dataset.v; $$('#ukind [data-v]', d).forEach(function (x) { x.classList.toggle('on', x === bt); }); }; });
  $('#uadd', d).onclick = function () { read(); items.push({ type: 'new', text: '' }); paint(); };
  $('#upgo', d).onclick = function () { read(); var ys = parseLines($('#upaste', d).value); if (!ys.length) return; items = items.filter(function (x) { return String(x.text || '').trim(); }).concat(ys); $('#upaste', d).value = ''; paint(); };
  $('#usv', d).onclick = function () {
    read();
    var body = { kind: kind, title: $('#ut', d).value.trim(), ver: $('#uv', d).value.trim(), intro: $('#ui', d).value.trim(), min_build: +$('#ub', d).value || 0, items: items.filter(function (x) { return String(x.text || '').trim(); }) };
    var save = function (confirmLive) { return api('bc.update_save', { id: isNew ? 0 : u.id, update: body, confirm: !!confirmLive }); };
    var ok = function (r) { closeLayer(); var nu = r.update; U.list = isNew ? [nu].concat(U.list) : U.list.map(function (x) { return x.id === nu.id ? nu : x; }); toast(isNew ? 'Saved as a draft' : 'Saved'); updatesTab(); };
    if (!isNew && u.status === 'live') { if (!confirm('This note is live. Players will see your changes. Save?')) return; save(true).then(ok).catch(function (e) { toast(e.message); }); return; }
    save(false).then(ok).catch(function (e) { toast(e.message); });
  };
}

window.BCRM = { view: view };
if (/^#\/barista/.test(location.hash) && $('#main')) view();
})();
