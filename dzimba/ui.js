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
const DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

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
  '<li>🪵 <b>Mopane woodland</b> gives timber, 🪨 <b>granite kopjes</b> give granite, 🐄 <b>highveld pasture</b> gives cattle, 🌽 <b>maize fields</b> give maize, 🪙 <b>gold reefs</b> give gold. The 🏜️ <b>Kalahari sands</b> give nothing.</li>' +
  '<li>Every tile has a number. When the dice show that number, every homestead touching the tile collects 1 card, and every Great Enclosure collects 2.</li></ul>' +
  '<h3>Starting out</h3><p>Everyone places a homestead plus a footpath, then everyone places a second pair in reverse order. Your second homestead collects one card from each tile it touches. Homesteads can never sit right next to another building.</p>' +
  '<h3>Your turn</h3><ol><li>Roll the dice. Everyone collects.</li><li>Trade with the bank (4 for 1, or better at a trading post on the shore), or offer a trade to the other players.</li><li>Build, buy Indaba cards, and play one Indaba card.</li><li>End your turn.</li></ol>' +
  '<h3>What things cost</h3><ul><li><b>Footpath</b> (0 points): 🪵 🪨</li><li><b>Homestead</b> (1 point): 🪵 🪨 🐄 🌽. It must sit on one of your footpaths.</li><li><b>Great Enclosure</b> (2 points, replaces a homestead): 🌽🌽 🪙🪙🪙</li><li><b>Indaba card</b>: 🐄 🌽 🪙</li></ul>' +
  '<h3>Rolling a 7: the baboons</h3><p>Anyone holding more than 7 cards gives half to the baboons (rounded down). Then the roller moves the 🐒 troop to a new tile. That tile stops producing, and the roller takes one random card from a player with a building on it.</p>' +
  '<h3>Indaba cards</h3><ul><li><b>Ranger</b>: move the baboons and steal, like a 7. You can play it before you roll.</li><li><b>Nhimbe work party</b>: 2 free footpaths.</li><li><b>Good harvest</b>: take any 2 cards from the bank.</li><li><b>Market day</b>: name a resource, and everyone gives you all of theirs.</li><li><b>Landmark</b>: a secret 1 point.</li></ul>' +
  '<p>You can play one card per turn, but not the turn you buy it.</p>' +
  '<h3>Bonus points</h3><ul><li><b>Longest Trade Route</b> (2 points): the first player with an unbroken run of 5 footpaths. Someone has to beat the run to take it.</li><li><b>Strongest Rangers</b> (2 points): the first player to play 3 Rangers. Someone has to play more to take it.</li></ul>' +
  '<h3>Add-ons</h3><ul>' + E.MODULES.map(m => '<li><b>' + m.name + '</b>: ' + m.text + '</li>').join('') + '</ul>' +
  '<p class="mut">You win the moment you reach the target on your own turn. Landmarks stay hidden from other players until then.</p>';
$('rulesHome').innerHTML = RULES;

/* ---------- network (host holds the game; everyone else links to the host) ---------- */
let role = null, peer = null, conn = null, hostState = null, conns = new Map(), view = null, lastMsg = 0, code = null;
function send(a) {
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
function saveHost() { store.set('hostState', hostState); }
function broadcast() {
  conns.forEach((c, k) => { if (c.open) c.send({ t: 'state', s: E.viewFor(hostState, k) }); });
  render(E.viewFor(hostState, pid));
}
setInterval(() => { if (role === 'host') conns.forEach(c => c.open && c.send({ t: 'ping' })); }, 3000);

/* host: computer players and the turn timer */
setInterval(() => {
  if (role !== 'host' || !hostState || (hostState.phase !== 'setup' && hostState.phase !== 'play')) return;
  const s = hostState;
  if (s.turn && s.turn.deadline && Date.now() > s.turn.deadline) {
    const before = s.seq; E.timeout(s);
    if (s.turn && s.turn.deadline && Date.now() > s.turn.deadline) s.turn.deadline = Date.now() + 15000;
    if (s.seq !== before || true) { saveHost(); broadcast(); }
    return;
  }
  const w = E.waitingOn(s);
  for (let i = 0; i < s.players.length; i++) {
    const pl = s.players[i];
    if (!pl.bot) continue;
    const responding = s.phase === 'play' && s.turn.offer && s.turn.offer.resp[i] == null && i !== s.turn.p;
    if (!w.includes(i) && !responding) continue;
    const m = E.botMove(s, i);
    if (!m) continue;
    const err = E.apply(s, Object.assign({ pid: pl.pid }, m));
    if (err) { if (s.phase === 'play' && s.turn.p === i && !s.turn.sub && s.turn.rolled) E.apply(s, { t: 'end', pid: pl.pid }); else E.timeout(s); }
    saveHost(); broadcast();
    return; // one move per tick so humans can follow along
  }
}, 750);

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
  if (/^[A-Z]{4}$/.test(h) && (!r || r.code !== h)) $('joincode').value = h;
}
homeSetup();
// auto-rejoin after a refresh
(() => { const r = store.get('room'); const h = location.hash.replace('#', '').toUpperCase(); if (r && r.code === h && store.get('name')) $('resume').click(); })();

/* ---------- sheets ---------- */
let sheetKind = null;
function openSheet(kind, html) { sheetKind = kind; $('sheetbox').innerHTML = html; $('sheet').classList.add('on'); }
function closeSheet() { sheetKind = null; $('sheet').classList.remove('on'); }
$('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' && !['discard', 'steal', 'harvest', 'marketday'].includes(sheetKind)) closeSheet(); });

/* ---------- lobby ---------- */
function renderLobby(v) {
  show('lobby');
  $('lcode').textContent = v.code;
  $('pcount').textContent = '(' + v.players.length + ' of ' + v.settings.maxPlayers + ')';
  $('plist').innerHTML = v.players.map((p, i) => '<li><span class="dot" style="background:' + colorHex(p.color) + '"></span><b>' + esc(p.name) + '</b>' +
    (p.bot ? ' 🤖' : '') + (p.isHost ? ' <span class="mut small">host</span>' : '') + (p.isMe ? ' <span class="mut small">(you)</span>' : '') +
    (p.online === false && !p.bot ? ' <span class="mut small">offline</span>' : '') + '<span style="flex:1"></span>' +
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
  $('sets').innerHTML = E.SETTING_INFO.map(si => {
    let ctl;
    if (si.type === 'bool') ctl = '<label class="switch"><input type="checkbox" data-set="' + si.k + '"' + (S[si.k] ? ' checked' : '') + (host ? '' : ' disabled') + '><span></span></label>';
    else if (si.type === 'num') ctl = '<input type="number" inputmode="numeric" data-set="' + si.k + '" min="' + si.min + '" max="' + si.max + '" value="' + S[si.k] + '"' + (host ? '' : ' disabled') + '>';
    else ctl = '<select data-set="' + si.k + '"' + (host ? '' : ' disabled') + '>' + si.opts.map(o => '<option value="' + o[0] + '"' + (S[si.k] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
    return '<div>' + si.label + '</div><div>' + ctl + '</div>';
  }).join('');
}
document.addEventListener('change', e => {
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

/* ---------- board ---------- */
const S = 60; // pixels per hex radius
const TCOL = { woodland: '#3f7f34', kopje: '#9a958d', pasture: '#9cc35a', fields: '#e3b93a', reef: '#bf7a2e', sands: '#e8d39c', falls: '#69bfe6', hidden: '#3b2c1c' };
const TICON = { woodland: '🌳', kopje: '🪨', pasture: '🐄', fields: '🌽', reef: '🪙', sands: '🏜️', falls: '🌈', hidden: '❔' };
let vb = null, vbKey = null, mode = null, lastTurnKey = null;

function boardBounds(v) {
  const t = E.topology(v.board.hexes);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  t.vertices.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
  const m = 0.9;
  return { x: (x0 - m) * S, y: (y0 - m) * S, w: (x1 - x0 + 2 * m) * S, h: (y1 - y0 + 2 * m) * S };
}
function setVB() { $('board').setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(n => n.toFixed(1)).join(' ')); }

function rondavel(x, y, col) {
  return '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')"><ellipse cx="0" cy="9" rx="12" ry="4" fill="#0006"/>' +
    '<rect x="-9" y="-3" width="18" height="12" rx="3" fill="' + col + '" stroke="#1b130c" stroke-width="2"/>' +
    '<path d="M-13 -1 L0 -17 L13 -1 Z" fill="#c9963f" stroke="#1b130c" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M-6 -6L6 -6M-9 -2L9 -2" stroke="#8a6024" stroke-width="1.4"/><rect x="-2.5" y="2" width="5" height="7" fill="#1b130c" opacity=".7"/></g>';
}
function enclosure(x, y, col) {
  return '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')"><ellipse cx="0" cy="11" rx="17" ry="5" fill="#0006"/>' +
    '<path d="M-16 11 C-16 -1 -9 -4 -4 -4 L4 -4 C9 -4 16 -1 16 11 Z" fill="' + col + '" stroke="#1b130c" stroke-width="2"/>' +
    '<path d="M-14 4H14M-15 8H15" stroke="#1b130c" stroke-opacity=".35" stroke-width="1.5"/>' +
    '<path d="M-6 6 L-4 -20 Q0 -24 4 -20 L6 6 Z" fill="#d9cbb0" stroke="#1b130c" stroke-width="2"/>' +
    '<path d="M-5 -6H5M-5.5 0H5.5M-4.5 -13H4.5" stroke="#1b130c" stroke-opacity=".4" stroke-width="1.3"/>' +
    '<circle cx="0" cy="-22" r="3" fill="' + col + '" stroke="#1b130c" stroke-width="1.5"/></g>';
}

function renderBoard(v) {
  const svg = $('board'), t = E.topology(v.board.hexes), me = v.me;
  const key = v.code + '|' + v.board.hexes.length + '|' + (v.board.hexes[0] && v.board.hexes[0].q);
  if (vbKey !== key || !vb) { vb = boardBounds(v); vbKey = key; }
  setVB();
  let h = '<defs><radialGradient id="tok" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e9d9b8"/></radialGradient>' +
    '<pattern id="sand" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1" fill="#c9ae6e"/><circle cx="7" cy="8" r="1" fill="#c9ae6e"/></pattern></defs>';
  // land hexes
  const tg = targets(v);
  v.board.hexes.forEach((hx, hi) => {
    const pts = t.hexV[hi].map(id => (t.vertices[id].x * S).toFixed(1) + ',' + (t.vertices[id].y * S).toFixed(1)).join(' ');
    const c = E.hexCenter(hx.q, hx.r), cx = c.x * S, cy = c.y * S;
    h += '<polygon points="' + pts + '" fill="' + TCOL[hx.t] + '" stroke="#f4e3bd" stroke-width="3" stroke-linejoin="round"/>';
    if (hx.t === 'sands') h += '<polygon points="' + pts + '" fill="url(#sand)" opacity=".6"/>';
    if (hx.t === 'kopje') h += '<g opacity=".55"><ellipse cx="' + (cx - 22) + '" cy="' + (cy + 26) + '" rx="12" ry="7" fill="#6e6a63"/><ellipse cx="' + (cx - 20) + '" cy="' + (cy + 15) + '" rx="8" ry="6" fill="#7d7870"/><ellipse cx="' + (cx - 21) + '" cy="' + (cy + 7) + '" rx="5" ry="4" fill="#8a857d"/></g>';
    // terrain art
    const ic = TICON[hx.t];
    if (hx.t === 'falls') h += '<text x="' + cx + '" y="' + (cy - 4) + '" font-size="30" text-anchor="middle">🌈</text><text x="' + cx + '" y="' + (cy + 26) + '" font-size="22" text-anchor="middle">💦</text>' +
      '<text x="' + cx + '" y="' + (cy + 44) + '" font-size="10" font-weight="800" text-anchor="middle" fill="#0d3a52">' + (v.bridge != null ? 'BRIDGE 🌉' : 'VIC FALLS') + '</text>';
    else if (hx.n) h += '<text x="' + cx + '" y="' + (cy - 20) + '" font-size="22" text-anchor="middle">' + ic + '</text>';
    else h += '<text x="' + cx + '" y="' + (cy + 9) + '" font-size="30" text-anchor="middle" opacity=".85">' + ic + '</text>';
    if (hx.n) {
      const hot = hx.n === 6 || hx.n === 8;
      const rolled = v.turn && v.turn.dice && v.turn.rolled && (v.turn.dice[0] + v.turn.dice[1]) === hx.n;
      h += '<circle cx="' + cx + '" cy="' + (cy + 10) + '" r="17" fill="url(#tok)" stroke="' + (rolled ? '#f0b400' : '#5b4630') + '" stroke-width="' + (rolled ? 4 : 1.5) + '"/>' +
        '<text x="' + cx + '" y="' + (cy + 16) + '" font-family="Fredoka" font-weight="700" font-size="17" text-anchor="middle" fill="' + (hot ? '#c21d1d' : '#2a1a0a') + '">' + hx.n + '</text>';
      const pips = E.PIPS[hx.n];
      for (let i = 0; i < pips; i++) h += '<circle cx="' + (cx + (i - (pips - 1) / 2) * 4) + '" cy="' + (cy + 21.5) + '" r="1.4" fill="' + (hot ? '#c21d1d' : '#2a1a0a') + '"/>';
    }
    if (hx.animal) h += '<text x="' + (cx + 22) + '" y="' + (cy + 34) + '" font-size="15" text-anchor="middle">' + E.ANIMAL_ICON[hx.animal] + '</text>';
    if (hi === v.board.baboon) h += '<circle cx="' + (cx - 24) + '" cy="' + (cy - 2) + '" r="15" fill="#1b130c" stroke="#fff" stroke-width="2"/><text x="' + (cx - 24) + '" y="' + (cy + 5) + '" font-size="18" text-anchor="middle">🐒</text>';
  });
  // trading posts
  v.board.ports.forEach(p => {
    const e = t.edges[p.e], a = t.vertices[e.v[0]], b = t.vertices[e.v[1]];
    const hc = v.board.hexes[e.hexes[0]], c = E.hexCenter(hc.q, hc.r);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = mx - c.x, dy = my - c.y, l = Math.hypot(dx, dy);
    const px = (mx + dx / l * 0.55) * S, py = (my + dy / l * 0.55) * S;
    h += '<line x1="' + a.x * S + '" y1="' + a.y * S + '" x2="' + px + '" y2="' + py + '" stroke="#7a5a33" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="' + b.x * S + '" y1="' + b.y * S + '" x2="' + px + '" y2="' + py + '" stroke="#7a5a33" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="' + px + '" cy="' + py + '" r="17" fill="#f6ecd9" stroke="#7a5a33" stroke-width="2.5"/>' +
      (p.kind === 'any' ? '<text x="' + px + '" y="' + (py + 5) + '" font-family="Fredoka" font-weight="700" font-size="14" text-anchor="middle" fill="#2a1a0a">3:1</text>'
        : '<text x="' + px + '" y="' + (py + 1) + '" font-size="13" text-anchor="middle">' + RI[p.kind].icon + '</text><text x="' + px + '" y="' + (py + 13) + '" font-family="Fredoka" font-weight="700" font-size="10" text-anchor="middle" fill="#2a1a0a">2:1</text>');
  });
  // footpaths
  Object.keys(v.paths || {}).forEach(eid => {
    const e = t.edges[eid], a = t.vertices[e.v[0]], b = t.vertices[e.v[1]], col = colorHex(v.players[v.paths[eid]].color);
    const sx = a.x + (b.x - a.x) * 0.16, sy = a.y + (b.y - a.y) * 0.16, ex = a.x + (b.x - a.x) * 0.84, ey = a.y + (b.y - a.y) * 0.84;
    h += '<line x1="' + sx * S + '" y1="' + sy * S + '" x2="' + ex * S + '" y2="' + ey * S + '" stroke="#1b130c" stroke-width="12" stroke-linecap="round"/>' +
      '<line x1="' + sx * S + '" y1="' + sy * S + '" x2="' + ex * S + '" y2="' + ey * S + '" stroke="' + col + '" stroke-width="7" stroke-linecap="round"/>';
  });
  // edge targets
  tg.edges.forEach(eid => {
    const e = t.edges[eid], a = t.vertices[e.v[0]], b = t.vertices[e.v[1]];
    h += '<g data-e="' + eid + '" style="cursor:pointer"><line x1="' + a.x * S + '" y1="' + a.y * S + '" x2="' + b.x * S + '" y2="' + b.y * S + '" stroke="transparent" stroke-width="26"/>' +
      '<line class="tgt" x1="' + (a.x + (b.x - a.x) * .2) * S + '" y1="' + (a.y + (b.y - a.y) * .2) * S + '" x2="' + (a.x + (b.x - a.x) * .8) * S + '" y2="' + (a.y + (b.y - a.y) * .8) * S + '" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 9"/></g>';
  });
  // buildings
  Object.keys(v.buildings || {}).forEach(vid => {
    const b = v.buildings[vid], p = t.vertices[vid], col = colorHex(v.players[b.p].color);
    h += b.k === 'encl' ? enclosure(p.x * S, p.y * S, col) : rondavel(p.x * S, p.y * S, col);
  });
  // vertex targets
  tg.verts.forEach(vid => {
    const p = t.vertices[vid];
    h += '<g data-v="' + vid + '" style="cursor:pointer"><circle cx="' + p.x * S + '" cy="' + p.y * S + '" r="20" fill="transparent"/>' +
      '<circle class="tgt" cx="' + p.x * S + '" cy="' + p.y * S + '" r="10" fill="#ffffff66" stroke="#fff" stroke-width="3"/></g>';
  });
  // hex targets (baboons)
  tg.hexes.forEach(hi => {
    const pts = t.hexV[hi].map(id => (t.vertices[id].x * S).toFixed(1) + ',' + (t.vertices[id].y * S).toFixed(1)).join(' ');
    h += '<polygon data-h="' + hi + '" class="tgt" points="' + pts + '" fill="#ffffff30" stroke="#fff" stroke-width="4" style="cursor:pointer"/>';
  });
  svg.innerHTML = h;
}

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
  if (T.sub) return out;
  if (!mode) return out;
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
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoomBy(pinch / d); pinch = d; dragged = true; return;
    }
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
    if (mode === 'path' && g.dataset.e != null) send({ t: 'build', k: 'path', at: +g.dataset.e });
    else if (mode === 'home' && g.dataset.v != null) send({ t: 'build', k: 'home', at: +g.dataset.v });
    else if (mode === 'encl' && g.dataset.v != null) send({ t: 'build', k: 'encl', at: +g.dataset.v });
    mode = null;
  });
  function zoomBy(f) {
    if (!vb) return;
    const nw = Math.min(Math.max(vb.w * f, 300), 4000), k = nw / vb.w;
    const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
    vb.w = nw; vb.h *= k; vb.x = cx - vb.w / 2; vb.y = cy - vb.h / 2; setVB();
  }
  $('zin').addEventListener('click', () => zoomBy(1 / 1.25));
  $('zout').addEventListener('click', () => zoomBy(1.25));
  $('zfit').addEventListener('click', () => { if (view && view.board) { vb = boardBounds(view); setVB(); } });
})();

/* ---------- game screen ---------- */
function resLine(r) { return E.fmtRes(r); }
function promptText(v) {
  const me = v.me;
  if (v.phase === 'setup') {
    const p = v.setup.order[v.setup.i];
    if (p !== me) return 'Waiting for ' + v.players[p].name + ' to place a ' + (v.setup.step === 'home' ? 'homestead' : 'footpath') + '…';
    return v.setup.step === 'home' ? 'Tap a glowing corner to place your ' + (v.setup.i >= v.players.length ? 'second' : 'first') + ' homestead.' : 'Tap a glowing edge to place a footpath from it.';
  }
  if (v.phase === 'over') return '🏆 ' + v.players[v.winner].name + ' wins!';
  const T = v.turn, cur = v.players[T.p];
  if (T.sub === 'discard') return T.discard && T.discard[me] != null ? 'Too many cards! Give ' + T.discard[me] + ' to the baboons.' : 'Waiting for players to give cards to the baboons…';
  if (T.p !== me) {
    if (T.sub === 'baboon') return cur.name + ' is moving the baboons…';
    return cur.name + '\'s turn' + (T.rolled ? '' : ' (rolling)') + '.';
  }
  if (T.sub === 'baboon') return '🐒 Tap a tile to send the baboons there.';
  if (T.sub === 'steal') return 'Pick who to take a card from.';
  if (T.sub === 'nhimbe') return 'Nhimbe: tap an edge for a free footpath (' + T.nhimbe + ' left).';
  if (T.sub) return 'Make your choice.';
  if (!T.rolled) return 'Your turn! Roll the dice.';
  if (mode === 'path') return 'Tap a glowing edge to build a footpath.';
  if (mode === 'home') return 'Tap a glowing corner to build a homestead.';
  if (mode === 'encl') return 'Tap one of your homesteads to raise a Great Enclosure.';
  return 'Build, trade, or end your turn.';
}

function renderGame(v) {
  show('game');
  const me = v.me, my = v.players[me], T = v.turn || {};
  const myTurn = v.phase === 'play' && T.p === me;
  if (!myTurn || T.sub || !T.rolled) mode = null;
  // vibrate when it becomes my turn
  const tk = v.phase + ':' + (T.n || 0) + ':' + T.p;
  if (tk !== lastTurnKey) { if (lastTurnKey && ((v.phase === 'play' && T.p === me) || (v.phase === 'setup' && v.setup.order[v.setup.i] === me))) buzz([60, 40, 60]); lastTurnKey = tk; }
  $('gcode').textContent = 'Room ' + v.code;
  $('gdice').innerHTML = T.dice ? '<span style="font-size:20px;line-height:1">' + DICE[T.dice[0]] + DICE[T.dice[1]] + '</span> ' + (T.dice[0] + T.dice[1]) : (v.phase === 'setup' ? 'Setup' : 'Round ' + (v.round || 1));
  $('gseason').style.display = v.season ? '' : 'none';
  if (v.season) $('gseason').textContent = '🌦️ ' + E.SEASONS[v.season].name;
  $('gseason').onclick = () => v.season && toast(E.SEASONS[v.season].text);
  $('gmarket').style.display = v.market ? '' : 'none';
  if (v.market) $('gmarket').textContent = '🧺 ' + RES.filter(k => v.market[k] < v.settings.bankRate).map(k => RI[k].icon + v.market[k] + ':1').join(' ');
  $('prompt').textContent = promptText(v);
  if (v.board) renderBoard(v);
  // players
  $('players').innerHTML = v.players.map((p, i) => {
    const cur = (v.phase === 'play' && T.p === i) || (v.phase === 'setup' && v.setup.order[v.setup.i] === i);
    return '<div class="pl' + (cur ? ' cur' : '') + '"><div class="nm"><span class="dot" style="background:' + colorHex(p.color) + '"></span><span class="' + (p.online === false && !p.bot ? 'off' : '') + '">' + esc(p.name) + '</span>' + (p.bot ? '🤖' : '') + '</div>' +
      '<div><span class="vp">' + p.vp + '</span><span class="mut"> / ' + v.settings.vpToWin + '</span>' +
      (v.awards && v.awards.route === i ? ' 🛤️' : '') + (v.awards && v.awards.rangers === i ? ' 🛡️' : '') + (v.bridge === i ? ' 🌉' : '') + '</div>' +
      '<div class="mut">🂠 ' + p.nres + ' · 📜 ' + p.ncards + ' · 🛡️' + (p.played ? p.played.ranger : 0) + ' · 🛤️' + (p.route || 0) + (v.settings.mod_safari ? ' · 📸' + (p.animals || []).length : '') + '</div></div>';
  }).join('');
  // hand
  $('hand').innerHTML = my && my.res ? RES.map(k => '<div class="res' + (my.res[k] ? '' : ' zero') + '"><div class="i">' + RI[k].icon + '</div><div class="n">' + my.res[k] + '</div><div class="lbl">' + RI[k].name + '</div></div>').join('') : '';
  // offer bar
  renderOffer(v);
  // actions
  renderActions(v);
  // log
  const lg = $('log'), atBottom = lg.scrollTop + lg.clientHeight >= lg.scrollHeight - 30;
  lg.innerHTML = (v.log || []).map(l => '<div' + (l.p != null && v.players[l.p] ? ' style="border-left:3px solid ' + colorHex(v.players[l.p].color) + ';padding-left:6px"' : '') + '>' + esc(l.text) + '</div>').join('');
  if (atBottom) lg.scrollTop = lg.scrollHeight;
  if (v.turn && v.turn.lastSteal && v.turn.lastSteal.k && v.turn.lastSteal.i !== renderGame.lastSteal) {
    renderGame.lastSteal = v.turn.lastSteal.i;
    const ls = v.turn.lastSteal;
    if (ls.by === me) toast('You took ' + RI[ls.k].icon + ' ' + RI[ls.k].name + ' from ' + v.players[ls.from].name);
    else if (ls.from === me) toast(v.players[ls.by].name + ' took your ' + RI[ls.k].icon + ' ' + RI[ls.k].name);
  }
  autoSheets(v);
}
function renderOffer(v) {
  const T = v.turn || {}, o = T.offer, me = v.me, el = $('offerbar');
  if (!o || v.phase !== 'play') { el.innerHTML = ''; return; }
  const from = v.players[T.p];
  if (T.p === me) {
    el.innerHTML = '<b>Your offer:</b> give ' + resLine(o.give) + ' for ' + resLine(o.get) + '<div class="row">' +
      v.players.map((p, i) => i === me ? '' : (o.resp[i] === 'yes' ? '<button class="btn grn" data-acc="' + i + '">Trade with ' + esc(p.name) + '</button>' : '<span class="chip">' + esc(p.name) + ' ' + (o.resp[i] === 'no' ? '❌' : '…') + '</span>')).join('') +
      '<button class="btn red" id="ocancel">Cancel</button></div>';
  } else {
    const r = o.resp[me];
    el.innerHTML = '<b>' + esc(from.name) + '</b> gives ' + resLine(o.give) + ' and wants ' + resLine(o.get) + '<div class="row">' +
      (r ? '<span class="chip">You said ' + (r === 'yes' ? 'yes ✅. Waiting for them.' : 'no ❌') + '</span>' : '') +
      (r !== 'yes' ? '<button class="btn grn" data-resp="1">Accept</button>' : '') + (r !== 'no' ? '<button class="btn red" data-resp="0">Decline</button>' : '') + '</div>';
  }
}
$('offerbar').addEventListener('click', e => {
  const a = e.target.closest('[data-acc]'); if (a) return send({ t: 'acceptOffer', with: +a.dataset.acc });
  const r = e.target.closest('[data-resp]'); if (r) return send({ t: 'respond', accept: r.dataset.resp === '1' });
  if (e.target.id === 'ocancel') send({ t: 'cancelOffer' });
});

function renderActions(v) {
  const me = v.me, my = v.players[me], T = v.turn || {};
  const myTurn = v.phase === 'play' && T.p === me && !T.sub;
  const can = c => my && my.res && E.canAfford(my.res, c);
  const lim = v.phase === 'play' && my ? E.limits(v) : null, used = lim ? E.piecesUsed(v, me) : null;
  const L = myTurn && T.rolled ? E.legal(v, me) : { path: [], home: [], encl: [] };
  const playable = my && my.cards ? my.cards.filter(c => c.k !== 'landmark').length : 0;
  const b = (id, ic, label, dis, sel, cls) => '<button class="btn ' + (cls || '') + (sel ? ' sel' : '') + '" data-act="' + id + '"' + (dis ? ' disabled' : '') + '><span class="ic">' + ic + '</span>' + label + '</button>';
  let h = '';
  if (v.phase === 'over') {
    h = b('scores', '🏆', 'Final scores', false, false, 'pri') + (v.isHost ? b('newgame', '🔁', 'New game', false, false, 'grn') : '') + b('log', '📜', 'Log') + b('menu', '☰', 'Menu');
  } else if (v.phase === 'setup') {
    h = b('costs', '💰', 'Costs') + b('rules', '📖', 'Rules') + b('log', '📜', 'Log') + b('menu', '☰', 'Menu');
  } else {
    h += !T.rolled || !myTurn ? b('roll', '🎲', 'Roll', !(myTurn && !T.rolled), false, myTurn && !T.rolled ? 'pri' : '') : b('end', '✅', 'End turn', false, false, 'grn');
    h += b('path', '🛤️', 'Footpath', !(myTurn && T.rolled && can(E.COST.path) && L.path.length && used.path < lim.path), mode === 'path');
    h += b('home', '🛖', 'Homestead', !(myTurn && T.rolled && can(E.COST.home) && L.home.length && used.home < lim.home), mode === 'home');
    h += b('encl', '🏰', 'Enclosure', !(myTurn && T.rolled && can(E.COST.encl) && L.encl.length && used.encl < lim.encl), mode === 'encl');
    h += b('buy', '📜', 'Buy Indaba', !(myTurn && T.rolled && can(E.COST.card) && v.deck > 0));
    h += b('cards', '🃏', 'My cards' + (my && my.cards && my.cards.length ? ' (' + my.cards.length + ')' : ''), false, false, playable && myTurn && !T.cardPlayed ? 'pri' : '');
    h += b('trade', '🤝', 'Trade', !(myTurn && T.rolled));
    if (v.settings.mod_falls && v.bridge == null && myTurn && T.rolled && can(E.COST.bridge)) h += b('bridge', '🌉', 'Falls Bridge', false, false, 'pri');
    else h += b('menu', '☰', 'More');
  }
  $('actions').innerHTML = h;
}
$('actions').addEventListener('click', e => {
  const btn = e.target.closest('[data-act]'); if (!btn || btn.disabled || !view) return;
  const a = btn.dataset.act, v = view;
  if (a === 'roll') send({ t: 'roll' });
  else if (a === 'end') { mode = null; send({ t: 'end' }); }
  else if (a === 'path' || a === 'home' || a === 'encl') { mode = mode === a ? null : a; renderGame(v); }
  else if (a === 'buy') send({ t: 'buyCard' });
  else if (a === 'bridge') send({ t: 'build', k: 'bridge' });
  else if (a === 'cards') cardsSheet(v);
  else if (a === 'trade') tradeSheet(v);
  else if (a === 'costs') costsSheet(v);
  else if (a === 'rules') openSheet('rules', '<div class="rules">' + RULES + '</div><button class="btn big" data-close>Close</button>');
  else if (a === 'log') { $('side').classList.toggle('showlog'); logSheet(v); }
  else if (a === 'menu') menuSheet(v);
  else if (a === 'scores') overSheet(v);
  else if (a === 'newgame') send({ t: 'newGame' });
});
$('bcosts').addEventListener('click', () => view && costsSheet(view));
$('brules').addEventListener('click', () => openSheet('rules', '<div class="rules">' + RULES + '</div><button class="btn big" data-close>Close</button>'));
$('bmenu').addEventListener('click', () => view && menuSheet(view));
$('sheetbox').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

function costsSheet(v) {
  const row = (k, pts) => '<tr><td><b>' + E.BUILD_NAME[k] + '</b><div class="mut small">' + pts + '</div></td><td style="font-size:20px">' + RES.map(r => (E.COST[k][r] ? RI[r].icon.repeat(E.COST[k][r]) : '')).join(' ') + '</td></tr>';
  const rates = v.phase === 'play' && v.me >= 0 ? E.tradeRates(v, v.me) : null;
  openSheet('costs', '<h2>What things cost</h2><table class="costs" style="width:100%">' + row('path', '0 points. Links your homesteads.') + row('home', '1 point. Must sit on your footpath.') + row('encl', '2 points. Replaces a homestead and collects double.') + row('card', 'A random Indaba card.') + (v.settings.mod_falls ? row('bridge', '2 points. Needs a building on the Falls. Only one exists.') : '') + '</table>' +
    (rates ? '<h3 style="margin-top:14px">Your bank rates</h3><div>' + RES.map(k => RI[k].icon + ' ' + rates[k] + ':1').join(' · ') + '</div>' : '') +
    '<button class="btn big" data-close>Close</button>');
}
function logSheet(v) {
  openSheet('log', '<h2>Game log</h2><div style="font-size:14px">' + (v.log || []).slice().reverse().map(l => '<div style="padding:5px 0;border-bottom:1px solid var(--line)">' + esc(l.text) + '</div>').join('') + '</div><button class="btn big" data-close>Close</button>');
}
function menuSheet(v) {
  openSheet('menu', '<h2>Menu</h2>' +
    '<button class="btn big" data-m="log">📜 Game log</button><button class="btn big" data-m="rules">📖 Rules</button><button class="btn big" data-m="settings">⚙️ This game\'s rules & add-ons</button>' +
    (v.isHost && v.phase !== 'lobby' ? '<button class="btn big" data-m="lobby">🔁 End game, back to lobby</button>' : '') +
    '<button class="btn big red" data-m="leave">🚪 Leave game</button><button class="btn big" data-close>Close</button>' +
    '<p class="mut small" style="margin-top:12px">' + (v.isHost ? 'You are hosting. Keep this page open (and your screen on) so others stay connected. If you refresh, tap Rejoin and the game picks up where it was.' : 'If you lose connection, the game reconnects on its own. You can also refresh and tap Rejoin.') + '</p>');
}
$('sheetbox').addEventListener('click', e => {
  const m = e.target.closest('[data-m]'); if (!m || !view) return;
  const k = m.dataset.m;
  if (k === 'log') logSheet(view);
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
  return '<div class="stepper">' + RES.map(k => '<div class="c"><div class="i">' + RI[k].icon + '</div><div class="n">' + sel[k] + '</div>' + (have ? '<div class="have">have ' + have[k] + '</div>' : '') +
    '<div class="pm"><button data-pm="' + k + ':-1">−</button><button data-pm="' + k + ':1">+</button></div></div>').join('') + '</div>';
}
function zero() { return { timber: 0, stone: 0, cattle: 0, maize: 0, gold: 0 }; }
function cardsSheet(v) {
  const my = v.players[v.me], T = v.turn;
  if (!my.cards || !my.cards.length) { openSheet('cards', '<h2>Indaba cards</h2><p class="mut">You have no Indaba cards yet. Buy one for 🐄 🌽 🪙.</p><button class="btn big" data-close>Close</button>'); return; }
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
    h += '<div class="mut small">Give (your rate shown)</div><div class="pick">' + RES.map(k => '<button data-bg="' + k + '" class="' + (ps.bgive === k ? 'sel' : '') + '"' + (my.res[k] < rates[k] ? ' disabled style="opacity:.35"' : '') + '><span class="i">' + RI[k].icon + '</span>' + rates[k] + ' for 1</button>').join('') + '</div>' +
      '<div class="mut small">Get</div><div class="pick">' + RES.map(k => '<button data-bt="' + k + '" class="' + (ps.bget === k ? 'sel' : '') + '"><span class="i">' + RI[k].icon + '</span>' + RI[k].name + '</button>').join('') + '</div>' +
      '<button class="btn big pri" id="banktrade"' + (ps.bgive && ps.bget && ps.bgive !== ps.bget ? '' : ' disabled') + '>' + (ps.bgive && ps.bget ? 'Trade ' + rates[ps.bgive] + ' ' + RI[ps.bgive].icon + ' for 1 ' + RI[ps.bget].icon : 'Pick what to give and get') + '</button>';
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
  openSheet('marketday', '<h2>🧺 Market day</h2><p>Name a resource. Every other player hands you all of theirs.</p><div class="pick">' + RES.map(k => '<button data-md="' + k + '"><span class="i">' + RI[k].icon + '</span>' + RI[k].name + '</button>').join('') + '</div>');
}
function stealSheet(v) {
  openSheet('steal', '<h2>🐒 Take a card</h2><p>Choose who loses a random card.</p>' + v.turn.stealFrom.map(i => '<button class="btn big" data-steal="' + i + '"><span class="dot" style="background:' + colorHex(v.players[i].color) + '"></span>' + esc(v.players[i].name) + ' (' + v.players[i].nres + ' cards)</button>').join(''));
}
function overSheet(v) {
  const order = v.players.map((p, i) => i).sort((a, b) => v.players[b].vp - v.players[a].vp);
  openSheet('over', '<div class="over"><div class="trophy">🏆</div><h2>' + esc(v.players[v.winner].name) + ' wins!</h2></div>' +
    order.map(i => { const p = v.players[i]; const lm = (p.cards || []).filter(c => c.k === 'landmark'); return '<div class="cardl"><span class="dot" style="background:' + colorHex(p.color) + '"></span><div class="t"><b>' + esc(p.name) + '</b><div class="mut small">' + (lm.length ? 'Landmarks: ' + lm.map(c => esc(c.name)).join(', ') : 'No landmarks') + '</div></div><div class="vp" style="font-family:Fredoka;font-size:24px;color:var(--gold)">' + p.vp + '</div></div>'; }).join('') +
    (v.isHost ? '<button class="btn big pri" data-m="lobby2">Play again (back to lobby)</button>' : '<p class="mut" style="text-align:center">The host can start a new game.</p>') + '<button class="btn big" data-close>Close</button>');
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
  if (T.sub === 'discard' && T.discard && T.discard[me] != null) { discardSheet(v); return; }
  if (T.p === me && T.sub === 'steal') { stealSheet(v); return; }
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
  el.style.display = ''; el.textContent = '⏱️ ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  el.style.color = sec < 15 ? '#ff7b7b' : '';
}, 500);

/* ---------- render ---------- */
function render(v) {
  view = v;
  if (v.me < 0 && v.phase !== 'lobby') { toast('You are not in this game.'); return; }
  if (v.phase === 'lobby') { closeSheet(); renderLobby(v); }
  else renderGame(v);
}
})();
