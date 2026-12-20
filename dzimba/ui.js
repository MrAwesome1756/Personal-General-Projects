/* Dzimba: Houses of Stone — client, networking and screens. */
(function () {
'use strict';
const E = window.Dzimba;
const PREFIX = 'dzimba-v1-';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('dz.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dz.' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('dz.' + k); } catch (e) {} }
};
const pid = store.get('pid') || (() => { const p = Math.random().toString(36).slice(2, 10); store.set('pid', p); return p; })();
const RES = E.RES, RI = E.RES_INFO;
const colorHex = id => (E.COLORS.find(c => c.id === id) || E.COLORS[0]).hex;

let toastT;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }
function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }

/* ---------- logo: a soapstone bird on its pillar ---------- */
$('logo').innerHTML = '<svg width="86" height="96" viewBox="0 0 86 96"><defs><linearGradient id="lgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d99a00"/></linearGradient></defs>' +
  '<path d="M28 18c4-9 14-12 20-7l9 1-7 5c3 6 2 14-3 20l12 8c4 3 3 8-2 8H34l-4 10h-6l3-12c-6-6-8-20 1-33z" fill="url(#lgb)"/>' +
  '<circle cx="42" cy="17" r="2.2" fill="#2a1a00"/><path d="M24 70h40l-3 6H27z" fill="url(#lgb)"/><rect x="31" y="76" width="26" height="16" rx="2" fill="url(#lgb)"/>' +
  '<path d="M31 80h26M31 85h26" stroke="#2a1a00" stroke-opacity=".35" stroke-width="2"/></svg>';

const RULES = '<h2>How to play Dzimba</h2>' +
  '<p>Build homesteads across the land, link them with footpaths, raise Great Enclosures, and be the first to reach the target score (10 by default).</p>' +
  '<h3>The land</h3><ul>' +
  '<li>🪵 <b>Mopane woodland</b> gives timber, 🧱 <b>red clay pits</b> give clay (for bricks), 🐄 <b>highveld pasture</b> gives cattle, 🌽 <b>maize fields</b> give maize, 🪨 <b>granite kopjes</b> give granite (to raise Great Enclosures). The 🏜️ <b>Kalahari sands</b> give nothing.</li>' +
  '<li>Every tile has a number. When the dice show that number, every homestead touching the tile collects 1 card, and every Great Enclosure collects 2.</li></ul>' +
  '<h3>Starting out</h3><p>Everyone places a homestead plus a footpath, then everyone places a second pair in reverse order. Your second homestead collects one card from each tile it touches. Homesteads can never sit right next to another building.</p>' +
  '<h3>Your turn</h3><ol><li>Roll the dice. Everyone collects.</li><li>Trade with the bank (4 for 1, or better at a trading post on the shore), or offer a trade to the other players.</li><li>Build, buy Indaba cards, and play one Indaba card.</li><li>End your turn.</li></ol>' +
  '<h3>What things cost</h3><ul><li><b>Footpath</b> (0 points): 🪵 🧱</li><li><b>Homestead</b> (1 point): 🪵 🧱 🐄 🌽. It must sit on one of your footpaths.</li><li><b>Great Enclosure</b> (2 points, replaces a homestead): 🌽🌽 🪨🪨🪨</li><li><b>Indaba card</b>: 🐄 🌽 🪨</li></ul>' +
  '<h3>Rolling a 7: the baboons</h3><p>Anyone holding more than 7 cards (you can change this limit) gives half to the baboons (rounded down). Then the roller moves the 🐒 troop to a new tile. That tile stops producing, and the roller takes one random card from a player with a building on it.</p>' +
  '<h3>Indaba cards</h3><ul><li><b>Ranger</b>: move the baboons and steal, like a 7. You can play it before you roll.</li><li><b>Nhimbe work party</b>: 2 free footpaths.</li><li><b>Good harvest</b>: take any 2 cards from the bank.</li><li><b>Market day</b>: name a resource, and everyone gives you all of theirs.</li><li><b>Landmark</b>: a secret 1 point.</li></ul>' +
  '<p>You can play one card per turn, but not the turn you buy it.</p>' +
  '<h3>Bonus points</h3><ul><li><b>Longest Trade Route</b> (2 points): the first player with an unbroken run of 5 footpaths. Someone has to beat the run to take it.</li><li><b>Strongest Rangers</b> (2 points): the first player to play 3 Rangers. Someone has to play more to take it.</li></ul>' +
  '<h3>Add-ons</h3><ul>' + E.MODULES.map(m => '<li><b>' + m.name + '</b>: ' + m.text + '</li>').join('') + '</ul>' +
  '<p class="mut">You win the moment you reach the target on your own turn. Landmarks stay hidden from other players until then.</p>';
setTimeout(() => { $('rulesHome').innerHTML = iconize(RULES, 18); });

/* ---------- network (host holds the game; everyone else links to the host) ---------- */
let role = null, peer = null, conn = null, hostState = null, conns = new Map(), view = null, lastMsg = 0, code = null;
function send(a) {
  if (a && a.t !== 'roll') handHold = null; // your own action always shows true counts
  a.pid = pid;
  if (role === 'host') hostAct(a);
  else if (conn && conn.open) conn.send(a);
  else toast('Not connected yet. One moment…');
}
function newCode() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(''); }
function netBanner(on, t) { $('net').textContent = t || 'Reconnecting…'; $('net').classList.toggle('on', on); }

function startHost(resume) {
  role = 'host';
  if (resume) { hostState = resume; code = resume.code; }
  else { code = newCode(); hostState = E.newState(code); hostState.hostPid = pid; E.apply(hostState, { t: 'join', pid, name: myName() }); }
  store.set('room', { code, host: true });
  location.hash = code;
  saveHost(); openHostPeer(0); broadcast();
}
function openHostPeer(tries) {
  if (peer) try { peer.destroy(); } catch (e) {}
  netBanner(true, 'Opening room…');
  peer = new Peer(PREFIX + code, { debug: 0 });
  peer.on('open', () => netBanner(false));
  peer.on('connection', c => {
    c.on('data', d => {
      if (!d || typeof d !== 'object') return;
      if (d.t === 'hello') {
        c.pidKey = String(d.pid); conns.set(c.pidKey, c);
        const err = E.apply(hostState, { t: 'join', pid: c.pidKey, name: d.name });
        if (err) { c.send({ t: 'err', text: err, fatal: true }); return; }
        saveHost(); broadcast(); return;
      }
      if (!c.pidKey) return;
      if (d.t === 'settings' || d.t === 'start' || d.t === 'kick' || d.t === 'addBot' || d.t === 'newGame') return; // host-only
      hostAct(Object.assign({}, d, { pid: c.pidKey }), c);
    });
    c.on('close', () => { if (c.pidKey && conns.get(c.pidKey) === c) { conns.delete(c.pidKey); E.apply(hostState, { t: 'online', pid: c.pidKey, v: false }); broadcast(); } });
  });
  peer.on('disconnected', () => { setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') {
      if (hostState.phase === 'lobby' && hostState.players.length <= 1 && tries === 0) { code = newCode(); hostState.code = code; location.hash = code; store.set('room', { code, host: true }); saveHost(); broadcast(); return openHostPeer(0); }
      if (tries < 8) return setTimeout(() => openHostPeer(tries + 1), 2500);
      netBanner(true, 'Room code busy. Start a new room.');
    } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
      netBanner(true, 'Connection lost. Retrying…'); setTimeout(() => openHostPeer(tries + 1), 3000);
    }
  });
}
function hostAct(a, c) {
  if (a.t === 'leave' && a.pid === pid) return;
  const err = E.apply(hostState, a);
  if (err) { if (c) c.send({ t: 'err', text: err }); else toast(err); }
  saveHost(); broadcast();
}
if (/debug/.test(location.search)) window.__dz = { get hs() { return hostState; }, broadcast: () => broadcast() };
function saveHost() { store.set('hostState', hostState); }
function broadcast() {
  conns.forEach((c, k) => { if (c.open) c.send({ t: 'state', s: E.viewFor(hostState, k) }); });
  render(E.viewFor(hostState, pid));
}
setInterval(() => { if (role === 'host') conns.forEach(c => c.open && c.send({ t: 'ping' })); }, 3000);

/* host: computer players and the turn timer */
let botWaitUntil = 0;
setInterval(() => {
  if (role !== 'host' || !hostState || (hostState.phase !== 'setup' && hostState.phase !== 'play')) return;
  const s = hostState;
  if (s.turn && s.turn.deadline && Date.now() > s.turn.deadline) {
    const before = s.seq; E.timeout(s);
    if (s.turn && s.turn.deadline && Date.now() > s.turn.deadline) s.turn.deadline = Date.now() + 15000;
    if (s.seq !== before || true) { saveHost(); broadcast(); }
    return;
  }
  if (Date.now() < botWaitUntil) return;
  const w = E.waitingOn(s);
  for (let i = 0; i < s.players.length; i++) {
    const pl = s.players[i];
    if (!pl.bot) continue;
    const responding = s.phase === 'play' && s.turn.offer && s.turn.offer.resp[i] == null && i !== s.turn.p && Date.now() - (s.turn.offer.at || 0) > 800 + ((i - s.turn.p + s.players.length) % s.players.length) * 450;
    if (!w.includes(i) && !responding) continue;
    const m = E.botMove(s, i);
    if (!m) continue;
    const err = E.apply(s, Object.assign({ pid: pl.pid }, m));
    if (err) { if (s.phase === 'play' && s.turn.p === i && !s.turn.sub && s.turn.rolled) E.apply(s, { t: 'end', pid: pl.pid }); else E.timeout(s); }
    saveHost(); broadcast();
    // give people time to watch what the computer player just did
    botWaitUntil = Date.now() + (m.t === 'roll' ? 2300 : m.t === 'end' ? 900 : m.t === 'moveBaboon' || m.t === 'steal' ? 1300 : m.t === 'build' || m.t === 'play' ? 700 : 150);
    return; // one move per tick so humans can follow along
  }
}, 500);

function startClient(c) {
  role = 'client'; code = c;
  store.set('room', { code, host: false });
  location.hash = code;
  netBanner(true, 'Finding room ' + code + '…');
  if (!peer || peer.destroyed) {
    peer = new Peer({ debug: 0 });
    peer.on('open', connectToHost);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000));
    peer.on('error', e => {
      if (e.type === 'peer-unavailable') { netBanner(true, 'Room ' + code + ' not found yet. Retrying…'); setTimeout(connectToHost, 2500); }
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { netBanner(true, 'Connection lost. Retrying…'); setTimeout(() => { if (peer.disconnected) try { peer.reconnect(); } catch (x) {} connectToHost(); }, 3000); }
    });
  } else if (peer.open) connectToHost();
}
let connecting = false;
function connectToHost() {
  if (role !== 'client' || !peer || !peer.open || connecting) return;
  if (conn && conn.open) return;
  connecting = true; setTimeout(() => connecting = false, 4000);
  const c = peer.connect(PREFIX + code, { reliable: true });
  c.on('open', () => { connecting = false; conn = c; lastMsg = Date.now(); netBanner(false); c.send({ t: 'hello', pid, name: myName() }); });
  c.on('data', d => {
    lastMsg = Date.now();
    if (!d || typeof d !== 'object') return;
    if (d.t === 'state') render(d.s);
    else if (d.t === 'err') { toast(d.text); if (d.fatal) leaveRoom(); }
  });
  c.on('close', () => { if (conn === c) { conn = null; if (role === 'client') { netBanner(true); setTimeout(connectToHost, 1500); } } });
}
setInterval(() => {
  if (role !== 'client') return;
  if (conn && conn.open && Date.now() - lastMsg > 10000) { try { conn.close(); } catch (e) {} conn = null; }
  if (!conn) { netBanner(true); if (peer && peer.disconnected) try { peer.reconnect(); } catch (e) {} connectToHost(); }
}, 4000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (role === 'client') { if (peer && peer.disconnected) try { peer.reconnect(); } catch (e) {} connectToHost(); }
  if (role === 'host' && peer && peer.disconnected) try { peer.reconnect(); } catch (e) {}
});
function leaveRoom() {
  if (role === 'client') try { conn && conn.open && conn.send({ t: 'leave', pid }); } catch (e) {}
  role = null; view = null; hostState = null; conns = new Map(); store.del('room'); store.del('hostState');
  try { conn && conn.close(); } catch (e) {} conn = null;
  try { peer && peer.destroy(); } catch (e) {} peer = null;
  netBanner(false); closeSheet(); history.replaceState(null, '', location.pathname + location.search); show('home'); homeSetup();
}

/* ---------- home ---------- */
function myName() { return ($('name').value.trim() || store.get('name', '') || 'Player').slice(0, 14); }
$('name').value = store.get('name', '');
$('name').addEventListener('change', () => store.set('name', $('name').value.trim()));
function needName() { if (!$('name').value.trim()) { $('name').focus(); toast('Add your name first'); return true; } store.set('name', $('name').value.trim()); return false; }
$('create').addEventListener('click', () => { if (needName()) return; startHost(null); });
$('join').addEventListener('click', () => {
  if (needName()) return;
  const c = $('joincode').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) { toast('Room codes are 4 letters'); return; }
  startClient(c);
});
$('joincode').addEventListener('keydown', e => { if (e.key === 'Enter') $('join').click(); });
$('resume').addEventListener('click', () => {
  const r = store.get('room'); if (!r) return;
  if (r.host) { const hs = store.get('hostState'); if (hs) startHost(hs); else { store.del('room'); homeSetup(); } }
  else startClient(r.code);
});
function homeSetup() {
  const r = store.get('room');
  $('resume').style.display = r ? '' : 'none';
  if (r) $('resume').textContent = 'Rejoin room ' + r.code + (r.host ? ' (you host)' : '');
  const h = location.hash.replace('#', '').toUpperCase();
  if (/^[A-Z]{4}$/.test(h) && (!r || r.code !== h)) { $('joincode').value = h; $('join').textContent = 'Join room ' + h; $('join').className = 'btn big pri'; $('create').className = 'btn'; $('create').textContent = 'or start your own room'; }
}
homeSetup();
// auto-rejoin after a refresh
setTimeout(() => { const r = store.get('room'); const h = location.hash.replace('#', '').toUpperCase(); if (r && r.code === h && store.get('name')) $('resume').click(); });

/* ---------- sheets ---------- */
let sheetKind = null;
function openSheet(kind, html) { $('toast').classList.remove('on'); sheetKind = kind; $('sheetbox').innerHTML = iconize(html, 22); $('sheet').classList.add('on'); }
function closeSheet() { sheetKind = null; $('sheet').classList.remove('on'); }
$('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' && !['discard', 'steal', 'harvest', 'marketday'].includes(sheetKind)) closeSheet(); });

/* ---------- lobby ---------- */
function renderLobby(v) {
  show('lobby');
  $('lcode').textContent = v.code;
  $('pcount').textContent = '(' + v.players.length + ' of ' + v.settings.maxPlayers + ')';
  $('plist').innerHTML = v.players.map((p, i) => '<li><span class="dot" style="background:' + colorHex(p.color) + '"></span><b>' + esc(p.name) + '</b>' +
    (p.bot ? ' ' + DZI.svg('bot', 14) : '') + (p.isHost ? ' <span class="mut small">host</span>' : '') + (p.isMe ? ' <span class="you">YOU</span>' : '') +
    (p.online === false && !p.bot ? ' <span class="mut small">offline</span>' : '') + '<span style="flex:1"></span>' +
    (p.bot ? (v.isHost ? '<select class="blvl" data-blvl="' + i + '">' + BLV.map(o => '<option value="' + o[0] + '"' + ((p.lvl || 'normal') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' : '<span class="chip blv">' + (BLV.find(o => o[0] === (p.lvl || 'normal')) || BLV[1])[1] + '</span>') : '') +
    (v.isHost && !p.isHost ? '<button class="btn" data-kick="' + i + '" style="padding:5px 10px">Remove</button>' : '') + '</li>').join('');
  const mine = v.players[v.me];
  $('swatches').innerHTML = E.COLORS.map(c => { const taken = v.players.some((p, i) => i !== v.me && p.color === c.id); return '<button data-col="' + c.id + '" class="' + (mine && mine.color === c.id ? 'sel' : '') + '" style="background:' + c.hex + ';' + (taken ? 'opacity:.2' : '') + '"' + (taken ? ' disabled' : '') + '></button>'; }).join('');
  const host = v.isHost, S = v.settings;
  $('addbot').style.display = host ? '' : 'none';
  $('start').style.display = host ? '' : 'none';
  $('resetsets').style.display = host ? '' : 'none';
  $('waithost').style.display = host ? 'none' : '';
  $('start').disabled = v.players.length < 2;
  $('start').textContent = v.players.length < 2 ? 'Need at least 2 players (add a computer player?)' : 'Start the game';
  // don't rebuild controls while someone is typing in them
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#sets')) return;
  $('mods').innerHTML = E.MODULES.map(m => '<div class="mod"><label class="switch"><input type="checkbox" data-set="' + m.k + '"' + (S[m.k] ? ' checked' : '') + (host ? '' : ' disabled') + '><span></span></label><div><b>' + m.name + '</b><div class="mut small">' + m.text + '</div></div></div>').join('');
  const KEY = ['vpToWin', 'mapSize', 'turnSeconds', 'botLevel', 'friendlyBaboons'];
  const row = si => {
    let ctl;
    if (si.type === 'bool') ctl = '<label class="switch"><input type="checkbox" data-set="' + si.k + '"' + (S[si.k] ? ' checked' : '') + (host ? '' : ' disabled') + '><span></span></label>';
    else if (si.k === 'turnSeconds') {
      const T = [[0, 'No timer'], [30, '30 seconds'], [45, '45 seconds'], [60, '1 minute'], [90, '1.5 minutes'], [120, '2 minutes'], [180, '3 minutes'], [240, '4 minutes'], [300, '5 minutes'], [600, '10 minutes']];
      const v0 = S.turnSeconds, preset = T.some(o => o[0] === v0);
      ctl = '<div class="tsel"><select data-tsel' + (host ? '' : ' disabled') + '>' + T.map(o => '<option value="' + o[0] + '"' + (o[0] === v0 ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '<option value="custom"' + (preset ? '' : ' selected') + '>Custom…</option></select>' +
        (preset ? '' : '<input type="number" inputmode="numeric" data-set="turnSeconds" min="10" max="900" value="' + v0 + '"' + (host ? '' : ' disabled') + '> <span class="mut small">sec</span>') + '</div>';
    }
    else if (si.type === 'num') ctl = '<input type="number" inputmode="numeric" data-set="' + si.k + '" min="' + si.min + '" max="' + si.max + '" value="' + S[si.k] + '"' + (host ? '' : ' disabled') + '>';
    else ctl = '<select data-set="' + si.k + '"' + (host ? '' : ' disabled') + '>' + si.opts.map(o => '<option value="' + o[0] + '"' + (S[si.k] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
    return '<div>' + si.label + '</div><div>' + ctl + '</div>';
  };
  const open = $('moresets') && $('moresets').open;
  $('sets').innerHTML = E.SETTING_INFO.filter(si => KEY.includes(si.k)).map(row).join('') +
    '<details id="moresets" style="grid-column:1/-1"' + (open ? ' open' : '') + '><summary style="cursor:pointer;font-weight:800;color:var(--gold);padding:8px 0">More house rules ▸</summary><div class="set">' + E.SETTING_INFO.filter(si => !KEY.includes(si.k)).map(row).join('') + '</div></details>';
}
const BLV = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['expert', 'Expert']];
document.addEventListener('change', e => {
  if (e.target.matches && e.target.matches('[data-blvl]')) { send({ t: 'botLevel', i: +e.target.dataset.blvl, lvl: e.target.value }); e.target.blur(); return; }
  if (e.target.matches && e.target.matches('[data-tsel]')) { const v = e.target.value; send({ t: 'settings', v: { turnSeconds: v === 'custom' ? 75 : Number(v) } }); e.target.blur(); return; }
  const k = e.target.dataset && e.target.dataset.set; if (!k) return;
  const val = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value) : e.target.value;
  send({ t: 'settings', v: { [k]: val } });
  e.target.blur();
});
$('plist').addEventListener('click', e => { const b = e.target.closest('[data-kick]'); if (b) send({ t: 'kick', i: +b.dataset.kick }); });
$('swatches').addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (b) send({ t: 'color', c: b.dataset.col }); });
$('addbot').addEventListener('click', () => send({ t: 'addBot' }));
$('start').addEventListener('click', () => send({ t: 'start' }));
$('resetsets').addEventListener('click', () => send({ t: 'settings', v: E.DEFAULTS }));
$('leave1').addEventListener('click', () => { if (confirm('Leave this room?')) leaveRoom(); });
$('share').addEventListener('click', async () => {
  const url = location.origin + location.pathname + location.search + '#' + code;
  const text = 'Join my Dzimba game! Room code ' + code;
  try { if (navigator.share) { await navigator.share({ title: 'Dzimba', text, url }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ': ' + url); toast('Invite link copied'); } catch (e) { prompt('Copy this link', url); }
});

/* ---------- art & icons ---------- */
const ART = 'art/';
const COIN = '<span class="coin"></span>';
const RURL = {}, CURL = {}; RES.forEach(k => { RURL[k] = DZI.resURL(k); CURL[k] = DZI.resURL(k, true); });
const ic = k => '<img class="ri" src="' + RURL[k] + '" alt=""' + RI[k].name + '" title="' + RI[k].name + '">';
const EMO = { '🪵': 'timber', '🧱': 'clay', '🐄': 'cattle', '🌽': 'maize', '🪨': 'granite' };
const LOGI = { '🎲': 'die', '🐒': 'baboon', '🏆': 'trophy', '🛡️': 'ranger', '🛤️': 'nhimbe', '🌾': 'harvest', '🧺': 'marketday', '💰': 'marketday', '🏛️': 'landmark', '🌉': 'falls' };
Object.assign(LOGI, { '📖': 'book', '⚙️': 'gear', '📜': 'ranger', '🤝': 'marketday' });
const iconize = (html, px) => html.replace(/🪵|🧱|🐄|🌽|🪨/gu, m => ic(EMO[m])).replace(/🎲|🐒|🏆|🛡️|🛤️|🌾|🧺|💰|🏛️|🌉|📖|⚙️/gu, m => DZI.svg(LOGI[m], px || 16)).replace(/🔊 |🔇 |🚪 |🔁 |🌦️ |✅ |⬜ |📜 |🤝 /gu, '');
const fmtHTML = r => RES.filter(k => r[k]).map(k => r[k] + ' ' + ic(k)).join(' ') || 'nothing';
const RES_DOT = { timber: '#3f7f34', clay: '#c8553d', cattle: '#f2efe6', maize: '#f2c230', granite: '#9a958d' };
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const m = c => Math.max(0, Math.min(255, Math.round(f > 0 ? c + (255 - c) * f : c * (1 + f))));
  return '#' + [m(r), m(g), m(b)].map(c => c.toString(16).padStart(2, '0')).join('');
}
function svgCoin(x, y, r) {
  return '<g transform="translate(' + x + ',' + y + ')"><circle r="' + r + '" fill="url(#gcoin)" stroke="#8f5b00" stroke-width="' + (r * .14) + '"/><circle r="' + (r * .68) + '" fill="none" stroke="#fff2a8" stroke-opacity=".7" stroke-width="' + (r * .1) + '"/></g>';
}
function svgRes(k, x, y, size) { return DZI.res(k, x, y - size * .35, size / 26); }

/* ---------- board (2.5D: tiles tilted back, pieces standing up) ---------- */
const S = 60, K = 1, D = 6; // hex radius, vertical squash, tile thickness
const TCOL = { woodland: '#1f7a1f', kopje: '#6f7f95', pasture: '#8fd53a', fields: '#ffc21a', pits: '#c8553d', sands: '#efd6a4', falls: '#3cc4e6', hidden: '#3b2c1c' };
const TICON = { woodland: '🌳', kopje: '🧱', pasture: '🐄', fields: '🌽', pits: '🧱', sands: '🏜️', falls: '🌈', hidden: '❔' };
let vb = null, vbKey = null, mode = null, lastTurnKey = null, tradeOpen = false;
const P = (x, y) => [x * S, y * S * K];
const pt = (x, y) => { const p = P(x, y); return p[0].toFixed(1) + ',' + p[1].toFixed(1); };

function boardBounds(v) {
  const t = E.topology(v.board.hexes);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  t.vertices.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
  const ph = innerWidth < 900, m = ph ? 0.78 : 0.75, extra = ph ? 70 : 40;
  return { x: (x0 - m) * S, y: (y0 - m) * S * K - 20, w: (x1 - x0 + 2 * m) * S, h: (y1 - y0 + 2 * m) * S * K + extra };
}
function setVB() { $('board').setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(n => n.toFixed(1)).join(' ')); }

function pieceDefs(col, id) {
  // painted wooden pieces: soft top light, darker underside
  return '<linearGradient id="wood' + id + '" x1="0" x2="1"><stop offset="0" stop-color="' + shade(col, .28) + '"/><stop offset=".45" stop-color="' + col + '"/><stop offset="1" stop-color="' + shade(col, -.32) + '"/></linearGradient>' +
    '<linearGradient id="roof' + id + '" x1="0" x2="1"><stop offset="0" stop-color="' + shade(col, .18) + '"/><stop offset=".55" stop-color="' + shade(col, -.08) + '"/><stop offset="1" stop-color="' + shade(col, -.38) + '"/></linearGradient>' +
    '<linearGradient id="band' + id + '" x1="0" x2="1"><stop offset="0" stop-color="' + col + '"/><stop offset="1" stop-color="' + col + '"/></linearGradient>';
}
function pcol(id) { const p = view && view.players && view.players[id]; return p ? colorHex(p.color) : '#888'; }
function rondavel(x, y, id, sc) {
  sc = sc || 1;
  const ed = shade(pcol(id), -.55);
  return '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + sc + ')">' +
    '<ellipse cx="3" cy="9" rx="14" ry="4.5" fill="#000" opacity=".28"/>' +
    '<path d="M-10.5 -3 V7.5 A10.5 3.8 0 0 0 10.5 7.5 V-3 Z" fill="url(#wood' + id + ')" stroke="' + ed + '" stroke-width=".9"/>' +
    '<path d="M-2.6 7.6 V1.6 Q0 -.6 2.6 1.6 V7.6 Z" fill="' + ed + '" opacity=".75"/>' +
    '<path d="M-14 -2.5 Q0 3.5 14 -2.5 L1.2 -21 Q0 -22.6 -1.2 -21 Z" fill="url(#roof' + id + ')" stroke="' + ed + '" stroke-width=".9" stroke-linejoin="round"/>' +
    '<path d="M-14 -2.5 Q0 3.5 14 -2.5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>' +
    '<path d="M-6 -6 L-1 -19" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" stroke-linecap="round"/></g>';
}
function enclosure(x, y, id, sc) {
  sc = sc || 1;
  const ed = shade(pcol(id), -.55);
  return '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + sc + ')">' +
    '<ellipse cx="3" cy="11" rx="21" ry="6" fill="#000" opacity=".28"/>' +
    '<path d="M-19 -1 Q-19 -7 -11 -8 L11 -8 Q19 -7 19 -1 V7 Q0 15 -19 7 Z" fill="url(#wood' + id + ')" stroke="' + ed + '" stroke-width=".9"/>' +
    '<path d="M-19 -1 Q0 7 19 -1" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>' +
    '<path d="M-15 2.5 l3 2.5 3 -2.5 3 2.5 3 -2.5 3 2.5 3 -2.5 3 2.5 3 -2.5 3 2.5 3 -2.5" fill="none" stroke="' + ed + '" stroke-opacity=".45" stroke-width="1"/>' +
    '<path d="M-7 4 L-5 -24 Q0 -29 5 -24 L7 4 Q0 7 -7 4 Z" fill="url(#roof' + id + ')" stroke="' + ed + '" stroke-width=".9"/>' +
    '<path d="M-3.4 -2 L-2.6 -22" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round"/></g>';
}
function pathPiece(a, b, col) {
  const A = P(a.x + (b.x - a.x) * .17, a.y + (b.y - a.y) * .17), B = P(a.x + (b.x - a.x) * .83, a.y + (b.y - a.y) * .83);
  const ln = (dy, c, w, extra) => '<line x1="' + A[0].toFixed(1) + '" y1="' + (A[1] + dy).toFixed(1) + '" x2="' + B[0].toFixed(1) + '" y2="' + (B[1] + dy).toFixed(1) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"' + (extra || '') + '/>';
  return ln(3.5, '#000', 9, ' opacity=".25"') + ln(1.2, shade(col, -.5), 8.5) + ln(0, col, 7) + ln(-1.6, shade(col, .4), 2, ' opacity=".7"');
}

// paper-grain texture for the printed tiles, made once
const GRAIN = (() => { try { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
  for (let i = 0; i < d.data.length; i += 4) { const n = Math.random(); const v = n < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.floor(Math.abs(n - .5) * 2 * 38); }
  x.putImageData(d, 0, 0); return c.toDataURL(); } catch (e) { return ''; } })();
function renderBoard(v) {
  const svg = $('board'), t = E.topology(v.board.hexes);
  const key = v.code + '|' + v.board.hexes.length + '|' + v.board.hexes.map(h => h.q).join('');
  if (vbKey !== key || !vb) { vb = boardBounds(v); vbKey = key; }
  setVB();
  let defs = '<defs><radialGradient id="tok" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fffdf5"/><stop offset=".7" stop-color="#efe0bf"/><stop offset="1" stop-color="#cdb184"/></radialGradient>' +
    '<radialGradient id="gcoin" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff6c2"/><stop offset=".3" stop-color="#ffd94a"/><stop offset=".7" stop-color="#e0a50b"/><stop offset="1" stop-color="#8f5b00"/></radialGradient>' +
    '<linearGradient id="clay" x1="0" x2="1"><stop offset="0" stop-color="#f3dfb8"/><stop offset=".6" stop-color="#d9b88a"/><stop offset="1" stop-color="#9c7a4c"/></linearGradient>' +
    '<linearGradient id="granite" x1="0" x2="1"><stop offset="0" stop-color="#d8d2c6"/><stop offset=".6" stop-color="#a9a297"/><stop offset="1" stop-color="#6e685f"/></linearGradient>' +
    '<linearGradient id="hexshade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>' +
    (GRAIN ? '<pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse"><image href="' + GRAIN + '" width="128" height="128"/></pattern>' : '') +
    '<clipPath id="tokclip"><circle r="23"/></clipPath><clipPath id="portclip" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>';
  v.players.forEach((p, i) => { defs += pieceDefs(colorHex(p.color), i); });
  defs += '</defs>';
  const tg = targets(v);
  const poly = (hi, dy, f) => '<polygon points="' + t.hexV[hi].map(id => { const q = P(t.vertices[id].x, t.vertices[id].y); return q[0].toFixed(1) + ',' + (q[1] + (dy || 0)).toFixed(1); }).join(' ') + '"' + f + '/>';
  const big = (hi, scale, dy, f) => { const c = E.hexCenter(v.board.hexes[hi].q, v.board.hexes[hi].r); return '<polygon points="' + t.hexV[hi].map(id => { const vx = c.x + (t.vertices[id].x - c.x) * scale, vy = c.y + (t.vertices[id].y - c.y) * scale; const q = P(vx, vy); return q[0].toFixed(1) + ',' + (q[1] + dy).toFixed(1); }).join(' ') + '"' + f + '/>'; };
  let h = defs, beach = '', sides = '', tops = '', deco = '';
  v.board.hexes.forEach((hx, hi) => {
    beach += big(hi, 1.2, 4, ' fill="#bfe8f7" opacity=".55"');
    sides += big(hi, 1.1, 2, ' fill="#f1dca4" stroke="#f1dca4" stroke-width="8" stroke-linejoin="round"');
  });
  v.board.hexes.forEach((hx, hi) => {
    const col = DZI.SCENE_BASE[hx.t] || DZI.TILE.hidden;
    sides += poly(hi, D, ' fill="' + shade(col, -.4) + '" stroke="' + shade(col, -.4) + '" stroke-width="2" stroke-linejoin="round"');
    const c = E.hexCenter(hx.q, hx.r), cc = P(c.x, c.y), cx = cc[0], cy = cc[1];
    const popi = hx.n && glowUntil > Date.now() && hx.n === glowNum && hi !== v.board.baboon;
    tops += poly(hi, 0, ' fill="' + col + '"') + (hx.t === 'hidden' ? DZI.tile('hidden', cx, cy, 1.4) : (popi ? '<g class="popic">' : '<g>') + DZI.scene(hx.t, cx, cy, hi * 7 + (v.code || '').charCodeAt(0)) + '</g>') +
      poly(hi, 0, ' fill="url(#grain)" opacity=".5" pointer-events="none"') + poly(hi, 0, ' fill="url(#hexshade)" stroke="#f3e4bd" stroke-width="2.5" stroke-linejoin="round" pointer-events="none"') +
      big(hi, .93, 0, ' fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5" stroke-linejoin="round" pointer-events="none"');
    if (hx.t === 'falls') deco += '<text x="' + cx + '" y="' + (cy + 30) + '" font-family="Fredoka" font-size="10" font-weight="700" text-anchor="middle" fill="#fff" stroke="#1f7fa8" stroke-width="3" paint-order="stroke">' + (v.bridge != null ? 'FALLS BRIDGE' : 'VICTORIA FALLS') + '</text>';
    if (hx.n && glowUntil > Date.now() && hx.n === glowNum && hi !== v.board.baboon) tops += poly(hi, 0, ' class="glowhex" fill="#000" fill-opacity=".22" stroke="#ffd84a" stroke-width="5" stroke-linejoin="round"');
    if (hx.n) {
      const hot = hx.n === 6 || hx.n === 8;
      const rolled = v.turn && v.turn.dice && v.turn.rolled && (v.turn.dice[0] + v.turn.dice[1]) === hx.n;
      deco += '<g transform="translate(' + cx + ',' + cy + ')"><circle cx="1" cy="2.5" r="17" fill="#000" opacity=".25"/>' +
        '<circle r="17" fill="url(#tok)" stroke="' + (rolled ? '#ffb800' : '#9c7f55') + '" stroke-width="' + (rolled ? 3.5 : 1.2) + '"/><circle r="14.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>' +
        '<text y="4" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="' + (hot ? 17 : 15) + '" text-anchor="middle" fill="' + (hot ? '#c62828' : '#2a1a0a') + '">' + hx.n + '</text>';
      const pips = E.PIPS[hx.n];
      for (let i = 0; i < pips; i++) deco += '<circle cx="' + ((i - (pips - 1) / 2) * 3.4).toFixed(1) + '" cy="10" r="1.25" fill="' + (hot ? '#c62828' : '#2a1a0a') + '"/>';
      deco += '</g>';
    }
    if (hx.animal) deco += '<g transform="translate(' + (cx + 25) + ',' + (cy + 20) + ')"><circle r="10" fill="#fffaf0" stroke="#3a2a1a" stroke-width="1.5"/><text y="4.5" font-size="12" text-anchor="middle">' + E.ANIMAL_ICON[hx.animal] + '</text></g>';
  });
  h += beach + sides + tops + deco;
  // trading posts
  v.board.ports.forEach(p => {
    const e = t.edges[p.e], a = t.vertices[e.v[0]], b = t.vertices[e.v[1]];
    const hc = v.board.hexes[e.hexes[0]], c = E.hexCenter(hc.q, hc.r);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = mx - c.x, dy = my - c.y, l = Math.hypot(dx, dy);
    const [px, py] = P(mx + dx / l * 0.62, my + dy / l * 0.62), A = P(a.x, a.y), B = P(b.x, b.y);
    const plank = (X, Y) => '<line x1="' + X + '" y1="' + Y + '" x2="' + px + '" y2="' + py + '" stroke="#3a2612" stroke-width="7" stroke-linecap="round"/><line x1="' + X + '" y1="' + Y + '" x2="' + px + '" y2="' + py + '" stroke="#a5783f" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 2"/>';
    h += plank(A[0], A[1] + 4) + plank(B[0], B[1] + 4) +
      '<g transform="translate(' + px.toFixed(1) + ',' + py.toFixed(1) + ')"><rect x="-16" y="-14" width="32" height="32" rx="9" fill="#000" opacity=".18"/><rect x="-16" y="-16" width="32" height="32" rx="9" fill="#fffaf0" stroke="#3a2a1a" stroke-width="1.5"/>' +
      (p.kind === 'any' ? '<text y="3.5" font-family="Fredoka" font-weight="700" font-size="12" text-anchor="middle" fill="#2a1a0a">3:1</text><text y="-6" font-size="7" font-weight="800" text-anchor="middle" fill="#6b4e2a">ANY</text>'
        : svgRes(p.kind, 0, 1, 12) + '<text y="11" font-family="Fredoka" font-weight="700" font-size="9" text-anchor="middle" fill="#2a1a0a">2:1</text>') + '</g>';
  });
  // footpaths
  const fresh = k => { const f = freshPieces[k]; if (!f) return null; if (Date.now() < f) return 'wait'; if (freshDrawn[k] === f) return null; freshDrawn[k] = f; return 'drop'; };
  Object.keys(v.paths || {}).forEach(eid => { const e = t.edges[eid]; const pc = pathPiece(t.vertices[e.v[0]], t.vertices[e.v[1]], colorHex(v.players[v.paths[eid]].color)); const fr = fresh('e' + eid); h += fr === 'wait' ? '' : fr ? '<g class="drop">' + pc + '</g>' : pc; });
  const anyT = tg.edges.length || tg.verts.length || tg.hexes.length;
  const myCol = v.me >= 0 && v.players[v.me] ? colorHex(v.players[v.me].color) : '#fff';
  // edge targets
  tg.edges.forEach(eid => {
    const e = t.edges[eid], a = t.vertices[e.v[0]], b = t.vertices[e.v[1]], A = P(a.x, a.y), B = P(b.x, b.y);
    const s1 = P(a.x + (b.x - a.x) * .2, a.y + (b.y - a.y) * .2), s2 = P(a.x + (b.x - a.x) * .8, a.y + (b.y - a.y) * .8);
    h += '<g data-e="' + eid + '" class="ghost" style="cursor:pointer"><line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="transparent" stroke-width="34"/>' +
      '<line class="tgt" x1="' + s1[0] + '" y1="' + s1[1] + '" x2="' + s2[0] + '" y2="' + s2[1] + '" stroke="#fff" stroke-width="13" stroke-linecap="round"/>' +
      '<line x1="' + s1[0] + '" y1="' + s1[1] + '" x2="' + s2[0] + '" y2="' + s2[1] + '" stroke="' + myCol + '" stroke-width="7" stroke-linecap="round" opacity=".85"/></g>';
  });
  // buildings, back to front so nearer pieces overlap farther ones
  Object.keys(v.buildings || {}).sort((a, b) => t.vertices[a].y - t.vertices[b].y).forEach(vid => {
    const b = v.buildings[vid], p = t.vertices[vid], q = P(p.x, p.y);
    const pc = b.k === 'encl' ? enclosure(q[0], q[1], b.p, 1.15) : rondavel(q[0], q[1], b.p, 1.2);
    const fr = fresh('v' + vid); h += fr === 'wait' ? '' : '<g pointer-events="none"' + (fr ? ' class="drop"' : '') + '>' + pc + '</g>';
  });
  // baboons
  if (v.board.baboon != null && v.board.baboon >= 0 && babAnimUntil < Date.now()) {
    const bh = v.board.hexes[v.board.baboon], c = E.hexCenter(bh.q, bh.r), [bx, by] = P(c.x, c.y - (bh.n ? .3 : 0));
    h += poly(v.board.baboon, 0, ' fill="#3a2a1a" opacity=".28" pointer-events="none"');
    h += '<g transform="translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ')" pointer-events="none"><ellipse cy="17" rx="17" ry="5" fill="#000" opacity=".18"/>' + DZI.baboon() + '</g>';
  }
  // vertex targets
  tg.verts.forEach(vid => {
    const p = t.vertices[vid], q = P(p.x, p.y);
    const ghost = mode === 'encl' ? '' : '<g class="gp">' + rondavel(q[0], q[1], v.me, .9) + '</g>';
    h += '<g data-v="' + vid + '" class="ghost" style="cursor:pointer"><circle cx="' + q[0] + '" cy="' + q[1] + '" r="26" fill="transparent"/>' +
      '<circle class="tgt" cx="' + q[0] + '" cy="' + q[1] + '" r="11" fill="' + myCol + '" fill-opacity=".55" stroke="#fff" stroke-width="3.5"/>' + ghost + '</g>';
  });
  tg.hexes.forEach(hi => {
    const hx = v.board.hexes[hi], c = E.hexCenter(hx.q, hx.r), q = P(c.x, c.y);
    const who = [...new Set(t.hexV[hi].map(id => v.buildings[id]).filter(b => b && b.p !== v.me).map(b => b.p))];
    h += '<g data-h="' + hi + '" style="cursor:pointer">' + poly(hi, 0, ' fill="transparent"') +
      '<circle class="tgt" cx="' + q[0] + '" cy="' + (q[1] + (hx.n ? 4 : 0)) + '" r="30" fill="#fff" fill-opacity=".38" stroke="#fff" stroke-width="3.5"/>' +
      who.map((p, k) => '<g transform="translate(' + (q[0] - (who.length - 1) * 11 + k * 22) + ',' + (q[1] + 38) + ')"><circle r="10" fill="' + colorHex(v.players[p].color) + '" stroke="#fff" stroke-width="2.5"/><text y="4" font-family="Fredoka" font-weight="700" font-size="11" text-anchor="middle" fill="#fff">' + initials(v.players[p].name) + '</text></g>').join('') + '</g>';
  });
  svg.innerHTML = h;
}
// hide the emoji fallbacks once the painted tiles have loaded
(() => { const im = new Image(); im.onload = () => { window.__artOK = true; if (view && view.board) renderBoard(view); }; im.src = ART + 'simple-woodland.webp'; })();

function targets(v) {
  const out = { verts: [], edges: [], hexes: [] };
  if (!v.board || v.me < 0) return out;
  const me = v.me;
  if (v.phase === 'setup') {
    if (v.setup.order[v.setup.i] !== me) return out;
    const L = E.legal(v, me);
    if (v.setup.step === 'home') out.verts = L.home; else out.edges = L.path;
    return out;
  }
  if (v.phase !== 'play' || v.turn.p !== me) return out;
  const T = v.turn;
  if (T.sub === 'baboon') { v.board.hexes.forEach((h, i) => { if (E.baboonOK(v, i)) out.hexes.push(i); }); return out; }
  if (T.sub === 'nhimbe') { out.edges = E.legal(v, me).path; return out; }
  if (T.sub || !mode) return out;
  const L = E.legal(v, me);
  if (mode === 'path') out.edges = L.path;
  if (mode === 'home') out.verts = L.home;
  if (mode === 'encl') out.verts = L.encl;
  return out;
}

/* pan / zoom / tap */
(() => {
  const svg = $('board'), ptrs = new Map();
  let dragged = false, start = null, pinch = null;
  const scale = () => { const r = svg.getBoundingClientRect(); return Math.max(vb.w / r.width, vb.h / r.height); };
  svg.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); dragged = false; start = { x: e.clientX, y: e.clientY }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  svg.addEventListener('pointermove', e => {
    if (!vb || !ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomBy(pinch / d); pinch = d; dragged = true; return; }
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) dragged = true;
    if (dragged) { const k = scale(); vb.x -= (e.clientX - prev.x) * k; vb.y -= (e.clientY - prev.y) * k; setVB(); }
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); svg.addEventListener('pointerleave', up);
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  svg.addEventListener('click', e => {
    if (dragged) return;
    const g = e.target.closest('[data-v],[data-e],[data-h]'); if (!g || !view) return;
    const v = view;
    if (g.dataset.h != null) { send({ t: 'moveBaboon', h: +g.dataset.h }); return; }
    if (v.phase === 'setup') { if (g.dataset.v != null) send({ t: 'place', v: +g.dataset.v }); else send({ t: 'place', e: +g.dataset.e }); return; }
    if (v.turn.sub === 'nhimbe' && g.dataset.e != null) { send({ t: 'build', k: 'path', at: +g.dataset.e }); return; }
    const k = mode; mode = null;
    if (k === 'path' && g.dataset.e != null) {
      // keep footpath mode on while you can afford another one, so chains are one tap each
      const my = v.players[v.me], left = my && my.res ? Object.assign({}, my.res) : null;
      if (left) RES.forEach(r => { left[r] -= E.COST.path[r] || 0; });
      if (left && E.canAfford(left, E.COST.path)) mode = 'path';
      send({ t: 'build', k: 'path', at: +g.dataset.e });
    }
    else if (k === 'home' && g.dataset.v != null) send({ t: 'build', k: 'home', at: +g.dataset.v });
    else if (k === 'encl' && g.dataset.v != null) send({ t: 'build', k: 'encl', at: +g.dataset.v });
    if (view) renderGame(view);
  });
  function zoomBy(f) {
    if (!vb) return;
    const nw = Math.min(Math.max(vb.w * f, 260), 4000), k = nw / vb.w, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
    vb.w = nw; vb.h *= k; vb.x = cx - vb.w / 2; vb.y = cy - vb.h / 2; setVB();
  }
  $('zin').addEventListener('click', () => zoomBy(1 / 1.25));
  $('zout').addEventListener('click', () => zoomBy(1.25));
  $('zfit').addEventListener('click', () => { if (view && view.board) { vb = boardBounds(view); setVB(); } });
})();

/* ---------- game screen ---------- */
function promptText(v) {
  const me = v.me;
  if (v.phase === 'setup') {
    const p = v.setup.order[v.setup.i];
    if (p !== me) return 'Waiting for ' + esc(v.players[p].name) + ' to place a ' + (v.setup.step === 'home' ? 'homestead' : 'footpath') + '…';
    return v.setup.step === 'home' ? 'Tap a glowing corner for your ' + (v.setup.i >= v.players.length ? 'second' : 'first') + ' homestead' : 'Tap a glowing edge for a footpath';
  }
  if (v.phase === 'over') return esc(v.players[v.winner].name) + ' wins!';
  const T = v.turn, cur = esc(v.players[T.p].name);
  if (T.sub === 'discard') return T.discard && T.discard[me] != null ? 'The baboons raid! Give up ' + T.discard[me] + ' cards' : 'Waiting for players to give cards to the baboons…';
  if (T.p !== me) return T.sub === 'baboon' ? cur + ' is moving the baboons…' : cur + (T.rolled ? ' is playing' : ' is rolling') + '…';
  if (T.sub === 'baboon') return 'Move the baboons: tap a glowing tile';
  if (T.sub === 'steal') return 'Pick who to take a card from';
  if (T.sub === 'nhimbe') return 'Nhimbe: tap an edge for a free footpath (' + T.nhimbe + ' left)';
  if (T.sub) return 'Make your choice';
  if (!T.rolled) return 'Your turn: roll the dice';
  if (mode === 'path') return 'Tap a glowing edge to build a footpath';
  if (mode === 'home') return 'Tap a glowing corner to build a homestead';
  if (mode === 'encl') return 'Tap one of your homesteads to raise a Great Enclosure';
  if (tradeOpen) return 'Tap cards in your hand to offer them';
  return 'Build, trade, or end your turn';
}
function initials(n) { return esc((n || '?').trim().charAt(0).toUpperCase()); }

function renderGame(v) {
  show('game');
  const me = v.me, my = v.players[me], T = v.turn || {};
  const myTurn = v.phase === 'play' && T.p === me;
  if (!myTurn || T.sub || !T.rolled) mode = null;
  if (!myTurn || !T.rolled || T.sub) tradeOpen = false;
  const tk = v.phase + ':' + (T.n || 0) + ':' + T.p;
  if (tk !== lastTurnKey) { if (lastTurnKey && ((v.phase === 'play' && T.p === me) || (v.phase === 'setup' && v.setup.order[v.setup.i] === me))) buzz([60, 40, 60]); lastTurnKey = tk; }
  $('gcode').textContent = 'Room ' + v.code + (v.phase === 'play' ? ' · Round ' + (v.round || 1) + ' · first to ' + v.settings.vpToWin : v.phase === 'setup' ? ' · Setup' : '');
  $('gseason').style.display = v.season ? '' : 'none';
  if (v.season) $('gseason').textContent = '🌦️ ' + E.SEASONS[v.season].name;
  $('gseason').onclick = () => v.season && toast(E.SEASONS[v.season].text);
  $('gmarket').style.display = v.market ? '' : 'none';
  if (v.market) $('gmarket').innerHTML = '🧺 ' + RES.filter(k => v.market[k] < v.settings.bankRate).map(k => ic(k) + ' ' + v.market[k] + ':1').join(' · ');
  $('gbank').innerHTML = '<span class="bkic" title="Bank">' + UIC.bank + '</span>' + (v.bank ? RES.map(k => '<span class="bkc" title="' + RI[k].name + ' in the bank" style="background-image:url(&quot;' + CURL[k] + '&quot;)"><b>' + (v.bank[k] > 99 ? '∞' : v.bank[k]) + '</b></span>').join('') : '') + '<span class="bkc dev" title="Indaba cards left"><b>' + (v.deck || 0) + '</b></span>';
  { const wp = v.phase === 'setup' ? v.setup.order[v.setup.i] : v.turn ? v.turn.p : -1, wpl = v.players[wp]; $('prompt').innerHTML = (wpl ? '<span class="pava" style="background:' + colorHex(wpl.color) + '">' + initials(wpl.name) + '</span>' : '') + '<span>' + promptText(v) + '</span>'; }
  $('prompt').classList.toggle('mine', myTurn || (v.phase === 'setup' && v.setup.order[v.setup.i] === me));
  if (v.board) renderBoard(v);
  // players
  $('players').innerHTML = v.players.map((p, i) => {
    const cur = (v.phase === 'play' && T.p === i) || (v.phase === 'setup' && v.setup.order[v.setup.i] === i);
    const col = colorHex(p.color);
    const rsp = v.phase === 'play' && T.offer && i !== T.p ? (T.offer.resp[i] == null ? 'wait' : T.offer.resp[i]) : '';
    const aw = (v.awards && v.awards.route === i ? '<span class="aw" title="Longest Trade Route">' + DZI.svg('nhimbe', 15) + '+2</span>' : '') + (v.awards && v.awards.rangers === i ? '<span class="aw" title="Strongest Rangers">' + DZI.svg('ranger', 15) + '+2</span>' : '') + (v.bridge === i ? '<span class="aw" title="Falls Bridge">' + DZI.svg('falls', 15) + '+2</span>' : '');
    return '<div class="pl' + (cur ? ' cur' : '') + (i === v.me ? ' mine' : '') + (v.phase === 'over' ? (i === v.winner ? ' winner' : '') : p.vp >= v.settings.vpToWin - 2 ? ' danger' : '') + '"><div class="ava" style="background:' + col + '">' + initials(p.name) + '</div>' + (rsp ? '<span class="rsp ' + rsp + '">' + (rsp === 'wait' ? '<i></i><i></i><i></i>' : rsp === 'yes' ? '✓' : '✕') + '</span>' : '') +
      '<div class="who"><div class="nm"><span class="' + (p.online === false && !p.bot ? 'off' : '') + '">' + esc(p.name) + '</span>' + (p.bot ? ' 🤖' : '') + (p.isMe ? ' <span class="mut small">(you)</span>' : '') + '</div>' +
      '<div class="stats"><span class="sc2" title="Resource cards"><i class="mini"></i><b>' + p.nres + '</b></span><span class="sc2" title="Indaba cards"><i class="mini dev"></i><b>' + p.ncards + '</b></span><span class="sm" title="Rangers played">' + DZI.svg('ranger', 15) + (p.played ? p.played.ranger : 0) + '</span><span class="sm" title="Longest footpath run">' + DZI.svg('nhimbe', 15) + (p.route || 0) + '</span>' + (v.settings.mod_safari ? '<span class="sm" title="Animals spotted">📸' + (p.animals || []).length + '</span>' : '') + aw + '</div></div>' +
      '<div class="vpb">' + p.vp + '<small>PTS</small></div></div>';
  }).join('');
  if (innerWidth < 900) { const c = document.querySelector('#players .pl.cur'); const tk = v.phase + (v.turn && v.turn.p) + (v.turn && v.turn.n); if (c && window.__scTurn !== tk) { window.__scTurn = tk; const box = $('players'); box.scrollTo({ left: c.offsetLeft - (box.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); } }
  renderHand(v);
  renderPanel(v);
  renderActions(v);
  const lg = $('log'), atBottom = lg.scrollTop + lg.clientHeight >= lg.scrollHeight - 30;
  lg.innerHTML = (v.log || []).map(l => '<div' + (l.p != null && v.players[l.p] ? ' style="border-left:3px solid ' + colorHex(v.players[l.p].color) + '"' : '') + '>' + iconize(esc(l.text)) + '</div>').join('');
  if (atBottom) lg.scrollTop = lg.scrollHeight;
  const last = (v.log || []).slice(-1)[0]; $('ticker').innerHTML = last ? iconize(esc(last.text)) : '';
  autoSheets(v);
}

const DEV_ICON = { ranger: DZI.svg('ranger', 34), nhimbe: DZI.svg('nhimbe', 34), harvest: DZI.svg('harvest', 34), marketday: DZI.svg('marketday', 34), landmark: DZI.svg('landmark', 34) };
function resCard(k, n, extra) {
  return '<div class="rc' + (n ? '' : ' zero') + '" data-rc="' + k + '" title="' + RI[k].name + '"' + (extra || '') + '><div class="fb">' + ic(k) + '</div><div class="art" style="background-image:url(&quot;' + CURL[k] + '&quot;)"></div><div class="lab">' + RI[k].name + '</div><div class="cnt">' + n + '</div></div>';
}
function renderHand(v) {
  const my = v.players[v.me], T = v.turn || {};
  if (!my || !my.res) { $('hand').innerHTML = ''; return; }
  const src = handHold || my.res, tot = RES.reduce((a, k) => a + src[k], 0), over = v.settings.baboons && tot > v.settings.discardLimit;
  let h = '<div class="htot' + (over ? ' over' : '') + '" title="' + (over ? 'Careful: on a 7 you lose half' : 'Cards in hand') + '"><b>' + tot + '</b><span>' + (over ? 'at risk' : 'cards') + '</span></div>';
  h += RES.map(k => resCard(k, src[k] - ((tradeOpen && pickState && pickState.give) ? pickState.give[k] : 0))).join('');
  const groups = {};
  (my.cards || []).forEach(c => { groups[c.k] = (groups[c.k] || 0) + 1; });
  const ks = Object.keys(groups);
  if (ks.length) h += '<div class="handsep"></div>';
  if ((innerWidth < 900 && ks.length > 1) || ks.length > 2) {
    // on phones, one stacked Indaba card keeps the hand from scrolling; tap it to see them all
    const any = ks.some(k => k !== 'landmark' && T.p === v.me && !T.cardPlayed && !T.sub && v.phase === 'play' && (k === 'ranger' || T.rolled) && my.cards.some(c => c.k === k && (v.settings.cardsSameTurn || c.t !== T.n)));
    h += '<div class="rc dev stack' + (any ? ' playable' : '') + '" data-dev="all" title="Indaba cards"><div class="art" style="background-image:url(' + ART + 'card-indaba.webp)"></div><div class="fb" style="font-size:24px">📜</div><div class="lab">INDABA</div><div class="cnt">' + my.cards.length + '</div></div>';
    $('hand').innerHTML = h; return;
  }
  ks.forEach(k => {
    const ok = k !== 'landmark' && T.p === v.me && !T.cardPlayed && !T.sub && v.phase === 'play' && (k === 'ranger' || T.rolled) && my.cards.some(c => c.k === k && (v.settings.cardsSameTurn || c.t !== T.n));
    h += '<div class="rc dev' + (ok ? ' playable' : '') + '" data-dev="' + k + '" title="' + E.CARDS[k].name + '"><div class="fb">' + DEV_ICON[k] + '</div><div class="art" style="background-image:url(' + ART + 'card-indaba.webp);opacity:.35"></div><div class="fb" style="font-size:26px">' + DEV_ICON[k] + '</div><div class="lab">' + E.CARDS[k].name.split(' ')[0] + '</div><div class="cnt">' + groups[k] + '</div></div>';
  });
  $('hand').innerHTML = h;
}
$('hand').addEventListener('click', e => {
  if (!view) return;
  const d = e.target.closest('[data-dev]'); if (d) { cardsSheet(view); return; }
  const r = e.target.closest('[data-rc]'); if (!r) return;
  const k = r.dataset.rc, my = view.players[view.me];
  if (tradeOpen) {
    if (my.res[k] - pickState.give[k] > 0) { pickState.give[k]++; pickState.get[k] = 0; renderGame(view); }
    return;
  }
  toast(RI[k].name + ': you have ' + my.res[k]);
});

function slotCards(r, side) {
  const out = [];
  RES.forEach(k => { for (let i = 0; i < (r[k] || 0); i++) out.push('<div class="sc" data-slot="' + side + ':' + k + '" style="background-image:url(&quot;' + CURL[k] + '&quot;)" title="' + RI[k].name + '"><div class="fb" style="z-index:-1">' + ic(k) + '</div></div>'); });
  return out.join('');
}
function renderPanel(v) {
  const T = v.turn || {}, o = T.offer, me = v.me, el = $('panel');
  if (v.phase !== 'play') { el.innerHTML = ''; return; }
  el.classList.remove('mine');
  if (o) {
    const from = v.players[T.p];
    if (T.p === me && !tradeOpen) { tradeOpen = true; pickState = { kind: 'trade', give: Object.assign(zero(), o.give), get: Object.assign(zero(), o.get) }; }
    if (T.p === me && false) {
      el.innerHTML = '<h4>Your offer<button class="x" id="ocancel" title="Cancel">✕</button></h4><div class="row small mut">You give</div><div class="slots">' + slotCards(o.give, 'x') + '</div><div class="row small mut">You get</div><div class="slots">' + slotCards(o.get, 'x') + '</div>' +
        '<div class="resp">' + v.players.map((p, i) => i === me ? '' : (o.resp[i] === 'yes' ? '<button class="btn grn" data-acc="' + i + '">✅ Trade with ' + esc(p.name) + '</button>' : '<span class="chip">' + esc(p.name) + ' ' + (o.resp[i] === 'no' ? '❌' : '⏳') + '</span>')).join('') + '</div>' +
        (v.players.every((p, i) => i === me || o.resp[i] === 'no') ? '<div class="nobit">Nobody bit. <button class="btn" id="ocancel">Try the bank instead</button></div>' : '');
    } else if (T.p !== me) {
      const r = o.resp[me];
      el.innerHTML = '<h4>' + esc(from.name) + ' wants to trade</h4><div class="row small mut">You get</div><div class="slots">' + slotCards(o.give, 'x') + '</div><div class="row small mut">You give</div><div class="slots">' + slotCards(o.get, 'x') + '</div>' +
        '<div class="prow">' + (r === 'yes' ? '<span class="chip">You accepted. Waiting for ' + esc(from.name) + '…</span>' : (E.canAfford(v.players[me].res, o.get) ? '<button class="btn grn" data-resp="1">Accept</button>' : '<button class="btn" disabled>Need ' + RES.filter(k => (o.get[k] || 0) > v.players[me].res[k]).map(k => ((o.get[k] || 0) - v.players[me].res[k]) + ' ' + ic(k)).join(' ') + '</button>')) + (r === 'no' ? '<span class="chip">You declined</span>' : '<button class="btn red" data-resp="0">Decline</button>') + '</div>';
      return;
    }
  }
  if (T.sub === 'nhimbe' && T.p === me) { el.innerHTML = '<h4>' + DZI.svg('nhimbe', 22) + ' Nhimbe work party</h4><div class="mut small" style="margin-bottom:8px">Tap glowing edges for ' + T.nhimbe + ' more free footpath' + (T.nhimbe > 1 ? 's' : '') + '.</div><div class="prow"><button class="btn" id="nhdone">Done</button></div>'; return; }
  if (!tradeOpen) { el.innerHTML = ''; return; }
  const ps = pickState, rates = E.tradeRates(v, me);
  const gk = RES.filter(k => ps.give[k]), wk = RES.filter(k => ps.get[k]);
  const gN = RES.reduce((a, k) => a + ps.give[k], 0), wN = RES.reduce((a, k) => a + ps.get[k], 0);
  const bankOK = gk.length === 1 && wk.length === 1 && ps.give[gk[0]] >= rates[gk[0]] * wN;
  let hint = '';
  if (gk.length === 1 && !bankOK) { const need = rates[gk[0]] * Math.max(1, wN) - ps.give[gk[0]]; const can = Math.floor(ps.give[gk[0]] / rates[gk[0]]); hint = !wN ? 'Now tap what you want above. The bank gives 1 for every ' + rates[gk[0]] + ' ' + ic(gk[0]) : need > 0 ? 'Add ' + need + ' more ' + ic(gk[0]) + ' to trade with the bank' : 'For ' + ps.give[gk[0]] + ' ' + ic(gk[0]) + ' the bank gives you ' + can + ' card' + (can > 1 ? 's' : '') + ': pick ' + (can - wN) + ' more above'; }
  else if (gk.length > 1) hint = 'The bank only takes one kind of card at a time';
  const mine = o && T.p === me, same = mine && RES.every(k => (o.give[k] || 0) === ps.give[k] && (o.get[k] || 0) === ps.get[k]);
  const replies = mine ? '<div class="resp">' + v.players.map((p, i) => i === me ? '' : (o.resp[i] === 'yes' ? '<button class="btn grn" data-acc="' + i + '">Trade with ' + esc(p.name) + '</button>' : '<span class="chip">' + esc(p.name) + ' ' + (o.resp[i] === 'no' ? '✕' : '…') + '</span>')).join('') + '</div>' +
    (v.players.every((p, i) => i === me || o.resp[i] === 'no') ? '<div class="nobit">Nobody bit. Change the cards below and send it again, or try the bank.</div>' : '') : '';
  el.classList.add('mine');
  el.innerHTML = '<h4>' + (mine ? 'Your offer is out' : 'Trade') + '<button class="x" id="tclose" title="Close">✕</button></h4>' + replies +
    '<div class="row small mut">You give: tap cards in your hand (tap here to take back)</div><div class="slots">' + (gN ? slotCards(ps.give, 'give') : '<span class="empty">Nothing yet</span>') + '</div>' +
    '<div class="row small mut">You want</div><div class="getrow">' + RES.map(k => '<button data-want="' + k + '" title="' + RI[k].name + '">' + ic(k) + '</button>').join('') + '</div>' +
    '<div class="slots">' + (wN ? slotCards(ps.get, 'get') : '<span class="empty">Tap above to choose</span>') + '</div>' +
    '<div class="prow"><button class="btn pri" id="sendoffer"' + (gN && wN && !same ? '' : ' disabled') + '>' + (mine ? (same ? 'Offer sent' : 'Send updated offer') : 'Offer to players') + '</button>' +
    '<button class="btn grn" id="banktrade"' + (bankOK ? '' : ' disabled') + ' title="Your rates: ' + RES.map(k => RI[k].name + ' ' + rates[k] + ':1').join(', ') + '">Bank ' + (gk.length === 1 ? rates[gk[0]] + ':1' : '') + '</button></div>' +
    (hint ? '<div class="small" style="margin-top:6px;color:#9a5a00;font-weight:700">' + hint + '</div>' : '') + '<div class="mut small" style="margin-top:6px">Bank rates: ' + RES.map(k => ic(k) + ' ' + rates[k] + ':1').join(' · ') + '</div>';
}
$('panel').addEventListener('click', e => {
  if (!view) return;
  const a = e.target.closest('[data-acc]'); if (a) { tradeOpen = false; pickState = null; return send({ t: 'acceptOffer', with: +a.dataset.acc }); }
  const r = e.target.closest('[data-resp]'); if (r) return send({ t: 'respond', accept: r.dataset.resp === '1' });
  if (e.target.closest('#ocancel')) return send({ t: 'cancelOffer' });
  if (e.target.closest('#tclose')) { const o = view.turn && view.turn.offer; tradeOpen = false; pickState = null; if (o && view.turn.p === view.me) send({ t: 'cancelOffer' }); renderGame(view); return; }
  if (e.target.closest('#nhdone')) { send({ t: 'nhimbeDone' }); return; }
  const w = e.target.closest('[data-want]'); if (w) { pickState.get[w.dataset.want]++; pickState.give[w.dataset.want] = 0; renderGame(view); return; }
  const s = e.target.closest('[data-slot]');
  if (s) { const [side, k] = s.dataset.slot.split(':'); if (side !== 'x' && pickState[side][k] > 0) { pickState[side][k]--; renderGame(view); } return; }
  if (e.target.closest('#sendoffer')) { send({ t: 'offer', give: Object.assign({}, pickState.give), get: Object.assign({}, pickState.get) }); return; }
  if (e.target.closest('#banktrade')) {
    const gk = RES.find(k => pickState.give[k]), wk = RES.find(k => pickState.get[k]), n = pickState.get[wk];
    send({ t: 'bank', give: gk, get: wk, n }); pickState = { kind: 'trade', give: zero(), get: zero() }; renderGame(view);
  }
});

function pieceIcon(k, col) {
  const id = 'ic' + k;
  const d = '<defs>' + pieceDefs(col, id) + '<linearGradient id="clay" x1="0" x2="1"><stop offset="0" stop-color="#f3dfb8"/><stop offset="1" stop-color="#9c7a4c"/></linearGradient><linearGradient id="granite" x1="0" x2="1"><stop offset="0" stop-color="#d8d2c6"/><stop offset="1" stop-color="#6e685f"/></linearGradient></defs>';
  if (k === 'path') return '<svg class="pc" viewBox="-20 -16 40 32">' + d + '<line x1="-14" y1="9" x2="14" y2="-7" stroke="#1b130c" stroke-width="10" stroke-linecap="round"/><line x1="-14" y1="9" x2="14" y2="-7" stroke="' + col + '" stroke-width="6.5" stroke-linecap="round"/><line x1="-14" y1="7.5" x2="14" y2="-8.5" stroke="#fff" stroke-opacity=".4" stroke-width="1.6" stroke-linecap="round"/></svg>';
  if (k === 'home') return '<svg class="pc" viewBox="-20 -26 40 40">' + d + rondavel(0, 0, id) + '</svg>';
  if (k === 'encl') return '<svg class="pc" viewBox="-26 -32 52 48">' + d + enclosure(0, 0, id) + '</svg>';
  return '';
}
const UIC = {
  trade: '<svg class="pc" viewBox="-20 -20 40 40"><rect x="-15" y="-13" width="14" height="19" rx="3" fill="#8fcf4c" stroke="#3a2a1a" stroke-width="1.6"/><rect x="1" y="-6" width="14" height="19" rx="3" fill="#f2be2c" stroke="#3a2a1a" stroke-width="1.6"/><path d="M-6 12 q-6 0 -6 -6 l-3 3 m3 -3 l3 3 M6 -12 q6 0 6 6 l3 -3 m-3 3 l-3 -3" fill="none" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  card: '<svg class="pc" viewBox="-20 -20 40 40"><rect x="-11" y="-16" width="22" height="32" rx="4" fill="#7a5bd6" stroke="#3a2a1a" stroke-width="1.6"/><rect x="-7.5" y="-12.5" width="15" height="25" rx="2.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/><text y="5" font-family="Fredoka" font-weight="700" font-size="15" text-anchor="middle" fill="#ffd84a">?</text></svg>',
  dice: '<svg class="pc" viewBox="-20 -20 40 40"><rect x="-16" y="-10" width="17" height="17" rx="4" fill="#fff" stroke="#3a2a1a" stroke-width="1.6" transform="rotate(-12 -8 -2)"/><rect x="0" y="-6" width="17" height="17" rx="4" fill="#fff" stroke="#3a2a1a" stroke-width="1.6" transform="rotate(10 8 2)"/><circle cx="-8" cy="-2" r="2" fill="#d62f2f"/><circle cx="5" cy="-1" r="1.6" fill="#3a2a1a"/><circle cx="12" cy="6" r="1.6" fill="#3a2a1a"/></svg>',
  next: '<svg class="pc" viewBox="-20 -20 40 40"><path d="M-14 -11 L0 0 L-14 11 Z M0 -11 L14 0 L0 11 Z" fill="#fff" stroke="#145c2e" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  wait: '<svg class="pc" viewBox="-20 -20 40 40"><path d="M-10 -15 H10 M-10 15 H10 M-8 -15 Q-8 -4 0 0 Q8 -4 8 -15 M-8 15 Q-8 4 0 0 Q8 4 8 15" fill="none" stroke="#3a2a1a" stroke-width="2.2" stroke-linecap="round"/><path d="M-5 11 Q0 6 5 11 Z" fill="#f2be2c"/></svg>',
  bank: '<svg viewBox="-20 -20 40 40" width="30" height="30"><path d="M-16 -6 L0 -16 L16 -6 Z" fill="#e8812e" stroke="#3a2a1a" stroke-width="1.6" stroke-linejoin="round"/><rect x="-14" y="-6" width="28" height="3" fill="#fffaf0" stroke="#3a2a1a" stroke-width="1.4"/><path d="M-11 -2 V10 M-4 -2 V10 M4 -2 V10 M11 -2 V10" stroke="#3a2a1a" stroke-width="3"/><path d="M-11 -2 V10 M-4 -2 V10 M4 -2 V10 M11 -2 V10" stroke="#fffaf0" stroke-width="1.4"/><rect x="-16" y="10" width="32" height="4" rx="1" fill="#fffaf0" stroke="#3a2a1a" stroke-width="1.4"/></svg>'
};
function costDots(c, have) { return '<div class="cost">' + RES.map(k => { const out = []; for (let j = 0; j < (c[k] || 0); j++) out.push('<b class="' + (have && have[k] > j ? 'ok' : 'no') + '">' + ic(k) + '</b>'); return out.join(''); }).join('') + '</div>'; }
function dieSVG(n, s) {
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n] || [];
  return '<svg width="' + s + '" height="' + s + '" viewBox="-12 -12 24 24"><rect x="-11" y="-9" width="22" height="22" rx="5" fill="#b89f78"/><rect x="-11" y="-11" width="22" height="21" rx="5" fill="#fbf5e8" stroke="#6b4e2a" stroke-width=".8"/>' + P.map(p => '<circle cx="' + p[0] * 5.5 + '" cy="' + (p[1] * 5.5 - .5) + '" r="2.1" fill="' + (n === 1 ? '#c21d1d' : '#2a1a0a') + '"/>').join('') + '</svg>';
}
function renderActions(v) {
  const me = v.me, my = v.players[me], T = v.turn || {};
  const myTurn = v.phase === 'play' && T.p === me && !T.sub;
  const can = c => my && my.res && E.canAfford(my.res, c);
  const lim = v.phase === 'play' && my ? E.limits(v) : null, used = lim ? E.piecesUsed(v, me) : null;
  const L = myTurn && T.rolled ? E.legal(v, me) : { path: [], home: [], encl: [] };
  const col = my ? colorHex(my.color) : '#888';
  const why = (cost, legal, left, label) => v.phase === 'play' && T.p === me && T.sub ? (T.sub === 'baboon' ? 'Move the baboons first' : T.sub === 'steal' ? 'Pick who to rob first' : T.sub === 'discard' ? 'Waiting for the raid to finish' : 'Finish your Indaba card first') : !myTurn ? 'Wait for your turn' : !T.rolled ? 'Roll the dice first' : cost && !can(cost) ? 'You need ' + RES.filter(k => (cost[k] || 0) > my.res[k]).map(k => ((cost[k] || 0) - my.res[k]) + ' more ' + RI[k].name).join(', ') : legal === 0 ? 'No spot to build a ' + label + ' yet' : left === 0 ? 'No ' + label + 's left' : '';
  const btn = (id, inner, title, ok, extra, reason) => '<button class="ab ' + (extra || '') + (ok ? ' can' : ' off') + (mode === id ? ' sel' : '') + '" data-act="' + id + '" title="' + title + '"' + (ok ? '' : ' data-why="' + esc(reason || '') + '"') + '>' + inner + '</button>';
  const dice = T.dice && T.rolled ? dieSVG(T.dice[0], 26) + dieSVG(T.dice[1], 26) : dieSVG(0, 26) + dieSVG(0, 26);
  if (v.phase === 'over') { $('actions').innerHTML = '<button class="btn pri" data-act="scores">🏆 Final scores</button>' + (v.isHost ? '<button class="btn grn" data-act="newgame">🔁 New game</button>' : ''); return; }
  let h = '';
  if (v.phase === 'setup') { $('actions').innerHTML = ''; const db0 = $('dicebox'); if (db0) db0.style.display = 'none'; return; }
  const left = k => lim ? Math.max(0, lim[k] - used[k]) : '';
  const badge = n => n === '' ? '' : '<b class="left">' + n + '</b>';
  h += btn('trade', UIC.trade + '<span class="ttl">Trade</span>', 'Trade with players or the bank', myTurn && T.rolled, tradeOpen ? 'sel' : '', why());
  h += btn('buy', UIC.card + '<span class="ttl">Indaba</span>' + costDots(E.COST.card, my && my.res) + badge(v.deck), 'Buy an Indaba card: cattle, maize, granite', myTurn && T.rolled && can(E.COST.card) && v.deck > 0, '', v.deck > 0 ? why(E.COST.card) : 'The Indaba deck is empty');
  h += btn('path', pieceIcon('path', col) + '<span class="ttl">Path</span>' + costDots(E.COST.path, my && my.res) + badge(left('path')), 'Footpath: timber, clay', myTurn && T.rolled && can(E.COST.path) && L.path.length && used.path < lim.path, '', why(E.COST.path, L.path.length, used && lim.path - used.path, 'footpath'));
  h += btn('home', pieceIcon('home', col) + '<span class="ttl">Home</span>' + costDots(E.COST.home, my && my.res) + badge(left('home')), 'Homestead (1 pt): timber, clay, cattle, maize', myTurn && T.rolled && can(E.COST.home) && L.home.length && used.home < lim.home, '', why(E.COST.home, L.home.length, used && lim.home - used.home, 'homestead'));
  h += btn('encl', pieceIcon('encl', col) + '<span class="ttl">Enclosure</span>' + costDots(E.COST.encl, my && my.res) + badge(left('encl')), 'Great Enclosure (2 pts): 2 maize, 3 granite', myTurn && T.rolled && can(E.COST.encl) && L.encl.length && used.encl < lim.encl, '', why(E.COST.encl, L.encl.length, used && lim.encl - used.encl, 'Great Enclosure'));
  if (v.settings.mod_falls && v.bridge == null && myTurn && T.rolled && can(E.COST.bridge)) h += btn('bridge', DZI.tile('falls', 0, 0, 1).replace(/^/, '<svg class="pc" viewBox="-20 -20 40 40">') + '</svg><span class="ttl">Bridge</span>' + costDots(E.COST.bridge, my && my.res), 'Falls Bridge (2 pts)', true);
  const rollable = myTurn && !T.rolled;
  h += btn('end', (rollable ? UIC.dice : myTurn ? UIC.next : UIC.wait) + '<span class="ttl">' + (rollable ? 'Roll' : myTurn ? 'End turn' : 'Waiting') + '</span>', rollable ? 'Roll the dice' : 'End your turn', myTurn, myTurn ? (rollable ? 'go' : 'end') : '', why());
  // dice live on the board, colonist-style: tap them to roll
  const db = $('dicebox');
  if (db && !db.classList.contains('rolling')) {
    db.innerHTML = '<div class="dpair">' + (T.dice && T.rolled ? dieSVG(T.dice[0], 54) + dieSVG(T.dice[1], 54) : dieSVG(T.dice ? T.dice[0] : 3, 54) + dieSVG(T.dice ? T.dice[1] : 4, 54)) + '</div>' + (rollable ? '<div class="dlab">Tap to roll</div>' : '');
    db.classList.toggle('go', rollable); db.classList.toggle('dim', !(T.rolled && T.dice) && !rollable);
    db.style.display = v.phase === 'play' ? '' : 'none';
  }
  $('actions').innerHTML = h;
}
$('actions').addEventListener('click', e => {
  const btn = e.target.closest('[data-act]'); if (!btn || btn.disabled || !view) return;
  if (btn.classList.contains('off')) { const w = btn.dataset.why; if (w) toast(w); shakeEl(btn); return; }
  const a = btn.dataset.act, v = view;
  if (a === 'roll') { document.querySelectorAll('#fx .banner.turn').forEach(b => b.remove()); send({ t: 'roll' }); }
  else if (a === 'end') { if (v.turn && !v.turn.rolled) { document.querySelectorAll('#fx .banner.turn').forEach(b => b.remove()); send({ t: 'roll' }); return; } mode = null; tradeOpen = false; send({ t: 'end' }); }
  else if (a === 'path' || a === 'home' || a === 'encl') { mode = mode === a ? null : a; tradeOpen = false; renderGame(v); }
  else if (a === 'buy') send({ t: 'buyCard' });
  else if (a === 'bridge') send({ t: 'build', k: 'bridge' });
  else if (a === 'trade') { if (tradeOpen) return; tradeOpen = true; mode = null; pickState = { kind: 'trade', give: zero(), get: zero() }; renderGame(v); }
  else if (a === 'scores') overSheet(v);
  else if (a === 'newgame') send({ t: 'newGame' });
});
document.addEventListener('keydown', e => {
  if (!view || view.phase !== 'play' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const map = { r: 'roll', e: 'end', p: 'path', h: 'home', c: 'encl', t: 'trade', b: 'buy', ' ': 'roll' };
  const a = map[e.key.toLowerCase()]; if (!a) return;
  const b = document.querySelector('[data-act="' + a + '"]'); if (b && !b.disabled && !b.classList.contains('off')) { e.preventDefault(); b.click(); }
  if (e.key === 'Escape') { mode = null; tradeOpen = false; renderGame(view); }
});
$('bmenu').innerHTML = DZI.svg('gear', 26); $('brules').innerHTML = DZI.svg('book', 26);
$('bmenu').addEventListener('click', () => view && menuSheet(view));
$('brules').addEventListener('click', () => openSheet('rules', '<div class="rules">' + RULES + '</div><button class="btn big" data-close>Close</button>'));
$('dicebox').addEventListener('click', () => { const v = view; if (!v || v.phase !== 'play') return; const T = v.turn; if (T.p === v.me && !T.rolled && !T.sub) { document.querySelectorAll('#fx .banner.turn').forEach(b => b.remove()); send({ t: 'roll' }); } });
$('sheetbox').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });


function costsSheet(v) {
  const row = (k, pts) => '<tr><td><b>' + E.BUILD_NAME[k] + '</b><div class="mut small">' + pts + '</div></td><td style="font-size:20px">' + RES.map(r => (E.COST[k][r] ? Array(E.COST[k][r]).fill(ic(r)).join('') : '')).join(' ') + '</td></tr>';
  const rates = v.phase === 'play' && v.me >= 0 ? E.tradeRates(v, v.me) : null;
  openSheet('costs', '<h2>What things cost</h2><table class="costs" style="width:100%">' + row('path', '0 points. Links your homesteads.') + row('home', '1 point. Must sit on your footpath.') + row('encl', '2 points. Replaces a homestead and collects double.') + row('card', 'A random Indaba card.') + (v.settings.mod_falls ? row('bridge', '2 points. Needs a building on the Falls. Only one exists.') : '') + '</table>' +
    (rates ? '<h3 style="margin-top:14px">Your bank rates</h3><div>' + RES.map(k => ic(k) + ' ' + rates[k] + ':1').join(' · ') + '</div>' : '') +
    '<button class="btn big" data-close>Close</button>');
}
function logSheet(v) {
  openSheet('log', '<h2>Game log</h2><div style="font-size:14px">' + (v.log || []).slice().reverse().map(l => '<div style="padding:5px 0;border-bottom:1px solid var(--line)">' + iconize(esc(l.text)) + '</div>').join('') + '</div><button class="btn big" data-close>Close</button>');
}
function menuSheet(v) {
  openSheet('menu', '<h2>Menu</h2>' +
    '<button class="btn big" data-m="sound">' + (SND.on ? '🔊 Sound on (tap to mute)' : '🔇 Sound off (tap to turn on)') + '</button><button class="btn big" data-m="costs">💰 Building costs</button><button class="btn big" data-m="log">📜 Game log</button><button class="btn big" data-m="rules">📖 Rules</button><button class="btn big" data-m="settings">⚙️ This game\'s rules & add-ons</button>' +
    (v.isHost && v.phase !== 'lobby' ? '<button class="btn big" data-m="lobby">🔁 End game, back to lobby</button>' : '') +
    '<button class="btn big red" data-m="leave">🚪 Leave game</button><button class="btn big" data-close>Close</button>' +
    '<p class="mut small" style="margin-top:12px">' + (v.isHost ? 'You are hosting. Keep this page open (and your screen on) so others stay connected. If you refresh, tap Rejoin and the game picks up where it was.' : 'If you lose connection, the game reconnects on its own. You can also refresh and tap Rejoin.') + '</p>');
}
$('sheetbox').addEventListener('click', e => {
  const m = e.target.closest('[data-m]'); if (!m || !view) return;
  const k = m.dataset.m;
  if (k === 'sound') { SND.toggle(); menuSheet(view); return; }
  if (k === 'costs') costsSheet(view);
  else if (k === 'log') logSheet(view);
  else if (k === 'rules') openSheet('rules', '<div class="rules">' + RULES + '</div><button class="btn big" data-close>Close</button>');
  else if (k === 'settings') {
    const S = view.settings;
    openSheet('settings', '<h2>This game</h2><div class="set">' + E.SETTING_INFO.map(si => '<div>' + si.label + '</div><div><b>' + (si.type === 'bool' ? (S[si.k] ? 'On' : 'Off') : si.type === 'sel' ? si.opts.find(o => o[0] === S[si.k])[1] : S[si.k]) + '</b></div>').join('') + '</div>' +
      '<h3 style="margin-top:14px">Add-ons</h3>' + E.MODULES.map(md => '<div>' + (S[md.k] ? '✅' : '⬜') + ' ' + md.name + '</div>').join('') + '<button class="btn big" data-close>Close</button>');
  }
  else if (k === 'lobby') { if (confirm('End this game for everyone and go back to the lobby?')) { send({ t: 'newGame' }); closeSheet(); } }
  else if (k === 'leave') { if (confirm(role === 'host' ? 'You are the host. Leaving ends the game for everyone. Leave?' : 'Leave this game?')) leaveRoom(); }
});

/* steppers for choosing cards */
let pickState = null;
function stepperHTML(have, sel, max) {
  return '<div class="stepper">' + RES.map(k => '<div class="c"><div class="i">' + ic(k) + '</div><div class="n">' + sel[k] + '</div>' + (have ? '<div class="have">have ' + have[k] + '</div>' : '') +
    '<div class="pm"><button data-pm="' + k + ':-1">−</button><button data-pm="' + k + ':1">+</button></div></div>').join('') + '</div>';
}
function zero() { return { timber: 0, clay: 0, cattle: 0, maize: 0, granite: 0 }; }
function cardsSheet(v) {
  const my = v.players[v.me], T = v.turn;
  if (!my.cards || !my.cards.length) { openSheet('cards', '<h2>Indaba cards</h2><p class="mut">You have no Indaba cards yet. Buy one for 🐄 🌽 🪨.</p><button class="btn big" data-close>Close</button>'); return; }
  const icons = { ranger: '🛡️', nhimbe: '🛤️', harvest: '🌾', marketday: '🧺', landmark: '🏛️' };
  openSheet('cards', '<h2>Your Indaba cards</h2>' + my.cards.map(c => {
    const fresh = c.t === T.n && !v.settings.cardsSameTurn;
    const ok = c.k !== 'landmark' && T.p === v.me && !T.cardPlayed && !T.sub && !fresh && (c.k === 'ranger' || T.rolled);
    return '<div class="cardl"><div class="ic">' + icons[c.k] + '</div><div class="t"><b>' + E.CARDS[c.k].name + (c.name ? ': ' + esc(c.name) : '') + '</b><div class="mut small">' + E.CARDS[c.k].text + (fresh && c.k !== 'landmark' ? ' (bought this turn)' : '') + '</div></div>' +
      (c.k !== 'landmark' ? '<button class="btn ' + (ok ? 'pri' : '') + '" data-play="' + c.k + '"' + (ok ? '' : ' disabled') + '>Play</button>' : '') + '</div>';
  }).join('') + (T.cardPlayed ? '<p class="mut small">You\'ve already played a card this turn.</p>' : '') + '<button class="btn big" data-close>Close</button>');
}
$('sheetbox').addEventListener('click', e => { const p = e.target.closest('[data-play]'); if (p && !p.disabled) { closeSheet(); send({ t: 'play', k: p.dataset.play }); } });

let tradeTab = 'players';
function tradeSheet(v) {
  if (!pickState || pickState.kind !== 'trade') pickState = { kind: 'trade', give: zero(), get: zero(), bgive: null, bget: null };
  const my = v.players[v.me], rates = E.tradeRates(v, v.me), ps = pickState;
  let h = '<h2>Trade</h2><div class="tabs"><button data-tab="players" class="' + (tradeTab === 'players' ? 'sel' : '') + '">With players</button><button data-tab="bank" class="' + (tradeTab === 'bank' ? 'sel' : '') + '">With the bank</button></div>';
  if (tradeTab === 'players') {
    h += '<div class="mut small">You give</div><div data-side="give">' + stepperHTML(my.res, ps.give) + '</div><div class="mut small">You want</div><div data-side="get">' + stepperHTML(null, ps.get) + '</div>' +
      '<button class="btn big pri" id="sendoffer">Offer to everyone</button>';
  } else {
    h += '<div class="mut small">Give (your rate shown)</div><div class="pick">' + RES.map(k => '<button data-bg="' + k + '" class="' + (ps.bgive === k ? 'sel' : '') + '"' + (my.res[k] < rates[k] ? ' disabled style="opacity:.35"' : '') + '><span class="i">' + ic(k) + '</span>' + rates[k] + ' for 1</button>').join('') + '</div>' +
      '<div class="mut small">Get</div><div class="pick">' + RES.map(k => '<button data-bt="' + k + '" class="' + (ps.bget === k ? 'sel' : '') + '"><span class="i">' + ic(k) + '</span>' + RI[k].name + '</button>').join('') + '</div>' +
      '<button class="btn big pri" id="banktrade"' + (ps.bgive && ps.bget && ps.bgive !== ps.bget ? '' : ' disabled') + '>' + (ps.bgive && ps.bget ? 'Trade ' + rates[ps.bgive] + ' ' + ic(ps.bgive) + ' for 1 ' + ic(ps.bget) : 'Pick what to give and get') + '</button>';
  }
  h += '<button class="btn big" data-close>Close</button>';
  openSheet('trade', h);
}
function discardSheet(v) {
  const n = v.turn.discard[v.me], my = v.players[v.me];
  if (!pickState || pickState.kind !== 'discard') pickState = { kind: 'discard', sel: zero() };
  const sel = pickState.sel, chosen = RES.reduce((a, k) => a + sel[k], 0);
  openSheet('discard', '<h2>🐒 The baboons raid!</h2><p>You hold more than ' + v.settings.discardLimit + ' cards. Choose ' + n + ' to give up.</p>' + '<div data-side="sel">' + stepperHTML(my.res, sel) + '</div>' +
    '<button class="btn big pri" id="dodiscard"' + (chosen === n ? '' : ' disabled') + '>Give up ' + chosen + ' of ' + n + '</button>');
}
function harvestSheet(v) {
  if (!pickState || pickState.kind !== 'harvest') pickState = { kind: 'harvest', sel: zero() };
  const sel = pickState.sel, chosen = RES.reduce((a, k) => a + sel[k], 0);
  openSheet('harvest', '<h2>🌾 Good harvest</h2><p>Take any 2 cards from the bank.</p><div data-side="sel">' + stepperHTML(null, sel) + '</div><button class="btn big pri" id="doharvest"' + (chosen === 2 ? '' : ' disabled') + '>Take them</button>');
}
function marketSheet(v) {
  openSheet('marketday', '<h2>🧺 Market day</h2><p>Name a resource. Every other player hands you all of theirs.</p><div class="pick">' + RES.map(k => '<button data-md="' + k + '"><span class="i">' + ic(k) + '</span>' + RI[k].name + '</button>').join('') + '</div>');
}
function avatar(p, size) { const col = colorHex(p.color); return '<div class="ava" style="width:' + size + 'px;height:' + size + 'px;font-size:' + (size * .45) + 'px;background:linear-gradient(' + shade(col, .25) + ',' + shade(col, -.3) + ')">' + initials(p.name) + '</div>'; }
function stealSheet(v) {
  openSheet('steal', '<h2>🐒 Who do the baboons rob?</h2><p class="mut">You take one random card from them.</p><div class="victims">' + v.turn.stealFrom.map(i => { const p = v.players[i]; return '<button class="victim" data-steal="' + i + '">' + avatar(p, 54) + '<b>' + esc(p.name) + '</b><span class="backs">' + Array(Math.min(p.nres, 8)).fill('<i></i>').join('') + '</span><span class="mut small">' + p.nres + ' cards · ' + p.vp + ' pts</span></button>'; }).join('') + '</div>');
}
function overSheet(v) {
  const order = v.players.map((p, i) => i).sort((a, b) => v.players[b].vp - v.players[a].vp);
  const hist = v.rollHist || {}, maxH = Math.max(1, ...Object.values(hist));
  const bars = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => '<div class="hb"><div class="hbar' + (n === 7 ? ' seven' : '') + '" style="height:' + Math.round((hist[n] || 0) / maxH * 70) + 'px"></div><span>' + n + '</span><em>' + (hist[n] || 0) + '</em></div>').join('');
  openSheet('over', '<div class="over"><div class="trophy">' + DZI.svg('trophy', 96) + '</div><h2>' + esc(v.players[v.winner].name) + ' wins!</h2></div>' +
    order.map((i, rank) => { const p = v.players[i], st = p.stats || {}; const lm = (p.cards || []).filter(c => c.k === 'landmark');
      return '<div class="cardl"><span style="font-family:Fredoka;font-size:18px;width:20px">' + (rank + 1) + '</span>' + avatar(p, 38) + '<div class="t"><b>' + esc(p.name) + '</b><div class="mut small">Collected ' + (st.got || 0) + ' · Stole ' + (st.stolen || 0) + ' · Lost ' + (st.lost || 0) + ' · Trades ' + (st.trades || 0) + (lm.length ? ' · Landmarks: ' + lm.map(c => esc(c.name)).join(', ') : '') + '</div></div><div style="font-family:Fredoka;font-size:26px;color:var(--gold)">' + p.vp + '</div></div>'; }).join('') +
    '<h3 style="margin-top:14px">Dice rolls this game</h3><div class="hist">' + bars + '</div>' +
    (v.isHost ? '<button class="btn big pri" data-m="lobby2">Play again</button>' : '<p class="mut" style="text-align:center">The host can start a new game.</p>') + '<button class="btn big" data-close>Close</button>');
}
$('sheetbox').addEventListener('click', e => {
  const v = view; if (!v) return;
  const t = e.target.closest('[data-tab]'); if (t) { tradeTab = t.dataset.tab; tradeSheet(v); return; }
  const pm = e.target.closest('[data-pm]');
  if (pm && pickState) {
    const [k, d] = pm.dataset.pm.split(':'), side = pm.closest('[data-side]').dataset.side, obj = pickState[side];
    obj[k] = Math.max(0, obj[k] + Number(d));
    const my = v.players[v.me];
    if ((side === 'give' || (side === 'sel' && pickState.kind === 'discard')) && obj[k] > my.res[k]) obj[k] = my.res[k];
    if (side === 'give' && obj[k] > 0) pickState.get[k] = 0;
    if (side === 'get' && obj[k] > 0) pickState.give[k] = 0;
    if (pickState.kind === 'trade') tradeSheet(v); else if (pickState.kind === 'discard') discardSheet(v); else harvestSheet(v);
    return;
  }
  const bg = e.target.closest('[data-bg]'); if (bg) { pickState.bgive = bg.dataset.bg; tradeSheet(v); return; }
  const bt = e.target.closest('[data-bt]'); if (bt) { pickState.bget = bt.dataset.bt; tradeSheet(v); return; }
  if (e.target.id === 'banktrade') { send({ t: 'bank', give: pickState.bgive, get: pickState.bget }); return; }
  if (e.target.id === 'sendoffer') { send({ t: 'offer', give: pickState.give, get: pickState.get }); pickState = null; closeSheet(); return; }
  if (e.target.id === 'dodiscard') { send({ t: 'discard', res: pickState.sel }); pickState = null; closeSheet(); return; }
  if (e.target.id === 'doharvest') { send({ t: 'harvest', res: pickState.sel }); pickState = null; closeSheet(); return; }
  const md = e.target.closest('[data-md]'); if (md) { send({ t: 'marketday', res: md.dataset.md }); closeSheet(); return; }
  const st = e.target.closest('[data-steal]'); if (st) { send({ t: 'steal', p: +st.dataset.steal }); closeSheet(); return; }
  const l2 = e.target.closest('[data-m="lobby2"]'); if (l2) { send({ t: 'newGame' }); closeSheet(); }
});

let overShown = null;
function autoSheets(v) {
  const T = v.turn || {}, me = v.me;
  if (v.phase === 'over') { if (overShown !== v.code + v.seq) { overShown = v.code + v.seq; overSheet(v); } return; }
  if (v.phase !== 'play') { if (['discard', 'steal', 'harvest', 'marketday'].includes(sheetKind)) closeSheet(); return; }
  if (T.sub === 'discard' && T.discard && T.discard[me] != null) { const wait = sheetKind === 'discard' ? 0 : diceBusyUntil + 1300 - Date.now(); if (wait > 0) { clearTimeout(autoSheets.t); autoSheets.t = setTimeout(() => view && autoSheets(view), wait + 50); } else discardSheet(v); return; }
  if (T.p === me && T.sub === 'steal') { const wait = Math.max(diceBusyUntil - Date.now(), bannerBusy ? 600 : 0); if (wait > 0) { clearTimeout(autoSheets.t); autoSheets.t = setTimeout(() => view === v && autoSheets(v), wait + 50); } else stealSheet(v); return; }
  if (T.p === me && T.sub === 'harvest') { harvestSheet(v); return; }
  if (T.p === me && T.sub === 'marketday') { if (sheetKind !== 'marketday') marketSheet(v); return; }
  if (['discard', 'steal', 'harvest', 'marketday'].includes(sheetKind)) { closeSheet(); pickState = null; }
  if (sheetKind === 'trade' && (T.p !== me || !T.rolled)) closeSheet();
  if (sheetKind === 'trade') tradeSheet(v);
  if (sheetKind === 'cards') cardsSheet(v);
}

/* timer chip */
setInterval(() => {
  const v = view, el = $('gtimer');
  if (!v || !v.turn || !v.turn.deadline || v.phase !== 'play') { el.style.display = 'none'; return; }
  const sec = Math.max(0, Math.round((v.turn.deadline - Date.now()) / 1000));
  el.style.display = ''; el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  el.style.color = sec < 15 ? '#ff7b7b' : '';
}, 500);

/* ---------- sound (synthesised, no files) ---------- */
const SND = (() => {
  let ctx = null, on = store.get('sound', true), noiseBuf = null;
  const init = () => {
    if (ctx) return ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }, { passive: true }));
  const tone = (f, t0, dur, type, vol, f2) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || .2, t0 + .01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + .05);
  };
  const noise = (t0, dur, freq, vol, q) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1.5;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t0); s.stop(t0 + dur + .02);
  };
  const fx = {
    dice() { const t = ctx.currentTime; for (let i = 0; i < 7; i++) noise(t + i * .07 + Math.random() * .04, .05, 2500 + Math.random() * 1500, .35, 3); noise(t + .62, .12, 900, .5, 1); },
    card() { noise(ctx.currentTime, .09, 3800, .18, .8); },
    coin() { const t = ctx.currentTime; tone(1568, t, .25, 'sine', .08); tone(2093, t + .06, .3, 'sine', .07); },
    build() { const t = ctx.currentTime; tone(180, t, .22, 'sine', .35, 55); noise(t, .1, 400, .3, 1); },
    chime() { const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .09, .5, 'triangle', .1)); },
    blip() { tone(880, ctx.currentTime, .12, 'triangle', .07); },
    baboon() { const t = ctx.currentTime; tone(520, t, .14, 'sawtooth', .06, 1100); tone(900, t + .14, .18, 'sawtooth', .05, 480); tone(600, t + .34, .12, 'sawtooth', .04, 1000); },
    bad() { const t = ctx.currentTime; tone(392, t, .2, 'triangle', .12); tone(294, t + .18, .35, 'triangle', .12); },
    offer() { const t = ctx.currentTime; tone(660, t, .12, 'sine', .1); tone(990, t + .1, .2, 'sine', .1); },
    fanfare() { const t = ctx.currentTime; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .14, i === 5 ? .9 : .25, 'triangle', .14)); }
  };
  return {
    play(k) { if (!on || !init() || ctx.state !== 'running') return; try { fx[k](); } catch (e) {} },
    get on() { return on; }, toggle() { on = !on; store.set('sound', on); return on; }
  };
})();

/* ---------- visual effects ---------- */
const FXL = document.createElement('div'); FXL.id = 'fx'; document.body.appendChild(FXL);
function svgScreen(x, y) {
  const svg = $('board'), m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
  const p = svg.createSVGPoint(); p.x = x; p.y = y; const r = p.matrixTransform(m); return { x: r.x, y: r.y };
}
function hexScreen(v, hi) { const h = v.board.hexes[hi], c = E.hexCenter(h.q, h.r), q = P(c.x, c.y); return svgScreen(q[0], q[1]); }
function vertScreen(v, vid) { try { const t = E.topology(v.board.hexes); const q = P(t.vertices[vid].x, t.vertices[vid].y); return svgScreen(q[0], q[1] - 30); } catch (e) { return null; } }
function bankSpot() { const c = elCenter($('gbank')); if (c) return c; const r = $('bw').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 20 }; }
function elCenter(el) { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width) return null; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function playerSpot(v, i, k) {
  if (i === v.me && k) { const c = elCenter(document.querySelector('.hand [data-rc="' + k + '"]')); if (c) return c; }
  return elCenter(document.querySelectorAll('#players .pl .sc2')[i * 2]) || elCenter(document.querySelectorAll('#players .pl .ava')[i]) || { x: innerWidth / 2, y: 40 };
}
function flyCard(from, to, k, opts) {
  opts = opts || {};
  const el = document.createElement('div');
  el.className = 'flycard' + (opts.back ? ' back' : '');
  if (!opts.back && k) el.style.backgroundImage = 'url("' + CURL[k] + '")';
  if (opts.html) el.innerHTML = opts.html;
  FXL.appendChild(el);
  const midx = (from.x + to.x) / 2, midy = Math.min(from.y, to.y) - 30 - Math.random() * 20;
  const W = 17, H = 23;
  const a = el.animate([
    { transform: 'translate(' + (from.x - W) + 'px,' + (from.y - H) + 'px) scale(.3) rotate(-20deg)', opacity: 0 },
    { transform: 'translate(' + (from.x - W) + 'px,' + (from.y - H - 8) + 'px) scale(1.15) rotate(-6deg)', opacity: 1, offset: .2 },
    { transform: 'translate(' + (midx - W) + 'px,' + (midy - H) + 'px) scale(1) rotate(4deg)', opacity: 1, offset: .6 },
    { transform: 'translate(' + (to.x - W) + 'px,' + (to.y - H) + 'px) scale(.9) rotate(0deg)', opacity: 1 }
  ], { duration: opts.dur || 700, delay: opts.delay || 0, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' });
  a.onfinish = () => { el.remove(); if (opts.done) opts.done(); };
}
function floatText(at, text, cls) {
  const el = document.createElement('div'); el.className = 'floattxt ' + (cls || ''); el.innerHTML = text; FXL.appendChild(el);
  el.style.left = at.x + 'px'; el.style.top = at.y + 'px';
  el.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-170%) scale(1)', opacity: 0 }], { duration: 1300, easing: 'ease-out' }).onfinish = () => el.remove();
}
const bannerQ = []; let bannerBusy = false;
function curTurnKey() { const v = view; if (!v || !v.turn) return ''; return v.phase + ':' + (v.phase === 'setup' ? v.setup.i : v.turn.n); }
function banner(html, cls, ms) {
  if (cls === 'turn' && bannerQ.some(b => b.cls === 'turn')) return;
  bannerQ.push({ html, cls, ms: Math.min(ms || 1500, 1800), key: curTurnKey() }); if (bannerQ.length > 3) bannerQ.shift();
  if (!bannerBusy) nextBanner();
}
function nextBanner() {
  let b = bannerQ.shift();
  while (b && b.key !== curTurnKey() && b.cls !== 'gold') b = bannerQ.shift();
  if (!b) { bannerBusy = false; return; }
  bannerBusy = true;
  const wait = Math.max(0, diceBusyUntil - Date.now() - 500);
  setTimeout(() => {
    const el = document.createElement('div'); el.className = 'banner ' + (b.cls || ''); el.innerHTML = iconize(b.html, 30); FXL.appendChild(el);
    el.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.06)', opacity: 1, offset: .15 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-50%) scale(.95)', opacity: 0 }], { duration: b.ms, easing: 'ease-out' }).onfinish = () => { el.remove(); nextBanner(); };
  }, b.cls === 'raid' ? 0 : wait);
}
function bump(el) { if (!el) return; el.animate([{ transform: 'translateY(0) scale(1)', boxShadow: '0 0 0 0 #ffd84a00' }, { transform: 'translateY(-10px) scale(1.12)', boxShadow: '0 0 0 4px #ffd84acc', offset: .45 }, { transform: 'translateY(0) scale(1)', boxShadow: '0 0 0 0 #ffd84a00' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' }); }
function shakeEl(el) { if (el) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 380 }); }
function puff(at) { for (let i = 0; i < 8; i++) { const el = document.createElement('div'); el.className = 'puff'; el.style.left = at.x + 'px'; el.style.top = (at.y + 18) + 'px'; FXL.appendChild(el); const ang = i / 8 * Math.PI * 2; el.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .9 }, { transform: 'translate(calc(-50% + ' + Math.cos(ang) * 34 + 'px),calc(-50% + ' + Math.sin(ang) * 14 + 'px)) scale(1.3)', opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => el.remove(); } }
function dimBoard(ms) { const el = document.createElement('div'); el.className = 'dimfx'; const r = $('bw').getBoundingClientRect(); Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); FXL.appendChild(el); el.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: ms }).onfinish = () => el.remove(); }
function flash(color) { const el = document.createElement('div'); el.className = 'flash'; el.style.boxShadow = 'inset 0 0 140px 30px ' + color; FXL.appendChild(el); el.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }], { duration: 1100 }).onfinish = () => el.remove(); }

// big tumbling dice in the middle of the board
let diceBusyUntil = 0;
function diceRoll(v, d, done) {
  // the dice tumble right where they live on the board, then the total pops up above them
  const db = $('dicebox'), pair = db && db.querySelector('.dpair');
  const sum = d[0] + d[1];
  SND.play('dice');
  diceBusyUntil = Date.now() + 1500;
  if (!pair || !db.offsetWidth) { setTimeout(() => done && done(), 300); return; }
  db.classList.add('rolling'); db.classList.remove('go', 'dim');
  const lab = db.querySelector('.dlab'); if (lab) lab.remove();
  const dice = pair.children;
  let n = 0; const iv = setInterval(() => { pair.innerHTML = dieSVG(1 + Math.floor(Math.random() * 6), 54) + dieSVG(1 + Math.floor(Math.random() * 6), 54); if (++n > 7) clearInterval(iv); }, 80);
  pair.animate([
    { transform: 'translateY(0) rotate(0) scale(1)' },
    { transform: 'translateY(-46px) rotate(-14deg) scale(1.18)', offset: .3 },
    { transform: 'translateY(0) rotate(8deg) scale(1)', offset: .6 },
    { transform: 'translateY(-12px) rotate(-3deg) scale(1.04)', offset: .78 },
    { transform: 'translateY(0) rotate(0) scale(1)' }
  ], { duration: 760, easing: 'cubic-bezier(.3,.7,.4,1)' });
  setTimeout(() => {
    clearInterval(iv);
    pair.innerHTML = dieSVG(d[0], 54) + dieSVG(d[1], 54);
    db.classList.remove('rolling'); db.classList.toggle('seven', sum === 7);
    SND.play('build');
    $('board').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(3px)' }, { transform: 'translateY(-1px)' }, { transform: 'translateY(0)' }], { duration: 170 });
    const c = elCenter(pair), tot = document.createElement('div');
    tot.className = 'dicetot' + (sum === 7 ? ' seven' : ''); tot.textContent = sum; FXL.appendChild(tot);
    tot.style.left = c.x + 'px'; tot.style.top = (c.y - 70) + 'px';
    tot.animate([{ transform: 'translate(-50%,20px) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-4px) scale(1.25)', opacity: 1, offset: .5 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' });
    setTimeout(() => tot.animate([{ opacity: 1, transform: 'translate(-50%,0) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-24px) scale(.9)' }], { duration: 350, fill: 'forwards' }).onfinish = () => tot.remove(), 1100);
    if (done) done();
  }, 770);
}

function skipFx() { return store.get('nofx') === true || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
const freshDrawn = {};
let glowUntil = 0, glowNum = null, freshPieces = {}, babAnimUntil = 0, handHold = null;
function runFx(prev, v) {
  if (!prev || !v || v.phase === 'lobby' || prev.code !== v.code || !prev.board || !v.board) return;
  if (prev.phase === 'lobby') return;
  const T = v.turn || {}, PT = prev.turn || {}, me = v.me;
  // dice
  if (T.rollSeq && T.rollSeq !== PT.rollSeq && T.dice) {
    const d = T.dice, sum = d[0] + d[1], gains = (T.gains || []).slice();
    diceRoll(v, d, () => {
      if (sum === 7) {
        flash('#c21d1d'); SND.play('baboon'); dimBoard(700);
        banner(DZI.svg('baboon', 64) + '<div><b>Baboons raid!</b><span>Rolled a 7</span></div>', 'raid', 1200);
        return;
      }
      glowNum = sum; glowUntil = Date.now() + 1700; if (view && view.board) renderBoard(view);
      setTimeout(() => { glowUntil = 0; if (view && view.board) renderBoard(view); }, 1750);
      if (!gains.length) { floatText(elCenter($('bw')) || { x: innerWidth / 2, y: innerHeight / 2 }, 'No harvest this time', 'dim'); return; }
      let mine = {};
      const mineAll = gains.filter(g => g.p === me);
      if (mineAll.length && prev.players[me] && prev.players[me].res) { handHold = Object.assign({}, view.players[me].res); mineAll.forEach(g => { handHold[g.k] -= g.n; }); renderHand(view); setTimeout(() => { handHold = null; if (view) renderHand(view); }, 3500); }
      gains.forEach((g, gi) => {
        for (let j = 0; j < g.n; j++) {
          const from = hexScreen(view, g.h), to = playerSpot(view, g.p, g.k), delay = 80 + (gi * 2 + j) * 80;
          flyCard(from, to, g.k, { delay, done: () => { SND.play('card'); if (g.p === me) { if (handHold) { handHold[g.k]++; renderHand(view); } const el = document.querySelector('.hand [data-rc="' + g.k + '"]'); bump(el); const c = elCenter(el); if (c) floatText({ x: c.x, y: c.y - 40 }, '+1', 'gain'); } else bump(document.querySelectorAll('#players .pl .vpb')[g.p] && document.querySelectorAll('#players .pl .ava')[g.p]); } });
        }
        if (g.p === me) mine[g.k] = (mine[g.k] || 0) + g.n;
      });
    });
  }
  // baboons on the move
  if (v.board.baboon !== prev.board.baboon && prev.board.baboon >= 0) {
    const a = hexScreen(prev, prev.board.baboon), b = hexScreen(v, v.board.baboon);
    babAnimUntil = Date.now() + 1050;
    const el = document.createElement('div'); el.className = 'babfly'; el.innerHTML = DZI.svg('baboon', 64); FXL.appendChild(el);
    const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 110;
    el.animate([{ transform: 'translate(' + (a.x - 32) + 'px,' + (a.y - 32) + 'px) rotate(0) scale(1)' }, { transform: 'translate(' + (a.x - 32) + 'px,' + (a.y - 32) + 'px) rotate(-8deg) scale(1)', offset: .08 }, { transform: 'translate(' + (a.x - 32) + 'px,' + (a.y - 32) + 'px) rotate(8deg) scale(1)', offset: .16 }, { transform: 'translate(' + (mx - 32) + 'px,' + (my - 32) + 'px) scale(1.45) rotate(-12deg)', offset: .55 }, { transform: 'translate(' + (b.x - 32) + 'px,' + (b.y - 32) + 'px) scale(1.1,.8)', offset: .88 }, { transform: 'translate(' + (b.x - 32) + 'px,' + (b.y - 34) + 'px) scale(.95,1.1)', offset: .95 }, { transform: 'translate(' + (b.x - 32) + 'px,' + (b.y - 32) + 'px) scale(1)' }], { duration: 1000, easing: 'ease-in-out' }).onfinish = () => { el.remove(); babAnimUntil = 0; if (view && view.board) renderBoard(view); SND.play('build'); puff(b); };
    SND.play('baboon');
    setTimeout(() => { if (view && view.board) renderBoard(view); }, 10);
  }
  // steals
  const ls = T.lastSteal;
  if (ls && (!PT.lastSteal || PT.lastSteal.i !== ls.i)) {
    if (ls.from === me && ls.k && view.players[me].res) { handHold = Object.assign({}, view.players[me].res); handHold[ls.k]++; renderHand(view); }
    setTimeout(() => {
      const from = playerSpot(view, ls.from, ls.from === me ? ls.k : null), to = playerSpot(view, ls.by, ls.by === me ? ls.k : null);
      if (ls.from === me) { handHold = null; renderHand(view); }
      flyCard(from, to, ls.k, { back: !ls.k, dur: 1000, done: () => { SND.play('card'); if (ls.by === me) bump(document.querySelector('.hand [data-rc="' + ls.k + '"]')); } });
      if (ls.from === me) { SND.play('bad'); shakeEl($('hand')); banner('<div><b>' + esc(view.players[ls.by].name) + ' stole your ' + RI[ls.k].name + '!</b></div>', 'bad', 1600); }
      else if (ls.by === me) banner('<div><b>You stole ' + ic(ls.k) + ' ' + RI[ls.k].name + '</b><span>from ' + esc(view.players[ls.from].name) + '</span></div>', 'good', 1500);
    }, Math.max(350, babAnimUntil - Date.now() + 300));
  }
  // new pieces drop in
  const payBank = (p, cost) => { if (v.phase !== 'play') return; const to = bankSpot(); let i = 0; RES.forEach(k => { for (let j = 0; j < (cost[k] || 0); j++) flyCard(playerSpot(v, p, p === me ? k : null), to, k, { dur: 600, delay: i++ * 60 }); }); };
  Object.keys(v.buildings || {}).forEach(k => { const a = v.buildings[k], b = (prev.buildings || {})[k]; if (!b || b.k !== a.k) { freshPieces['v' + k] = Date.now() + (v.phase === 'play' ? 350 : 0); payBank(a.p, a.k === 'encl' ? E.COST.encl : E.COST.home); setTimeout(() => view && view.board && renderBoard(view), 370); setTimeout(() => { SND.play('build'); const q = vertScreen(v, k); if (q) floatText(q, '+1', 'gain'); }, v.phase === 'play' ? 700 : 300); if (a.k === 'encl') setTimeout(() => SND.play('chime'), 900); } });
  Object.keys(v.paths || {}).forEach(k => { if ((prev.paths || {})[k] == null) { freshPieces['e' + k] = Date.now(); if (!(T.sub === 'nhimbe' || PT.sub === 'nhimbe')) payBank(v.paths[k], E.COST.path); SND.play('build'); } });
  // turn changes
  const turnMine = (v.phase === 'play' && T.p === me) || (v.phase === 'setup' && v.setup.order[v.setup.i] === me);
  const prevKey = prev.phase + (prev.phase === 'setup' ? prev.setup.i : PT.n), key = v.phase + (v.phase === 'setup' ? v.setup.i : T.n);
  if (key !== prevKey && v.phase !== 'over') {
    if (prev.phase === 'setup' && v.phase === 'play') banner('<div><b>Let the game begin!</b><span>' + esc(v.players[T.p].name) + ' rolls first</span></div>', 'turn', 1500);
    else if (turnMine) { SND.play('chime'); if (v.phase === 'play') banner('<div><b>Your turn</b><span>Tap the dice to roll</span></div>', 'turn', 1100); }
    else if (v.phase === 'play') SND.play('blip');
  }
  // awards
  const aw = (a, b, name, icon) => { if (a !== b && a != null) { SND.play('fanfare'); banner('<div><b>' + icon + ' ' + name + '</b><span>' + esc(v.players[a].name) + ' takes +2 points</span></div>', 'gold', 1400); } };
  if (v.awards && prev.awards) { aw(v.awards.route, prev.awards.route, 'Longest Trade Route', '🛤️'); aw(v.awards.rangers, prev.awards.rangers, 'Strongest Rangers', '🛡️'); }
  if (v.bridge != null && prev.bridge == null) { SND.play('fanfare'); banner('<div><b>🌉 Falls Bridge built</b><span>' + esc(v.players[v.bridge].name) + ' +2 points</span></div>', 'gold', 1400); }
  // Indaba cards bought
  v.players.forEach((p, i) => { const q = prev.players[i]; if (q && p.ncards > q.ncards && !(i === T.p && T.cardPlayed && !PT.cardPlayed)) { const from = bankSpot(); flyCard(from, i === me ? (elCenter(document.querySelector('.hand [data-dev]')) || playerSpot(v, i)) : playerSpot(v, i), null, { back: true, dur: 800, done: () => SND.play('card') }); } });
  // a card was played
  if (T.cardPlayed && !PT.cardPlayed && v.phase === 'play') { const last = (v.log || [])[v.log.length - 1]; const m = last && /played (.+)\.$/.exec(last.text); if (m) banner('<div><b>' + esc(m[1]) + '</b><span>played by ' + esc(v.players[T.p].name) + '</span></div>', 'card', 1500); SND.play('chime'); }
  // trade offers
  if (T.offer && (!PT.offer || PT.offer.id !== T.offer.id) && T.p !== me) SND.play('offer');
  if (PT.offer && !T.offer && (v.log || []).length && /^🤝/.test(v.log[v.log.length - 1].text)) { SND.play('coin'); banner('<div><b>🤝 Trade done</b><span>' + iconize(esc(v.log[v.log.length - 1].text.replace(/^🤝 /, ''))) + '</span></div>', 'card', 1600); }
  // discards
  if (T.sub === 'discard' && PT.sub !== 'discard') SND.play('bad');
  // season / market news at a new round
  if (v.season && v.round !== prev.round && v.season !== 'normal') setTimeout(() => banner('<div><b>🌦️ ' + E.SEASONS[v.season].name + '</b><span>' + E.SEASONS[v.season].text + '</span></div>', 'card', 2400), 1500);
  // someone is close to winning
  v.players.forEach((p, i) => { const q = prev.players[i]; const th = v.settings.vpToWin - 2; if (q && p.vp >= th && q.vp < th && v.phase === 'play') { SND.play('bad'); banner('<div><b>' + (i === me ? 'You are' : esc(p.name) + ' is') + ' ' + (v.settings.vpToWin - p.vp) + ' from victory!</b><span>' + (i === me ? 'Everyone will be gunning for you' : 'Time to slow them down') + '</span></div>', 'bad', 2000); } });
  // game over
  if (v.phase === 'over' && prev.phase !== 'over') { SND.play('fanfare'); confetti(); }
}
function confetti() {
  const cols = ['#1e9a4a', '#f0b400', '#d62f2f', '#111', '#fff'];
  for (let i = 0; i < 120; i++) {
    const el = document.createElement('div'); el.className = 'conf'; el.style.background = cols[i % cols.length]; el.style.left = (Math.random() * 100) + 'vw'; FXL.appendChild(el);
    el.animate([{ transform: 'translateY(-20px) rotate(0)', opacity: 1 }, { transform: 'translate(' + (Math.random() * 160 - 80) + 'px,' + (innerHeight + 40) + 'px) rotate(' + (Math.random() * 900) + 'deg)', opacity: .9 }], { duration: 2200 + Math.random() * 1800, delay: Math.random() * 600, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => el.remove();
  }
}

/* ---------- render ---------- */
var holdUntil = 0, holdT = null;
function render(v) {
  const prev = view;
  view = v;
  if (v.me < 0 && v.phase !== 'lobby') { toast('You are not in this game.'); return; }
  const newRoll = prev && prev.phase === 'play' && v.phase === 'play' && v.turn && v.turn.rollSeq && v.turn.rollSeq !== (prev.turn || {}).rollSeq && !skipFx();
  if (v.phase === 'lobby') { closeSheet(); renderLobby(v); }
  else if (newRoll || Date.now() < holdUntil) {
    // keep the old hand, log and prompt on screen while the dice tumble, so nothing spoils the roll
    if (newRoll) holdUntil = Date.now() + 820;
    clearTimeout(holdT); holdT = setTimeout(() => { if (view && view.phase !== 'lobby') renderGame(view); }, Math.max(0, holdUntil - Date.now()));
  } else renderGame(v);
  try { runFx(prev, v); } catch (e) { console.warn(e); }
}
})();
