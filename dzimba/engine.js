/* Dzimba: Houses of Stone — game rules engine.
   Runs on the host device (and in Node for tests). The host holds the full state;
   each player gets a filtered view from viewFor(). */
(function (root) {
'use strict';
const E = {};
E.rand = Math.random;
const ri = n => Math.floor(E.rand() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------------- content ---------------- */
const RES = ['timber', 'clay', 'cattle', 'maize', 'granite'];
E.RES = RES;
E.RES_INFO = {
  timber: { name: 'Timber', icon: '🪵', color: '#2f6b2a' },
  clay: { name: 'Clay', icon: '🧱', color: '#c8553d' },
  cattle: { name: 'Cattle', icon: '🐄', color: '#9bc45a' },
  maize: { name: 'Maize', icon: '🌽', color: '#e8b923' },
  granite: { name: 'Granite', icon: '🪨', color: '#8b8f96' }
};
E.TERRAIN = {
  woodland: { name: 'Mopane woodland', res: 'timber' },
  kopje: { name: 'Granite kopje', res: 'granite' },
  pasture: { name: 'Highveld pasture', res: 'cattle' },
  fields: { name: 'Maize fields', res: 'maize' },
  pits: { name: 'Red clay pits', res: 'clay' },
  sands: { name: 'Kalahari sands', res: null },
  falls: { name: 'Mosi-oa-Tunya (Victoria Falls)', res: null }
};
const TERRAIN_FOR = { timber: 'woodland', clay: 'pits', cattle: 'pasture', maize: 'fields', granite: 'kopje' };
E.COST = {
  path: { timber: 1, clay: 1 },
  home: { timber: 1, clay: 1, cattle: 1, maize: 1 },
  encl: { maize: 2, granite: 3 },
  card: { cattle: 1, maize: 1, granite: 1 },
  bridge: { timber: 2, clay: 2, granite: 1 }
};
E.BUILD_NAME = { path: 'Footpath', home: 'Homestead', encl: 'Great Enclosure', card: 'Indaba card', bridge: 'Falls Bridge' };
E.CARDS = {
  ranger: { name: 'Ranger', text: 'Move the baboon troop and take 1 card from someone next to its new tile. Counts toward Strongest Rangers.' },
  nhimbe: { name: 'Nhimbe work party', text: 'Your neighbours help out: build 2 footpaths for free.' },
  harvest: { name: 'Good harvest', text: 'Take any 2 resources from the bank.' },
  marketday: { name: 'Mukando payout', text: 'Your savings club pays out: name a resource, and every other player hands you all of theirs.' },
  landmark: { name: 'Landmark', text: 'Worth 1 victory point. Kept secret until the game ends.' }
};
E.LANDMARKS = ['Great Zimbabwe', 'Matobo Hills', 'Chimanimani', 'Mana Pools', 'Hwange', 'Nyanga', 'Khami Ruins', 'Lake Kariba'];
E.ANIMALS = ['lion', 'leopard', 'elephant', 'rhino', 'buffalo'];
E.ANIMAL_ICON = { lion: '🦁', leopard: '🐆', elephant: '🐘', rhino: '🦏', buffalo: '🐃' };
E.SEASONS = {
  normal: { name: 'Ordinary season', text: 'Nothing unusual this round.' },
  rains: { name: 'Good rains', text: 'Maize fields and pasture give double this round.' },
  drought: { name: 'Drought', text: 'Maize fields and pasture give nothing this round.' },
  goldrush: { name: 'Brick-making season', text: 'Clay pits give 1 extra per building this round.' },
  fire: { name: 'Veld fire', text: 'Mopane woodland gives nothing this round.' },
  festival: { name: 'Harvest festival', text: 'Everyone gets 1 maize from the bank now.' }
};
E.COLORS = [
  { id: 'red', hex: '#d62f2f' }, { id: 'blue', hex: '#2f6fd6' }, { id: 'gold', hex: '#f0b400' },
  { id: 'green', hex: '#1e9a4a' }, { id: 'white', hex: '#f2efe6' }, { id: 'purple', hex: '#8a4fd1' },
  { id: 'orange', hex: '#f07a1a' }, { id: 'black', hex: '#2a2a2a' }
];
const PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
E.PIPS = PIPS;

E.DEFAULTS = {
  vpToWin: 10, mapSize: 'standard', maxPlayers: 6, discardLimit: 7, baboons: true, friendlyBaboons: 0,
  bankRate: 4, bankSize: 19, startBonus: 'none', fairDice: false, turnSeconds: 0,
  pieceLimits: 'standard', routeMin: 5, rangersMin: 3, cardsSameTurn: false,
  setupResources: 'second', deckSize: 'auto', botLevel: 'normal',
  mod_seasons: false, mod_falls: false, mod_safari: false, mod_fog: false, mod_market: false
};
E.SETTING_INFO = [
  { k: 'vpToWin', label: 'Points to win', type: 'num', min: 5, max: 25 },
  { k: 'mapSize', label: 'Map size', type: 'sel', opts: [['small', 'Small (13 tiles)'], ['standard', 'Standard (19 tiles)'], ['large', 'Large (37 tiles)'], ['huge', 'Huge (61 tiles)']] },
  { k: 'maxPlayers', label: 'Max players', type: 'num', min: 2, max: 8 },
  { k: 'baboons', label: 'Baboons come out on a 7', type: 'bool' },
  { k: 'discardLimit', label: 'Cards you can hold safely on a 7', type: 'num', min: 5, max: 20 },
  { k: 'friendlyBaboons', label: 'Friendly baboons: protect players below this many points (0 = off)', type: 'num', min: 0, max: 6 },
  { k: 'bankRate', label: 'Bank trade rate (give N for 1)', type: 'num', min: 2, max: 6 },
  { k: 'bankSize', label: 'Bank cards per resource (0 = unlimited)', type: 'num', min: 0, max: 50 },
  { k: 'startBonus', label: 'Extra starting resources', type: 'sel', opts: [['none', 'None'], ['one', '1 of each'], ['two', '2 of each']] },
  { k: 'setupResources', label: 'Starting homesteads collect from', type: 'sel', opts: [['second', 'Second homestead only'], ['both', 'Both homesteads'], ['none', 'Neither']] },
  { k: 'fairDice', label: 'Fair dice (a shuffled deck of all 36 rolls)', type: 'bool' },
  { k: 'turnSeconds', label: 'Time per turn', type: 'num', min: 0, max: 900 },
  { k: 'botLevel', label: 'Computer player level', type: 'sel', opts: [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['expert', 'Expert']] },
  { k: 'pieceLimits', label: 'Piece limits', type: 'sel', opts: [['standard', '15 paths, 5 homesteads, 4 enclosures'], ['more', '20 paths, 7 homesteads, 5 enclosures'], ['none', 'Unlimited']] },
  { k: 'routeMin', label: 'Footpaths needed for Longest Trade Route', type: 'num', min: 3, max: 10 },
  { k: 'rangersMin', label: 'Rangers needed for Strongest Rangers', type: 'num', min: 2, max: 6 },
  { k: 'cardsSameTurn', label: 'Play Indaba cards the turn you buy them', type: 'bool' },
  { k: 'deckSize', label: 'Indaba deck', type: 'sel', opts: [['auto', 'Sized to the map'], ['standard', '25 cards'], ['double', '50 cards']] }
];
E.MODULES = [
  { k: 'mod_seasons', name: 'Rainy & dry seasons', text: 'A season card is drawn every round: good rains, drought, brick-making season, veld fire or a harvest festival.' },
  { k: 'mod_falls', name: 'Victoria Falls', text: 'Mosi-oa-Tunya sits on the map. Anyone with a building on it can build the Falls Bridge (2 timber, 2 clay, 1 granite) for 2 points. Only one bridge exists.' },
  { k: 'mod_safari', name: 'Big Five safari', text: 'Lion, leopard, elephant, rhino and buffalo hide on 5 tiles. Build next to them to spot them: 3 kinds = 1 point, all 5 = 2 points.' },
  { k: 'mod_fog', name: 'Unexplored land', text: 'The outer ring starts face down and gives nothing until someone builds next to it. The explorer gets 1 of what it grows.' },
  { k: 'mod_market', name: 'Musika market', text: 'Bank prices move every round: one resource trades 2-for-1 and another 3-for-1.' }
];

/* ---------------- board geometry ---------------- */
const SQ3 = Math.sqrt(3);
E.hexCenter = (q, r) => ({ x: SQ3 * (q + r / 2), y: 1.5 * r });
const topoCache = {};
E.topology = function (hexes) {
  const key = hexes.map(h => h.q + ',' + h.r).join(';');
  if (topoCache[key]) return topoCache[key];
  const vmap = {}, vertices = [], edges = [], emap = {};
  const hexV = [];
  hexes.forEach((h, hi) => {
    const c = E.hexCenter(h.q, h.r), ids = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i - 90);
      const x = +(c.x + Math.cos(a)).toFixed(3), y = +(c.y + Math.sin(a)).toFixed(3);
      const k = Math.round(x * 100) + ':' + Math.round(y * 100);
      if (vmap[k] == null) { vmap[k] = vertices.length; vertices.push({ id: vertices.length, x, y, hexes: [], edges: [], adj: [] }); }
      const vid = vmap[k]; vertices[vid].hexes.push(hi); ids.push(vid);
    }
    hexV.push(ids);
    for (let i = 0; i < 6; i++) {
      const a = ids[i], b = ids[(i + 1) % 6], k = Math.min(a, b) + '-' + Math.max(a, b);
      if (emap[k] == null) { emap[k] = edges.length; edges.push({ id: edges.length, v: [Math.min(a, b), Math.max(a, b)], hexes: [] }); vertices[a].edges.push(emap[k]); vertices[b].edges.push(emap[k]); vertices[a].adj.push(b); vertices[b].adj.push(a); }
      edges[emap[k]].hexes.push(hi);
    }
  });
  const t = { vertices, edges, hexV };
  topoCache[key] = t;
  return t;
};

const RADIUS = { small: 1, standard: 2, large: 3, huge: 4 };
function hexDist(q, r) { return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); }

E.makeBoard = function (s) {
  let R = RADIUS[s.mapSize] || 2;
  const hexes = [];
  // "small" = radius 2 minus the 6 corner tiles (13 tiles)
  const smallCut = s.mapSize === 'small';
  if (smallCut) R = 2;
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) {
    if (hexDist(q, r) > R) continue;
    if (smallCut && hexDist(q, r) === 2 && (q === 0 || r === 0 || q + r === 0)) continue;
    hexes.push({ q, r });
  }
  const N = hexes.length;
  // terrain mix
  const deserts = Math.max(1, Math.round(N / 19));
  const base = [['woodland', 4], ['kopje', 3], ['pasture', 4], ['fields', 4], ['pits', 3]];
  const rest = N - deserts - (s.mod_falls ? 1 : 0);
  const quotas = base.map(([t, w]) => ({ t, exact: rest * w / 18 }));
  quotas.forEach(o => { o.n = Math.floor(o.exact); o.rem = o.exact - o.n; });
  let left = rest - quotas.reduce((a, o) => a + o.n, 0);
  quotas.slice().sort((a, b) => b.rem - a.rem).forEach(o => { if (left > 0) { o.n++; left--; } });
  let terr = [];
  quotas.forEach(o => { for (let i = 0; i < o.n; i++) terr.push(o.t); });
  for (let i = 0; i < deserts; i++) terr.push('sands');
  shuffle(terr);
  if (s.mod_falls) {
    // the Falls go on the edge of the map, like the real Zambezi gorge
    const edgeIdx = hexes.map((h, i) => i).filter(i => hexDist(hexes[i].q, hexes[i].r) === R);
    const fi = edgeIdx[ri(edgeIdx.length)];
    terr.splice(fi, 0, 'falls');
  }
  hexes.forEach((h, i) => { h.t = terr[i]; h.id = i; });
  // number tokens, no 6/8 neighbours
  const topo = E.topology(hexes);
  const nb = hexes.map(() => new Set());
  topo.edges.forEach(e => { if (e.hexes.length === 2) { nb[e.hexes[0]].add(e.hexes[1]); nb[e.hexes[1]].add(e.hexes[0]); } });
  const prod = hexes.filter(h => E.TERRAIN[h.t].res);
  const pool0 = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  for (let tries = 0; tries < 500; tries++) {
    let pool = [];
    while (pool.length < prod.length) pool = pool.concat(pool0);
    pool = shuffle(pool).slice(0, prod.length);
    prod.forEach((h, i) => { h.n = pool[i]; });
    const bad = prod.some(h => (h.n === 6 || h.n === 8) && [...nb[h.id]].some(j => hexes[j].n === 6 || hexes[j].n === 8));
    if (!bad) break;
  }
  hexes.forEach(h => { if (!E.TERRAIN[h.t].res) h.n = null; });
  // fog
  if (s.mod_fog) hexes.forEach(h => { h.hidden = hexDist(h.q, h.r) === R && R >= 2; });
  // safari animals
  if (s.mod_safari) {
    const cand = shuffle(prod.map(h => h.id));
    E.ANIMALS.forEach((a, i) => { if (cand[i] != null) hexes[cand[i]].animal = a; });
  }
  // trading posts on the shore
  const coast = topo.edges.filter(e => e.hexes.length === 1).map(e => {
    const a = topo.vertices[e.v[0]], b = topo.vertices[e.v[1]];
    return { id: e.id, ang: Math.atan2((a.y + b.y) / 2, (a.x + b.x) / 2) };
  }).sort((a, b) => a.ang - b.ang);
  const nPorts = Math.max(4, Math.round(coast.length * 0.3));
  let kinds = [];
  while (kinds.length < nPorts) kinds = kinds.concat(shuffle(RES.slice()).concat(['any', 'any', 'any', 'any']));
  kinds = shuffle(kinds.slice(0, nPorts));
  const off = ri(coast.length);
  const ports = [];
  const usedV = new Set();
  for (let i = 0; i < nPorts; i++) {
    let idx = (off + Math.floor(i * coast.length / nPorts)) % coast.length;
    for (let k = 0; k < 3; k++) {
      const e = topo.edges[coast[(idx + k) % coast.length].id];
      if (!usedV.has(e.v[0]) && !usedV.has(e.v[1]) && !e.hexes.some(h => hexes[h].t === 'falls')) {
        usedV.add(e.v[0]); usedV.add(e.v[1]); ports.push({ e: e.id, kind: kinds[i] }); break;
      }
    }
  }
  const baboon = hexes.findIndex(h => h.t === 'sands');
  return { hexes, ports, baboon, R };
};

/* ---------------- state ---------------- */
E.newState = function (code) {
  return { v: 1, code, phase: 'lobby', hostPid: null, players: [], settings: Object.assign({}, E.DEFAULTS), log: [], seq: 0 };
};
const emptyRes = () => ({ timber: 0, clay: 0, cattle: 0, maize: 0, granite: 0 });
const total = r => RES.reduce((a, k) => a + (r[k] || 0), 0);
E.total = total;
function log(s, text, p) { s.log.push({ i: ++s.seq, text, p: p == null ? null : p }); if (s.log.length > 80) s.log.shift(); }
function pname(s, i) { return s.players[i].name; }
const fmtRes = r => RES.filter(k => r[k]).map(k => r[k] + ' ' + E.RES_INFO[k].icon).join(' ') || 'nothing';
E.fmtRes = fmtRes;

function limits(s) {
  return s.settings.pieceLimits === 'none' ? { path: 999, home: 999, encl: 999 }
    : s.settings.pieceLimits === 'more' ? { path: 20, home: 7, encl: 5 } : { path: 15, home: 5, encl: 4 };
}
E.limits = limits;
function piecesUsed(s, p) {
  const u = { path: 0, home: 0, encl: 0 };
  Object.values(s.paths).forEach(o => { if (o === p) u.path++; });
  Object.values(s.buildings).forEach(b => { if (b.p === p) u[b.k]++; });
  return u;
}
E.piecesUsed = piecesUsed;

function topoOf(s) { return E.topology(s.board.hexes); }
function vertexPort(s, vid) {
  const t = topoOf(s);
  for (const p of s.board.ports) { if (t.edges[p.e].v.includes(vid)) return p.kind; }
  return null;
}
E.tradeRates = function (s, p) {
  const rates = {};
  const base = s.settings.bankRate;
  RES.forEach(k => { rates[k] = s.market ? s.market[k] : base; });
  Object.keys(s.buildings).forEach(v => {
    if (s.buildings[v].p !== p) return;
    const k = vertexPort(s, +v);
    if (k === 'any') RES.forEach(r => { rates[r] = Math.min(rates[r], 3); });
    else if (k) rates[k] = Math.min(rates[k], 2);
  });
  return rates;
};

/* ---------------- legality ---------------- */
function hexIsLand(s, hi) { return true; }
function blockedFor(s, vid, p) { const b = s.buildings[vid]; return b && b.p !== p; }
E.canHome = function (s, p, vid, setup) {
  const t = topoOf(s), v = t.vertices[vid];
  if (!v || s.buildings[vid]) return false;
  if (v.adj.some(a => s.buildings[a])) return false;
  if (v.hexes.every(h => s.board.hexes[h].t === 'falls')) return false;
  if (setup) return true;
  return v.edges.some(e => s.paths[e] === p);
};
E.canPath = function (s, p, eid, fromV) {
  const t = topoOf(s), e = t.edges[eid];
  if (!e || s.paths[eid] != null) return false;
  const ends = fromV != null ? [fromV] : e.v;
  if (fromV != null && !e.v.includes(fromV)) return false;
  return ends.some(vid => {
    const b = s.buildings[vid];
    if (b && b.p === p) return true;
    if (fromV != null) return false;
    if (b && b.p !== p) return false;
    return t.vertices[vid].edges.some(x => x !== eid && s.paths[x] === p);
  });
};
E.legal = function (s, p) {
  const t = topoOf(s), out = { home: [], path: [], encl: [] };
  if (s.phase === 'setup') {
    if (s.setup.step === 'home') t.vertices.forEach(v => { if (E.canHome(s, p, v.id, true)) out.home.push(v.id); });
    else t.edges.forEach(e => { if (E.canPath(s, p, e.id, s.setup.lastV)) out.path.push(e.id); });
    return out;
  }
  t.vertices.forEach(v => { if (E.canHome(s, p, v.id, false)) out.home.push(v.id); });
  t.edges.forEach(e => { if (E.canPath(s, p, e.id)) out.path.push(e.id); });
  Object.keys(s.buildings).forEach(v => { if (s.buildings[v].p === p && s.buildings[v].k === 'home') out.encl.push(+v); });
  return out;
};
E.canAfford = (r, cost) => RES.every(k => (r[k] || 0) >= (cost[k] || 0));
function pay(s, p, cost) { RES.forEach(k => { s.players[p].res[k] -= cost[k] || 0; }); }
function bankHas(s, k, n) { return !s.settings.bankSize || bankCount(s, k) >= n; }
function bankCount(s, k) {
  if (!s.settings.bankSize) return 999;
  const size = s.settings.bankSize + Math.max(0, s.players.length - 4) * 3;
  return size - s.players.reduce((a, pl) => a + pl.res[k], 0);
}
E.bankCount = bankCount;

/* ---------------- victory points & awards ---------------- */
E.longestRoute = function (s, p) {
  const t = topoOf(s);
  const mine = Object.keys(s.paths).filter(e => s.paths[e] === p).map(Number);
  let best = 0;
  const used = new Set();
  function dfs(vid, len) {
    if (len > best) best = len;
    const b = s.buildings[vid];
    if (len > 0 && b && b.p !== p) return;
    for (const e of t.vertices[vid].edges) {
      if (s.paths[e] !== p || used.has(e)) continue;
      used.add(e);
      const nv = t.edges[e].v[0] === vid ? t.edges[e].v[1] : t.edges[e].v[0];
      dfs(nv, len + 1);
      used.delete(e);
    }
  }
  const starts = new Set();
  mine.forEach(e => t.edges[e].v.forEach(v => starts.add(v)));
  starts.forEach(v => dfs(v, 0));
  return best;
};
function updateAwards(s) {
  const st = s.settings;
  // Longest trade route
  const lens = s.players.map((pl, i) => E.longestRoute(s, i));
  s.players.forEach((pl, i) => { pl.route = lens[i]; });
  const cur = s.awards.route;
  const max = Math.max(...lens);
  if (cur != null && lens[cur] === max && max >= st.routeMin) { /* holder keeps on ties */ }
  else {
    const top = lens.map((l, i) => i).filter(i => lens[i] === max);
    const nw = max >= st.routeMin && top.length === 1 ? top[0] : null;
    if (nw !== cur) { s.awards.route = nw; if (nw != null) log(s, pname(s, nw) + ' now has the Longest Trade Route (' + max + ').', nw); else if (cur != null) log(s, 'Nobody holds the Longest Trade Route now.'); }
  }
  // Strongest rangers
  const rs = s.players.map(pl => pl.played.ranger || 0);
  const cr = s.awards.rangers;
  const rmax = Math.max(...rs);
  if (cr != null && rs[cr] === rmax) { }
  else {
    const top = rs.map((l, i) => i).filter(i => rs[i] === rmax);
    const nw = rmax >= st.rangersMin && top.length === 1 ? top[0] : (cr != null && rs[cr] === rmax ? cr : null);
    if (nw !== cr && nw != null) { s.awards.rangers = nw; log(s, pname(s, nw) + ' now has the Strongest Rangers (' + rmax + ').', nw); }
  }
}
E.publicVP = function (s, p) {
  let vp = 0;
  Object.values(s.buildings).forEach(b => { if (b.p === p) vp += b.k === 'encl' ? 2 : 1; });
  if (s.awards.route === p) vp += 2;
  if (s.awards.rangers === p) vp += 2;
  if (s.bridge === p) vp += 2;
  const a = (s.players[p].animals || []).length;
  if (a >= 5) vp += 2; else if (a >= 3) vp += 1;
  return vp;
};
E.totalVP = (s, p) => E.publicVP(s, p) + s.players[p].cards.filter(c => c.k === 'landmark').length;
function checkWin(s) {
  if (s.phase !== 'play') return;
  const p = s.turn.p;
  if (E.totalVP(s, p) >= s.settings.vpToWin) {
    s.phase = 'over'; s.winner = p;
    log(s, '🏆 ' + pname(s, p) + ' wins with ' + E.totalVP(s, p) + ' points!', p);
  }
}

/* ---------------- dice, seasons, market ---------------- */
function rollDice(s) {
  if (s.settings.fairDice) {
    if (!s.diceDeck || s.diceDeck.length < 6) {
      s.diceDeck = [];
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) s.diceDeck.push([a, b]);
      shuffle(s.diceDeck);
    }
    return s.diceDeck.pop();
  }
  return [1 + ri(6), 1 + ri(6)];
}
function newRound(s) {
  s.round = (s.round || 0) + 1;
  if (s.settings.mod_seasons) {
    if (!s.seasonDeck || !s.seasonDeck.length) s.seasonDeck = shuffle(['normal', 'normal', 'normal', 'rains', 'drought', 'goldrush', 'fire', 'festival']);
    s.season = s.seasonDeck.pop();
    log(s, '🌦️ Season: ' + E.SEASONS[s.season].name + '. ' + E.SEASONS[s.season].text);
    if (s.season === 'festival') s.players.forEach(pl => { if (bankHas(s, 'maize', 1)) pl.res.maize++; });
  }
  if (s.settings.mod_market) {
    const base = s.settings.bankRate;
    s.market = {};
    RES.forEach(k => { s.market[k] = base; });
    const o = shuffle(RES.slice());
    s.market[o[0]] = Math.min(base, 2); s.market[o[1]] = Math.min(base, 3);
    log(s, '🧺 Musika prices: ' + E.RES_INFO[o[0]].name + ' 2-for-1, ' + E.RES_INFO[o[1]].name + ' 3-for-1 this round.');
  }
}
function produce(s, roll) {
  const t = topoOf(s);
  const want = s.players.map(() => emptyRes()), flows = [];
  s.board.hexes.forEach((h, hi) => {
    if (h.n !== roll || hi === s.board.baboon || h.hidden) return;
    const res = E.TERRAIN[h.t].res; if (!res) return;
    let mult = 1, extra = 0;
    if (s.season === 'rains' && (res === 'maize' || res === 'cattle')) mult = 2;
    if (s.season === 'drought' && (res === 'maize' || res === 'cattle')) mult = 0;
    if (s.season === 'fire' && res === 'timber') mult = 0;
    if (s.season === 'goldrush' && res === 'clay') extra = 1;
    t.hexV[hi].forEach(v => { const b = s.buildings[v]; if (b) { const n = ((b.k === 'encl' ? 2 : 1) * mult) + (mult ? extra : 0); want[b.p][res] += n; if (n) flows.push({ p: b.p, h: hi, v: +v, k: res, n }); } });
  });
  const got = [];
  RES.forEach(k => {
    const need = want.reduce((a, w) => a + w[k], 0);
    if (!need) return;
    const takers = want.filter(w => w[k] > 0).length;
    if (!bankHas(s, k, need)) {
      if (takers === 1) { const i = want.findIndex(w => w[k] > 0); want[i][k] = Math.max(0, bankCount(s, k)); }
      else { want.forEach(w => { w[k] = 0; }); log(s, 'The bank ran out of ' + E.RES_INFO[k].name + ', so nobody gets any.'); }
    }
  });
  want.forEach((w, i) => { RES.forEach(k => { s.players[i].res[k] += w[k]; s.players[i].stats.got += w[k]; }); if (total(w)) got.push(pname(s, i) + ' +' + fmtRes(w)); });
  s.turn.gains = flows.filter(f => want[f.p][f.k] > 0);
  if (got.length) log(s, got.join(' · '));
}

/* ---------------- building helpers ---------------- */
function reveal(s, hexIds, p) {
  hexIds.forEach(hi => {
    const h = s.board.hexes[hi];
    if (!h.hidden) return;
    h.hidden = false;
    const res = E.TERRAIN[h.t].res;
    let msg = pname(s, p) + ' explored ' + E.TERRAIN[h.t].name;
    if (res && bankHas(s, res, 1)) { s.players[p].res[res]++; msg += ' and found 1 ' + E.RES_INFO[res].icon; }
    log(s, msg + '.', p);
  });
}
function spot(s, vid, p) {
  if (!s.settings.mod_safari) return;
  const t = topoOf(s), pl = s.players[p];
  t.vertices[vid].hexes.forEach(hi => {
    const a = s.board.hexes[hi].animal;
    if (a && !s.board.hexes[hi].hidden && !pl.animals.includes(a)) { pl.animals.push(a); log(s, '📸 ' + pl.name + ' spotted a ' + a + ' ' + E.ANIMAL_ICON[a] + ' (' + pl.animals.length + '/5).', p); }
  });
}
function placeHome(s, p, vid) {
  s.buildings[vid] = { p, k: 'home' };
  const t = topoOf(s);
  reveal(s, t.vertices[vid].hexes, p);
  spot(s, vid, p);
}
function placePath(s, p, eid) {
  s.paths[eid] = p;
  const t = topoOf(s);
  const hs = new Set(); t.edges[eid].v.forEach(v => t.vertices[v].hexes.forEach(h => hs.add(h)));
  reveal(s, t.edges[eid].hexes, p);
}
function nextTurn(s) {
  const n = s.players.length;
  const p = (s.turn.p + 1) % n;
  s.turn = { p, n: s.turn.n + 1, rolled: false, dice: s.turn.dice, cardPlayed: false, sub: null, offer: null, started: Date.now() };
  if (p === s.firstPlayer) newRound(s);
  s.turn.deadline = s.settings.turnSeconds ? Date.now() + s.settings.turnSeconds * 1000 : null;
}
function buildDeck(s) {
  let mult = 1;
  if (s.settings.deckSize === 'double') mult = 2;
  else if (s.settings.deckSize === 'auto') mult = s.board.hexes.length > 30 ? 2 : 1;
  const d = [];
  const add = (k, n) => { for (let i = 0; i < n * mult; i++) d.push(k); };
  add('ranger', 14); add('landmark', 5); add('nhimbe', 2); add('harvest', 2); add('marketday', 2);
  return shuffle(d);
}
function stealCandidates(s) {
  const t = topoOf(s), p = s.turn.p, set = new Set();
  t.hexV[s.board.baboon].forEach(v => { const b = s.buildings[v]; if (b && b.p !== p && total(s.players[b.p].res) > 0) set.add(b.p); });
  return [...set];
}
function stealFrom(s, victim) {
  const pl = s.players[victim], bag = [];
  RES.forEach(k => { for (let i = 0; i < pl.res[k]; i++) bag.push(k); });
  if (!bag.length) return;
  const k = bag[ri(bag.length)];
  pl.res[k]--; s.players[s.turn.p].res[k]++; pl.stats.lost++; s.players[s.turn.p].stats.stolen++;
  log(s, '🐒 ' + pname(s, s.turn.p) + ' took a card from ' + pl.name + '.', s.turn.p);
  s.turn.lastSteal = { by: s.turn.p, from: victim, k, i: s.seq };
}
E.baboonOK = function (s, hi) {
  const h = s.board.hexes[hi];
  if (!h || hi === s.board.baboon || h.t === 'falls') return false;
  const fb = s.settings.friendlyBaboons;
  if (fb > 0) {
    const t = topoOf(s);
    const prot = t.hexV[hi].some(v => { const b = s.buildings[v]; return b && b.p !== s.turn.p && E.publicVP(s, b.p) < fb; });
    if (prot) return false;
  }
  return true;
};
function afterBaboonMoved(s) {
  const c = stealCandidates(s);
  if (c.length === 0) finishBaboon(s);
  else if (c.length === 1) { stealFrom(s, c[0]); finishBaboon(s); }
  else { s.turn.sub = 'steal'; s.turn.stealFrom = c; }
}
function finishBaboon(s) { s.turn.sub = null; s.turn.stealFrom = null; }
function after7(s) {
  if (!s.settings.baboons) return;
  const pend = {};
  s.players.forEach((pl, i) => { const n = total(pl.res); if (n > s.settings.discardLimit) pend[i] = Math.floor(n / 2); });
  if (Object.keys(pend).length) { s.turn.sub = 'discard'; s.turn.discard = pend; }
  else beginBaboon(s);
}
function beginBaboon(s) {
  const ok = s.board.hexes.some((h, i) => E.baboonOK(s, i));
  if (!ok) { s.turn.sub = null; log(s, 'The baboons have nowhere to go.'); return; }
  s.turn.sub = 'baboon';
}

/* ---------------- actions ---------------- */
function idxOf(s, pid) { return s.players.findIndex(p => p.pid === pid); }
E.idxOf = idxOf;
const num = (v, d) => { v = Math.floor(Number(v)); return isFinite(v) ? v : d; };
function cleanRes(r) { const o = emptyRes(); if (r && typeof r === 'object') RES.forEach(k => { o[k] = Math.max(0, num(r[k], 0)); }); return o; }

E.apply = function (s, a) {
  if (!a || typeof a !== 'object') return 'Bad action';
  const me = idxOf(s, a.pid);
  const isHost = a.pid === s.hostPid || a.host === true;
  switch (a.t) {
    case 'join': {
      if (me >= 0) { s.players[me].online = true; if (a.name) s.players[me].name = String(a.name).slice(0, 14); return null; }
      if (s.phase !== 'lobby') return 'This game has already started.';
      if (s.players.length >= s.settings.maxPlayers) return 'This room is full.';
      const used = new Set(s.players.map(p => p.color));
      const col = E.COLORS.find(c => !used.has(c.id));
      s.players.push({ pid: String(a.pid), name: String(a.name || 'Player').slice(0, 14), color: col.id, online: true, bot: !!a.bot });
      if (a.bot) s.players[s.players.length - 1].lvl = s.settings.botLevel || 'normal';
      return null;
    }
    case 'online': if (me >= 0) s.players[me].online = !!a.v; return null;
    case 'leave': {
      if (me < 0) return null;
      if (s.phase === 'lobby') { s.players.splice(me, 1); return null; }
      s.players[me].online = false; return null;
    }
    case 'kick': {
      if (!isHost) return 'Only the host can do that.';
      const k = num(a.i, -1);
      if (s.phase !== 'lobby' || !s.players[k] || s.players[k].pid === s.hostPid) return null;
      s.players.splice(k, 1); return null;
    }
    case 'addBot': {
      if (!isHost || s.phase !== 'lobby') return null;
      if (s.players.length >= s.settings.maxPlayers) return 'The room is full.';
      const names = ['Sekuru', 'Gogo', 'Tinashe', 'Rudo', 'Farai', 'Chipo', 'Tatenda'];
      const nm = names.find(n => !s.players.some(p => p.name === n)) || 'Bot';
      return E.apply(s, { t: 'join', pid: 'bot-' + Math.random().toString(36).slice(2, 8), name: nm, bot: true });
    }
    case 'botLevel': {
      if (!isHost || s.phase !== 'lobby') return null;
      const b = s.players[num(a.i, -1)];
      if (!b || !b.bot || !['easy', 'normal', 'hard', 'expert'].includes(a.lvl)) return null;
      b.lvl = a.lvl; return null;
    }
    case 'color': {
      if (me < 0 || s.phase !== 'lobby') return null;
      if (!E.COLORS.some(c => c.id === a.c)) return null;
      if (s.players.some((p, i) => i !== me && p.color === a.c)) return 'Someone already has that colour.';
      s.players[me].color = a.c; return null;
    }
    case 'settings': {
      if (!isHost || s.phase !== 'lobby') return null;
      const o = a.v || {};
      Object.keys(E.DEFAULTS).forEach(k => {
        if (!(k in o)) return;
        const d = E.DEFAULTS[k];
        if (typeof d === 'boolean') s.settings[k] = !!o[k];
        else if (typeof d === 'number') { const info = E.SETTING_INFO.find(x => x.k === k); let v = num(o[k], d); if (info) v = Math.max(info.min, Math.min(info.max, v)); s.settings[k] = v; }
        else { const info = E.SETTING_INFO.find(x => x.k === k); if (info && info.opts.some(op => op[0] === o[k])) s.settings[k] = o[k]; }
      });
      if (s.players.length > s.settings.maxPlayers) s.settings.maxPlayers = s.players.length;
      if ('botLevel' in o) s.players.forEach(pl => { if (pl.bot) pl.lvl = s.settings.botLevel; });
      return null;
    }
    case 'start': return start(s, isHost);
    case 'newGame': {
      if (!isHost) return null;
      s.phase = 'lobby'; s.board = null; s.winner = null; s.log = [];
      s.players = s.players.filter(p => p.online || p.bot);
      return null;
    }
  }
  if (me < 0) return 'You are not in this game.';
  if (s.phase === 'setup') return setupAct(s, me, a);
  if (s.phase !== 'play') return 'The game is not running.';
  return playAct(s, me, a);
};

function start(s, isHost) {
  if (!isHost) return 'Only the host can start.';
  if (s.phase !== 'lobby') return null;
  if (s.players.length < 2) return 'You need at least 2 players.';
  s.board = E.makeBoard(s.settings);
  s.buildings = {}; s.paths = {}; s.awards = { route: null, rangers: null }; s.bridge = null;
  s.deck = buildDeck(s); s.diceDeck = null; s.rollHist = {}; s.season = null; s.seasonDeck = null; s.market = null; s.round = 0; s.winner = null;
  shuffle(s.players);
  s.players.forEach(pl => {
    pl.res = emptyRes(); pl.cards = []; pl.played = { ranger: 0 }; pl.animals = []; pl.route = 0; pl.stats = { got: 0, stolen: 0, lost: 0, trades: 0 };
    const b = s.settings.startBonus === 'two' ? 2 : s.settings.startBonus === 'one' ? 1 : 0;
    RES.forEach(k => { pl.res[k] = b; });
  });
  const n = s.players.length, order = [];
  for (let i = 0; i < n; i++) order.push(i);
  for (let i = n - 1; i >= 0; i--) order.push(i);
  s.setup = { order, i: 0, step: 'home', lastV: null };
  s.phase = 'setup';
  s.log = [];
  log(s, 'The land is ready. Place your first homestead and footpath.');
  s.turn = { p: order[0], n: 0, deadline: null };
  return null;
}

function setupAct(s, me, a) {
  const st = s.setup, p = st.order[st.i];
  if (me !== p) return 'Wait for your turn.';
  if (a.t === 'place' && st.step === 'home') {
    const v = num(a.v, -1);
    if (!E.canHome(s, p, v, true)) return 'You can\'t build there. Homesteads need a free corner with no building next to it.';
    placeHome(s, p, v);
    const second = st.i >= s.players.length;
    const sr = s.settings.setupResources;
    if (sr === 'both' || (sr === 'second' && second)) {
      const got = emptyRes();
      topoOf(s).vertices[v].hexes.forEach(hi => { const h = s.board.hexes[hi]; const r = E.TERRAIN[h.t].res; if (r && !h.hidden) got[r]++; });
      RES.forEach(k => { s.players[p].res[k] += got[k]; });
      log(s, pname(s, p) + ' built a homestead and collected ' + fmtRes(got) + '.', p);
    } else log(s, pname(s, p) + ' built a homestead.', p);
    st.step = 'path'; st.lastV = v; return null;
  }
  if (a.t === 'place' && st.step === 'path') {
    const e = num(a.e, -1);
    if (!E.canPath(s, p, e, st.lastV)) return 'Footpaths must start at the homestead you just built.';
    placePath(s, p, e);
    st.i++; st.step = 'home'; st.lastV = null;
    if (st.i >= st.order.length) {
      s.phase = 'play'; s.firstPlayer = st.order[0];
      s.turn = { p: s.firstPlayer, n: 1, rolled: false, dice: null, cardPlayed: false, sub: null, offer: null };
      s.turn.deadline = s.settings.turnSeconds ? Date.now() + s.settings.turnSeconds * 1000 : null;
      updateAwards(s);
      log(s, 'Setup done. ' + pname(s, s.firstPlayer) + ' rolls first.');
      newRound(s);
    } else s.turn = { p: st.order[st.i], n: 0, deadline: null };
    return null;
  }
  return 'Place your homestead, then a footpath.';
}

function playAct(s, me, a) {
  const T = s.turn, cur = T.p, pl = s.players[me];
  // actions anyone may take
  if (a.t === 'discard') {
    if (T.sub !== 'discard' || !T.discard || T.discard[me] == null) return null;
    const r = cleanRes(a.res);
    if (total(r) !== T.discard[me]) return 'Choose exactly ' + T.discard[me] + ' cards to give up.';
    if (!E.canAfford(pl.res, r)) return 'You don\'t have those cards.';
    RES.forEach(k => { pl.res[k] -= r[k]; });
    log(s, pl.name + ' lost ' + total(r) + ' cards to the baboons.', me);
    delete T.discard[me];
    if (!Object.keys(T.discard).length) { T.discard = null; beginBaboon(s); }
    return null;
  }
  if (a.t === 'respond') {
    if (!T.offer || me === cur) return null;
    if (a.accept && !E.canAfford(pl.res, T.offer.get)) return 'You don\'t have what they want.';
    T.offer.resp[me] = a.accept ? 'yes' : 'no';
    return null;
  }
  if (me !== cur) return 'It\'s not your turn.';
  if (T.sub === 'discard') return 'Waiting for players to give cards to the baboons.';
  if (a.t === 'moveBaboon') {
    if (T.sub !== 'baboon') return null;
    const h = num(a.h, -1);
    if (!E.baboonOK(s, h)) return 'The baboons can\'t go there.';
    s.board.baboon = h;
    log(s, '🐒 ' + pl.name + ' sent the baboons to ' + E.TERRAIN[s.board.hexes[h].t].name + (s.board.hexes[h].n ? ' (' + s.board.hexes[h].n + ')' : '') + '.', me);
    afterBaboonMoved(s); checkWin(s); return null;
  }
  if (a.t === 'steal') {
    if (T.sub !== 'steal') return null;
    const v = num(a.p, -1);
    if (!T.stealFrom.includes(v)) return 'Pick someone next to the baboons.';
    stealFrom(s, v); finishBaboon(s); return null;
  }
  if (T.sub === 'baboon' || T.sub === 'steal') return 'Move the baboons first.';
  if (T.sub === 'nhimbe') {
    if (a.t === 'build' && a.k === 'path') {
      const e = num(a.at, -1);
      if (!E.canPath(s, me, e)) return 'Footpaths must connect to your network.';
      if (piecesUsed(s, me).path >= limits(s).path) { T.sub = null; return 'No footpaths left.'; }
      placePath(s, me, e); T.nhimbe--; log(s, pl.name + ' built a free footpath.', me);
      if (T.nhimbe <= 0) T.sub = null;
      updateAwards(s); checkWin(s); return null;
    }
    if (a.t === 'nhimbeDone') { T.sub = null; return null; }
    return 'Place your free footpaths first (or tap Done).';
  }
  if (T.sub === 'harvest') {
    if (a.t !== 'harvest') return 'Choose your 2 resources.';
    const r = cleanRes(a.res);
    if (total(r) !== 2) return 'Choose 2 resources.';
    if (!RES.every(k => bankHas(s, k, r[k]))) return 'The bank doesn\'t have enough.';
    RES.forEach(k => { pl.res[k] += r[k]; });
    T.sub = null; log(s, pl.name + ' had a good harvest: ' + fmtRes(r) + '.', me); return null;
  }
  if (T.sub === 'marketday') {
    if (a.t !== 'marketday' || !RES.includes(a.res)) return 'Pick a resource.';
    let n = 0;
    s.players.forEach((o, i) => { if (i !== me) { n += o.res[a.res]; o.res[a.res] = 0; } });
    pl.res[a.res] += n; T.sub = null;
    log(s, '💰 Mukando payout! ' + pl.name + ' collected ' + n + ' ' + E.RES_INFO[a.res].icon + ' from everyone.', me); return null;
  }

  switch (a.t) {
    case 'roll': {
      if (T.rolled) return 'You already rolled.';
      T.offer = null;
      const d = rollDice(s); T.dice = d; T.rolled = true; T.rollSeq = s.seq + 1; T.gains = [];
      s.rollHist[d[0] + d[1]] = (s.rollHist[d[0] + d[1]] || 0) + 1;
      const sum = d[0] + d[1];
      log(s, '🎲 ' + pl.name + ' rolled ' + sum + '.', me);
      if (sum === 7) after7(s); else produce(s, sum);
      return null;
    }
    case 'build': {
      if (!T.rolled) return 'Roll first.';
      const k = a.k, lim = limits(s), used = piecesUsed(s, me);
      if (k === 'path') {
        const e = num(a.at, -1);
        if (!E.canAfford(pl.res, E.COST.path)) return 'A footpath costs 1 🪵 and 1 🧱.';
        if (used.path >= lim.path) return 'You have no footpaths left.';
        if (!E.canPath(s, me, e)) return 'Footpaths must connect to your network.';
        pay(s, me, E.COST.path); placePath(s, me, e); log(s, pl.name + ' built a footpath.', me);
      } else if (k === 'home') {
        const v = num(a.at, -1);
        if (!E.canAfford(pl.res, E.COST.home)) return 'A homestead costs 🪵 🧱 🐄 🌽.';
        if (used.home >= lim.home) return 'You have no homesteads left. Upgrade one to a Great Enclosure.';
        if (!E.canHome(s, me, v, false)) return 'Homesteads need a free corner on your footpath, with no building next to it.';
        pay(s, me, E.COST.home); placeHome(s, me, v); log(s, pl.name + ' built a homestead.', me);
      } else if (k === 'encl') {
        const v = num(a.at, -1);
        if (!E.canAfford(pl.res, E.COST.encl)) return 'A Great Enclosure costs 2 🌽 and 3 🪨.';
        if (used.encl >= lim.encl) return 'You have no Great Enclosures left.';
        const b = s.buildings[v];
        if (!b || b.p !== me || b.k !== 'home') return 'Upgrade one of your own homesteads.';
        pay(s, me, E.COST.encl); b.k = 'encl'; log(s, pl.name + ' raised a Great Enclosure.', me);
      } else if (k === 'bridge') {
        if (!s.settings.mod_falls || s.bridge != null) return 'The Falls Bridge is already built.';
        const fi = s.board.hexes.findIndex(h => h.t === 'falls');
        const touch = topoOf(s).hexV[fi].some(v => s.buildings[v] && s.buildings[v].p === me);
        if (!touch) return 'You need a building on the Falls first.';
        if (!E.canAfford(pl.res, E.COST.bridge)) return 'The bridge costs 2 🪵, 2 🧱 and 1 🪨.';
        pay(s, me, E.COST.bridge); s.bridge = me; log(s, '🌉 ' + pl.name + ' built the Falls Bridge (+2 points)!', me);
      } else return 'Unknown build.';
      updateAwards(s); checkWin(s); return null;
    }
    case 'buyCard': {
      if (!T.rolled) return 'Roll first.';
      if (!s.deck.length) return 'The Indaba deck is empty.';
      if (!E.canAfford(pl.res, E.COST.card)) return 'An Indaba card costs 🐄 🌽 🪨.';
      pay(s, me, E.COST.card);
      const k = s.deck.pop();
      pl.cards.push({ k, t: T.n, name: k === 'landmark' ? E.LANDMARKS[ri(E.LANDMARKS.length)] : null });
      log(s, pl.name + ' bought an Indaba card.', me);
      checkWin(s); return null;
    }
    case 'play': {
      if (T.cardPlayed) return 'You can play one Indaba card per turn.';
      const ci = pl.cards.findIndex(c => c.k === a.k && (s.settings.cardsSameTurn || c.t !== T.n));
      if (a.k === 'landmark') return 'Landmarks count automatically.';
      if (ci < 0) return pl.cards.some(c => c.k === a.k) ? 'You can\'t play a card the turn you buy it.' : 'You don\'t have that card.';
      if (a.k !== 'ranger' && !T.rolled) return 'Roll first. Only Rangers can be played before rolling.';
      pl.cards.splice(ci, 1); T.cardPlayed = true;
      const nm = E.CARDS[a.k].name;
      log(s, pl.name + ' played ' + nm + '.', me);
      if (a.k === 'ranger') { pl.played.ranger++; updateAwards(s); if (s.settings.baboons) beginBaboon(s); checkWin(s); }
      else if (a.k === 'nhimbe') { T.sub = 'nhimbe'; T.nhimbe = 2; if (!E.legal(s, me).path.length) T.sub = null; }
      else if (a.k === 'harvest') { T.sub = 'harvest'; if (RES.reduce((n, k) => n + Math.min(2, bankCount(s, k)), 0) < 2) { T.sub = null; log(s, 'The bank was too empty for a harvest.'); } }
      else if (a.k === 'marketday') T.sub = 'marketday';
      return null;
    }
    case 'bank': {
      if (!T.rolled) return 'Roll first.';
      const give = a.give, get = a.get;
      if (!RES.includes(give) || !RES.includes(get) || give === get) return 'Pick two different resources.';
      const rate = E.tradeRates(s, me)[give];
      const times = Math.max(1, num(a.n, 1));
      if (pl.res[give] < rate * times) return 'You need ' + rate * times + ' ' + E.RES_INFO[give].icon + '.';
      if (!bankHas(s, get, times)) return 'The bank is out of ' + E.RES_INFO[get].name + '.';
      pl.res[give] -= rate * times; pl.res[get] += times;
      log(s, pl.name + ' traded ' + rate * times + ' ' + E.RES_INFO[give].icon + ' with the bank for ' + times + ' ' + E.RES_INFO[get].icon + '.', me);
      return null;
    }
    case 'offer': {
      if (!T.rolled) return 'Roll first.';
      const give = cleanRes(a.give), get = cleanRes(a.get);
      if (!total(give) || !total(get)) return 'Choose what you give and what you want.';
      if (!E.canAfford(pl.res, give)) return 'You don\'t have those cards.';
      T.offer = { give, get, resp: {}, id: s.seq + 1, at: Date.now() }; T.offers = (T.offers || 0) + 1;
      log(s, pl.name + ' offers ' + fmtRes(give) + ' for ' + fmtRes(get) + '.', me);
      return null;
    }
    case 'cancelOffer': T.offer = null; return null;
    case 'acceptOffer': {
      const o = T.offer, w = num(a.with, -1);
      if (!o || o.resp[w] !== 'yes') return 'That player hasn\'t accepted.';
      const other = s.players[w];
      if (!E.canAfford(pl.res, o.give) || !E.canAfford(other.res, o.get)) { o.resp[w] = 'no'; return 'Someone no longer has the cards.'; }
      RES.forEach(k => { pl.res[k] += o.get[k] - o.give[k]; other.res[k] += o.give[k] - o.get[k]; });
      pl.stats.trades++; other.stats.trades++;
      log(s, '🤝 ' + pl.name + ' traded ' + fmtRes(o.give) + ' to ' + other.name + ' for ' + fmtRes(o.get) + '.', me);
      T.offer = null; return null;
    }
    case 'end': {
      if (!T.rolled) return 'Roll first.';
      nextTurn(s); return null;
    }
  }
  return 'Unknown action.';
}

/* Host calls this when a turn timer runs out: take the simplest legal step. */
E.timeout = function (s) {
  if (s.phase === 'setup') { const p = s.setup.order[s.setup.i]; const m = E.botMove(s, p); if (m) E.apply(s, Object.assign({ pid: s.players[p].pid }, m)); return; }
  if (s.phase !== 'play') return;
  const T = s.turn;
  if (T.sub === 'discard') { Object.keys(T.discard || {}).forEach(i => { const m = E.botMove(s, +i); if (m) E.apply(s, Object.assign({ pid: s.players[+i].pid }, m)); }); return; }
  const pid = s.players[T.p].pid;
  if (T.sub) { const m = E.botMove(s, T.p); if (m) E.apply(s, Object.assign({ pid }, m)); return; }
  if (!T.rolled) { E.apply(s, { t: 'roll', pid }); return; }
  log(s, '⏱️ Time ran out for ' + pname(s, T.p) + '.');
  E.apply(s, { t: 'end', pid });
};

/* Who must act right now (for bots, timers and the UI). */
E.waitingOn = function (s) {
  if (s.phase === 'setup') return [s.setup.order[s.setup.i]];
  if (s.phase !== 'play') return [];
  if (s.turn.sub === 'discard') return Object.keys(s.turn.discard || {}).map(Number);
  return [s.turn.p];
};

/* ---------------- computer players ---------------- */
function vScore(s, vid, p) {
  const t = topoOf(s), v = t.vertices[vid];
  let sc = 0; const kinds = new Set();
  v.hexes.forEach(hi => { const h = s.board.hexes[hi]; if (h.hidden) { sc += 2; return; } const r = E.TERRAIN[h.t].res; if (r && h.n) { sc += PIPS[h.n] * (r === 'granite' || r === 'maize' ? 1.15 : 1); kinds.add(r); } if (h.animal) sc += 0.7; });
  sc += kinds.size * 0.8;
  const port = vertexPort(s, vid); if (port) sc += 1.2;
  if (vid in {} || hexIsLand(s)) { }
  return sc;
}
function need(pl, cost) { const n = {}; RES.forEach(k => { const d = (cost[k] || 0) - pl.res[k]; if (d > 0) n[k] = d; }); return n; }
E.botMove = function (s, p) {
  const pl = s.players[p], lv = lvlOf(s, p);
  if (lv >= 2) return smartMove(s, p, lv);
  const noise = lv === 0 ? 5 : 0.3;
  if (s.phase === 'setup') {
    const L = E.legal(s, p);
    if (s.setup.step === 'home') { let best = null, bs = -1; L.home.forEach(v => { const sc = vScore(s, v, p) + E.rand() * noise; if (sc > bs) { bs = sc; best = v; } }); return { t: 'place', v: best }; }
    const t = topoOf(s);
    let best = L.path[0], bs = -1;
    L.path.forEach(e => { const far = t.edges[e].v.find(v => v !== s.setup.lastV); const sc = Math.max(0, ...t.vertices[far].adj.filter(x => E.canHome(s, p, x, true)).map(x => vScore(s, x, p))) + E.rand() * 0.2; if (sc > bs) { bs = sc; best = e; } });
    return { t: 'place', e: best };
  }
  if (s.phase !== 'play') return null;
  const T = s.turn;
  if (T.sub === 'discard') {
    const n = T.discard && T.discard[p]; if (!n) return null;
    const r = emptyRes(), h = Object.assign({}, pl.res);
    for (let i = 0; i < n; i++) { const k = RES.slice().sort((a, b) => h[b] - h[a])[0]; h[k]--; r[k]++; }
    return { t: 'discard', res: r };
  }
  if (p !== T.p) {
    if (T.offer && T.offer.resp[p] == null) {
      const o = T.offer, tgt = botTarget(s, p), nd = need(pl, tgt);
      const leader = E.publicVP(s, T.p) >= s.settings.vpToWin - 2;
      const helps = RES.some(k => o.give[k] && nd[k]);
      const hurts = RES.some(k => o.get[k] && pl.res[k] - o.get[k] < (tgt[k] || 0));
      const generous = total(o.give) > total(o.get) && (!hurts || total(o.give) >= 2 * total(o.get));
      const spare = RES.every(k => !o.get[k] || pl.res[k] - o.get[k] >= 2);
      const fair = total(o.give) >= total(o.get) && !hurts && spare && E.rand() < .5;
      const ok = E.canAfford(pl.res, o.get) && (!leader || lv === 0) && ((helps && !hurts && total(o.give) >= total(o.get)) || generous || fair || (lv === 0 && E.rand() < .35));
      return { t: 'respond', accept: ok };
    }
    return null;
  }
  const t = topoOf(s);
  if (T.sub === 'baboon') {
    let best = null, bs = -1e9;
    s.board.hexes.forEach((h, hi) => {
      if (!E.baboonOK(s, hi)) return;
      let sc = 0;
      t.hexV[hi].forEach(v => { const b = s.buildings[v]; if (!b) return; const w = (h.n ? PIPS[h.n] : 0) * (b.k === 'encl' ? 2 : 1); sc += b.p === p ? -3 * w - 5 : w + 2 * E.publicVP(s, b.p) + (E.publicVP(s, b.p) >= s.settings.vpToWin - 2 ? 12 : 0); });
      sc += E.rand() * 0.5;
      if (sc > bs) { bs = sc; best = hi; }
    });
    return { t: 'moveBaboon', h: best };
  }
  if (T.sub === 'steal') { const c = T.stealFrom.slice().sort((a, b) => E.totalVP(s, b) - E.totalVP(s, a)); return { t: 'steal', p: c[0] }; }
  if (T.sub === 'nhimbe') { const L = E.legal(s, p); return L.path.length ? { t: 'build', k: 'path', at: pickPath(s, p, L.path) } : { t: 'nhimbeDone' }; }
  if (T.sub === 'harvest') {
    const r = emptyRes(); const n = need(pl, E.COST.home); const ks = Object.keys(n).concat(['granite', 'maize'], RES);
    let left = 2; for (const k of ks) { while (left > 0 && bankCount(s, k) > r[k]) { r[k]++; left--; if (ks.length > 1) break; } if (!left) break; }
    return { t: 'harvest', res: r };
  }
  if (T.sub === 'marketday') { const sums = {}; RES.forEach(k => { sums[k] = s.players.reduce((a, o, i) => a + (i === p ? 0 : o.res[k]), 0); }); return { t: 'marketday', res: RES.slice().sort((a, b) => sums[b] - sums[a])[0] }; }
  if (T.offer) {
    const o = T.offer, yes = Object.keys(o.resp).filter(i => o.resp[i] === 'yes').map(Number);
    if (yes.length) { yes.sort((a, b) => E.publicVP(s, a) - E.publicVP(s, b)); return { t: 'acceptOffer', with: yes[0] }; }
    const others = s.players.length - 1;
    if (Object.keys(o.resp).length >= others || Date.now() - (o.at || 0) > 6000) return { t: 'cancelOffer' };
    return null;
  }
  if (!T.rolled) {
    const hasR = pl.cards.some(c => c.k === 'ranger' && c.t !== T.n);
    if (hasR && !T.cardPlayed && t.hexV[s.board.baboon].some(v => s.buildings[v] && s.buildings[v].p === p)) return { t: 'play', k: 'ranger' };
    return { t: 'roll' };
  }
  const L = E.legal(s, p), lim = limits(s), used = piecesUsed(s, p);
  if (s.settings.mod_falls && s.bridge == null && E.canAfford(pl.res, E.COST.bridge)) {
    const fi = s.board.hexes.findIndex(h => h.t === 'falls');
    if (fi >= 0 && t.hexV[fi].some(v => s.buildings[v] && s.buildings[v].p === p)) return { t: 'build', k: 'bridge' };
  }
  if (E.canAfford(pl.res, E.COST.encl) && L.encl.length && used.encl < lim.encl) { const v = L.encl.slice().sort((a, b) => vScore(s, b, p) - vScore(s, a, p))[0]; return { t: 'build', k: 'encl', at: v }; }
  if (E.canAfford(pl.res, E.COST.home) && L.home.length && used.home < lim.home) { const v = L.home.slice().sort((a, b) => vScore(s, b, p) - vScore(s, a, p))[0]; return { t: 'build', k: 'home', at: v }; }
  const playable = pl.cards.filter(c => c.k !== 'landmark' && (s.settings.cardsSameTurn || c.t !== T.n));
  if (!T.cardPlayed && playable.length) {
    const onMe = t.hexV[s.board.baboon].some(v => s.buildings[v] && s.buildings[v].p === p);
    const othersR = Math.max(0, ...s.players.map((o, i) => i === p ? 0 : o.played.ranger));
    const wantRanger = s.settings.baboons && (onMe || (pl.played.ranger + 1 >= s.settings.rangersMin && pl.played.ranger + 1 > othersR) || pl.cards.filter(c => c.k === 'ranger').length >= 2);
    const bestPile = Math.max(...RES.map(k => s.players.reduce((a, o, i) => a + (i === p ? 0 : o.res[k]), 0)));
    const c = playable.find(c => (c.k === 'nhimbe' && L.path.length) || c.k === 'harvest' || (c.k === 'marketday' && bestPile >= 4) || (c.k === 'ranger' && wantRanger));
    if (c) return { t: 'play', k: c.k };
  }
  if (!L.home.length && E.canAfford(pl.res, E.COST.path) && L.path.length && used.path < lim.path) return { t: 'build', k: 'path', at: pickPath(s, p, L.path) };
  if (E.canAfford(pl.res, E.COST.card) && s.deck.length && (total(pl.res) > 5 || used.home >= lim.home)) return { t: 'buyCard' };
  if (lv === 0 && E.rand() < 0.45) return { t: 'end' };
  // ask the table for a swap first, then fall back to the bank
  if (!T.offers && !T.noOffer) {
    if (E.rand() < 0.4) T.noOffer = true;
    const tgt = botTarget(s, p), nd = need(pl, tgt), miss = Object.keys(nd);
    const missN = miss.reduce((a, k) => a + nd[k], 0);
    if (!T.noOffer && missN === 1) {
      const spare = RES.filter(k => !nd[k] && pl.res[k] - (tgt[k] || 0) >= 1).sort((a, b) => pl.res[b] - pl.res[a])[0];
      if (spare) { const give = emptyRes(), get = emptyRes(); give[spare] = 1; get[miss[0]] = 1; return { t: 'offer', give, get }; }
    }
  }
  // longest trade route push
  if (E.canAfford(pl.res, E.COST.path) && L.path.length && used.path < lim.path && total(pl.res) >= 4) {
    const lead = Math.max(...s.players.map((o, i) => i === p ? 0 : o.route || 0));
    if ((pl.route || 0) + 2 >= Math.max(lead, s.settings.routeMin - 1) && s.awards.route !== p) return { t: 'build', k: 'path', at: pickPath(s, p, L.path) };
  }
  // bank trade towards the next build
  const target = L.encl.length && used.encl < lim.encl && pl.res.granite + pl.res.maize >= 3 ? E.COST.encl : L.home.length ? E.COST.home : E.COST.path;
  const n = need(pl, target), rates = E.tradeRates(s, p);
  const want = Object.keys(n)[0];
  if (want) {
    const give = RES.filter(k => k !== want && pl.res[k] - (target[k] || 0) >= rates[k]).sort((a, b) => pl.res[b] - pl.res[a])[0];
    if (give && bankHas(s, want, 1)) return { t: 'bank', give, get: want };
  }
  return { t: 'end' };
};
function botTarget(s, p) {
  const pl = s.players[p], L = E.legal(s, p), lim = limits(s), used = piecesUsed(s, p);
  if (L.encl.length && used.encl < lim.encl && pl.res.granite + pl.res.maize >= 3) return E.COST.encl;
  if (L.home.length && used.home < lim.home) return E.COST.home;
  if (L.encl.length && used.encl < lim.encl) return E.COST.encl;
  return E.COST.card;
}
function pickPath(s, p, list) {
  const t = topoOf(s);
  let best = list[0], bs = -1e9;
  list.forEach(e => {
    let sc = E.rand() * 0.5;
    t.edges[e].v.forEach(v => { if (E.canHome(s, p, v, true)) sc += vScore(s, v, p); t.vertices[v].adj.forEach(x => { if (E.canHome(s, p, x, true)) sc += vScore(s, x, p) * 0.4; }); });
    if (sc > bs) { bs = sc; best = e; }
  });
  return best;
}

/* ---------------- smarter computer players (Hard / Expert) ---------------- */
const LVL = { easy: 0, normal: 1, hard: 2, expert: 3 };
function lvlOf(s, p) { const l = s.players[p].lvl; return l in LVL ? LVL[l] : 1; }
E.botLevel = lvlOf;
const scCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
// scarce resources are worth more: weight = average pips / this resource's pips on the board
function scarcity(s) {
  if (scCache && scCache.has(s.board)) return scCache.get(s.board);
  const pips = {}; RES.forEach(k => { pips[k] = 0.5; });
  s.board.hexes.forEach(h => { const r = E.TERRAIN[h.t] && E.TERRAIN[h.t].res; if (r && h.n) pips[r] += PIPS[h.n]; });
  const avg = RES.reduce((a, k) => a + pips[k], 0) / RES.length, w = {};
  RES.forEach(k => { w[k] = Math.max(0.75, Math.min(1.6, Math.sqrt(avg / pips[k]))); });
  if (scCache) scCache.set(s.board, w);
  return w;
}
// expected cards per round for player p, by resource
function production(s, p) {
  const t = topoOf(s), out = emptyRes(), n = Math.max(2, s.players.length);
  Object.keys(s.buildings).forEach(v => {
    const b = s.buildings[v]; if (b.p !== p) return;
    t.vertices[+v].hexes.forEach(hi => {
      const h = s.board.hexes[hi]; if (h.hidden || hi === s.board.baboon || !h.n) return;
      const r = E.TERRAIN[h.t].res; if (r) out[r] += PIPS[h.n] / 36 * (b.k === 'encl' ? 2 : 1) * n;
    });
  });
  return out;
}
function smartV(s, vid, p, lv, prod) {
  const t = topoOf(s), v = t.vertices[vid], w = scarcity(s);
  prod = prod || production(s, p);
  const early = piecesUsed(s, p).home < 2;
  let sc = 0; const kinds = new Set();
  v.hexes.forEach(hi => {
    const h = s.board.hexes[hi]; if (h.hidden) { sc += 2; return; }
    const r = E.TERRAIN[h.t].res; if (!r || !h.n) return;
    let val = PIPS[h.n] * w[r];
    if (prod[r] > 1.2) val *= 0.85; else if (prod[r] < 0.05) val *= 1.2;
    if (early && (r === 'timber' || r === 'clay')) val *= 1.1;
    if (hi === s.board.baboon) val *= 0.5;
    sc += val; kinds.add(r); if (h.animal) sc += 0.5;
  });
  sc += kinds.size * 0.7;
  const port = vertexPort(s, vid);
  if (port === 'any') sc += 1.4;
  else if (port) {
    let mine = prod[port] * 3;
    v.hexes.forEach(hi => { const h = s.board.hexes[hi]; if (h.n && E.TERRAIN[h.t].res === port) mine += PIPS[h.n] / 2; });
    sc += 0.6 + Math.min(3, mine * 0.7);
  }
  if (lv >= 3) { // room to grow: the best free spot two steps away
    let best = 0;
    v.adj.forEach(a => t.vertices[a].adj.forEach(b => { if (b !== vid && E.canHome(s, p, b, true) && !v.adj.includes(b)) {
      let q = 0; t.vertices[b].hexes.forEach(hi => { const h = s.board.hexes[hi]; if (h.n && E.TERRAIN[h.t].res) q += PIPS[h.n]; }); best = Math.max(best, q); } }));
    sc += best * 0.12;
  }
  return sc;
}
// shortest free route from my network to the best open homestead spot
function pathGoal(s, p, lv) {
  const t = topoOf(s), dist = new Map(), first = new Map(), q = [];
  t.vertices.forEach(v => {
    const b = s.buildings[v.id];
    if ((b && b.p === p) || ((!b) && v.edges.some(e => s.paths[e] === p))) { dist.set(v.id, 0); q.push(v.id); }
  });
  while (q.length) {
    const u = q.shift(), d = dist.get(u); if (d >= 4) continue;
    t.vertices[u].edges.forEach(eid => {
      if (s.paths[eid] != null) return;
      const e = t.edges[eid], w = e.v[0] === u ? e.v[1] : e.v[0];
      if (dist.has(w) || (s.buildings[w] && s.buildings[w].p !== p)) return;
      dist.set(w, d + 1); first.set(w, d === 0 ? eid : first.get(u)); q.push(w);
    });
  }
  const prod = production(s, p);
  let best = null, bs = -1;
  dist.forEach((d, v) => {
    if (d < 1 || !E.canHome(s, p, v, true)) return;
    const val = smartV(s, v, p, lv, prod), sc = val / (d + 0.7);
    if (sc > bs) { bs = sc; best = { v, d, e: first.get(v), val }; }
  });
  if (best && !E.canPath(s, p, best.e)) best = null;
  return best;
}
function deficit(res, cost) { const d = {}; RES.forEach(k => { const x = (cost[k] || 0) - (res[k] || 0); if (x > 0) d[k] = x; }); return d; }
function turnsFor(s, p, cost, prod) {
  const pl = s.players[p], d = deficit(pl.res, cost), dn = total(d); if (!dn) return 0;
  const rates = E.tradeRates(s, p);
  let cap = 0; RES.forEach(k => { if (!d[k]) cap += Math.floor(Math.max(0, pl.res[k] - (cost[k] || 0)) / rates[k]); });
  if (cap >= dn) return 0.2;
  let worst = 0; RES.forEach(k => { if (d[k]) worst = Math.max(worst, d[k] / Math.max(prod[k], 0.12)); });
  return Math.min(12, worst * (dn - cap) / dn);
}
function smartPlan(s, p, lv) {
  const L = E.legal(s, p), lim = limits(s), used = piecesUsed(s, p), prod = production(s, p), t = topoOf(s);
  const opts = [];
  if (L.encl.length && used.encl < lim.encl) {
    const pips = Math.max(...L.encl.map(v => t.vertices[v].hexes.reduce((a, hi) => { const h = s.board.hexes[hi]; return a + (h.n && E.TERRAIN[h.t].res ? PIPS[h.n] : 0); }, 0)));
    opts.push({ k: 'encl', cost: E.COST.encl, val: 1.15 + pips * 0.07 });
  }
  if (used.home < lim.home) {
    if (L.home.length) { const bv = Math.max(...L.home.map(v => smartV(s, v, p, lv, prod))); opts.push({ k: 'home', cost: E.COST.home, val: 1.2 + bv * 0.06 }); }
    else if (used.path < lim.path) { const g = pathGoal(s, p, lv); if (g) opts.push({ k: 'path', goal: g, cost: E.COST.path, val: (1.2 + g.val * 0.06) / (1 + 0.55 * g.d) * 1.6 }); }
  }
  if (s.deck.length) opts.push({ k: 'card', cost: E.COST.card, val: lv >= 3 ? 0.7 : 0.55 });
  let best = null, bs = -1;
  opts.forEach(o => { o.eta = turnsFor(s, p, o.cost, prod); const sc = o.val / (1 + o.eta); if (sc > bs) { bs = sc; best = o; } });
  return best || { k: 'none', cost: {} };
}
// one bank/port trade that moves toward a cost, using only spare cards
function tradeToward(s, p, cost, force) {
  const pl = s.players[p], d = deficit(pl.res, cost), dn = total(d); if (!dn) return null;
  const rates = E.tradeRates(s, p), w = scarcity(s);
  const spare = k => Math.max(0, pl.res[k] - (cost[k] || 0));
  let cap = 0; RES.forEach(k => { if (!d[k]) cap += Math.floor(spare(k) / rates[k]); });
  if (cap < dn && !force) return null;
  const give = RES.filter(k => !d[k] && spare(k) >= rates[k]).sort((a, b) => (spare(b) / rates[b]) - (spare(a) / rates[a]) || w[a] - w[b])[0];
  const want = Object.keys(d).filter(k => bankHas(s, k, 1)).sort((a, b) => d[b] - d[a])[0];
  return give && want ? { t: 'bank', give, get: want } : null;
}
function threat(s, i) { // how close someone is to winning (public info + a guess at hidden cards)
  const pl = s.players[i];
  return E.publicVP(s, i) + (pl.cards ? pl.cards.length * 0.25 : 0);
}
function smartMove(s, p, lv) {
  const pl = s.players[p], t = topoOf(s), win = s.settings.vpToWin;
  if (s.phase === 'setup') {
    const L = E.legal(s, p), prod = production(s, p);
    if (s.setup.step === 'home') {
      const raw = L.home.map(v => ({ v, sc: smartV(s, v, p, lv, prod) }));
      let best = null, bs = -1e9; raw.forEach(o => { const sc = o.sc + E.rand() * 0.15; if (sc > bs) { bs = sc; best = o.v; } }); return { t: 'place', v: best };
    }
    let best = L.path[0], bs = -1e9;
    L.path.forEach(e => { const far = t.edges[e].v.find(v => v !== s.setup.lastV); const sc = Math.max(0, ...t.vertices[far].adj.filter(x => E.canHome(s, p, x, true)).map(x => smartV(s, x, p, lv, prod))) + E.rand() * 0.1; if (sc > bs) { bs = sc; best = e; } });
    return { t: 'place', e: best };
  }
  if (s.phase !== 'play') return null;
  const T = s.turn;
  if (T.sub === 'discard') {
    const n = T.discard && T.discard[p]; if (!n) return null;
    const plan = smartPlan(s, p, lv), keep = plan.cost || {}, w = scarcity(s);
    const r = emptyRes(), h = Object.assign({}, pl.res);
    for (let i = 0; i < n; i++) { const k = RES.filter(k => h[k] > 0).sort((a, b) => (h[b] - (keep[b] || 0)) - (h[a] - (keep[a] || 0)) || w[a] - w[b])[0]; h[k]--; r[k]++; }
    return { t: 'discard', res: r };
  }
  if (p !== T.p) {
    if (!T.offer || T.offer.resp[p] != null) return null;
    const o = T.offer;
    if (!E.canAfford(pl.res, o.get)) return { t: 'respond', accept: false };
    if (threat(s, T.p) >= win - (lv >= 3 ? 3 : 2)) return { t: 'respond', accept: false };
    if (lv >= 3 && threat(s, T.p) > threat(s, p) + 1 && total(o.give) <= total(o.get)) return { t: 'respond', accept: false };
    const plan = smartPlan(s, p, lv), cost = plan.cost || {};
    const after = Object.assign({}, pl.res); RES.forEach(k => { after[k] += (o.give[k] || 0) - (o.get[k] || 0); });
    const before = total(deficit(pl.res, cost)), aft = total(deficit(after, cost));
    const gain = total(o.give) - total(o.get);
    const ok = aft < before && gain >= 0 || (aft <= before && gain >= 1) || (aft < before && gain >= -1 && lv === 2) || (aft === before && gain === 0 && E.rand() < (lv >= 3 ? 0 : 0.2));
    return { t: 'respond', accept: !!ok };
  }
  if (T.sub === 'baboon') {
    const w = scarcity(s);
    let best = null, bs = -1e9;
    s.board.hexes.forEach((h, hi) => {
      if (!E.baboonOK(s, hi)) return;
      const r = E.TERRAIN[h.t].res;
      let sc = 0; const victims = new Set();
      t.hexV[hi].forEach(v => {
        const b = s.buildings[v]; if (!b) return;
        const wt = (h.n ? PIPS[h.n] : 0) * (b.k === 'encl' ? 2 : 1) * (r ? w[r] : 1);
        if (b.p === p) { sc -= 3 * wt + 6; return; }
        const th = threat(s, b.p);
        sc += wt * (1 + th / win * 2) + (th >= win - 2 ? 10 : 0); victims.add(b.p);
      });
      if ([...victims].some(i => total(s.players[i].res) > 0)) sc += 2;
      sc += E.rand() * 0.3;
      if (sc > bs) { bs = sc; best = hi; }
    });
    return { t: 'moveBaboon', h: best };
  }
  if (T.sub === 'steal') { const c = T.stealFrom.slice().sort((a, b) => (total(s.players[b].res) + 2 * threat(s, b)) - (total(s.players[a].res) + 2 * threat(s, a))); return { t: 'steal', p: c[0] }; }
  if (T.sub === 'nhimbe') {
    const L = E.legal(s, p); if (!L.path.length) return { t: 'nhimbeDone' };
    const g = pathGoal(s, p, lv); return { t: 'build', k: 'path', at: g ? g.e : pickPath(s, p, L.path) };
  }
  if (T.sub === 'harvest') {
    const plan = smartPlan(s, p, lv), d = deficit(pl.res, plan.cost || {}), r = emptyRes(), w = scarcity(s);
    let left = 2;
    Object.keys(d).forEach(k => { while (left && d[k] > r[k] && bankCount(s, k) > r[k]) { r[k]++; left--; } });
    RES.slice().sort((a, b) => w[b] - w[a]).forEach(k => { while (left && bankCount(s, k) > r[k]) { r[k]++; left--; } });
    return { t: 'harvest', res: r };
  }
  if (T.sub === 'marketday') {
    const plan = smartPlan(s, p, lv), d = deficit(pl.res, plan.cost || {}), sums = {};
    RES.forEach(k => { sums[k] = s.players.reduce((a, o, i) => a + (i === p ? 0 : o.res[k]), 0) * (d[k] ? 1.5 : 1); });
    return { t: 'marketday', res: RES.slice().sort((a, b) => sums[b] - sums[a])[0] };
  }
  if (T.offer) {
    const o = T.offer, yes = Object.keys(o.resp).filter(i => o.resp[i] === 'yes').map(Number).filter(i => threat(s, i) < win - 2);
    if (yes.length) { yes.sort((a, b) => threat(s, a) - threat(s, b)); return { t: 'acceptOffer', with: yes[0] }; }
    if (Object.keys(o.resp).length >= s.players.length - 1 || Date.now() - (o.at || 0) > 6000) return { t: 'cancelOffer' };
    return null;
  }
  const onMe = t.hexV[s.board.baboon].some(v => s.buildings[v] && s.buildings[v].p === p);
  if (!T.rolled) {
    const hasR = pl.cards.some(c => c.k === 'ranger' && (s.settings.cardsSameTurn || c.t !== T.n));
    if (hasR && !T.cardPlayed && onMe) return { t: 'play', k: 'ranger' };
    return { t: 'roll' };
  }
  const L = E.legal(s, p), lim = limits(s), used = piecesUsed(s, p), prod = production(s, p);
  if (s.settings.mod_falls && s.bridge == null && E.canAfford(pl.res, E.COST.bridge)) {
    const fi = s.board.hexes.findIndex(h => h.t === 'falls');
    if (fi >= 0 && t.hexV[fi].some(v => s.buildings[v] && s.buildings[v].p === p)) return { t: 'build', k: 'bridge' };
  }
  const enclPips = v => t.vertices[v].hexes.reduce((a, hi) => { const h = s.board.hexes[hi]; return a + (h.n && E.TERRAIN[h.t].res && hi !== s.board.baboon ? PIPS[h.n] : 0); }, 0);
  if (E.canAfford(pl.res, E.COST.encl) && L.encl.length && used.encl < lim.encl) return { t: 'build', k: 'encl', at: L.encl.slice().sort((a, b) => enclPips(b) - enclPips(a))[0] };
  if (E.canAfford(pl.res, E.COST.home) && L.home.length && used.home < lim.home) return { t: 'build', k: 'home', at: L.home.slice().sort((a, b) => smartV(s, b, p, lv, prod) - smartV(s, a, p, lv, prod))[0] };
  const plan = smartPlan(s, p, lv);
  // Indaba cards
  const playable = pl.cards.filter(c => c.k !== 'landmark' && (s.settings.cardsSameTurn || c.t !== T.n));
  if (!T.cardPlayed && playable.length) {
    const othersR = Math.max(0, ...s.players.map((o, i) => i === p ? 0 : o.played.ranger));
    const wantRanger = s.settings.baboons && (onMe || (pl.played.ranger + 1 >= s.settings.rangersMin && pl.played.ranger + 1 > othersR) || (lv >= 3 && pl.played.ranger + 1 >= othersR && s.players.some((o, i) => i !== p && threat(s, i) >= win - 3)));
    const d = deficit(pl.res, plan.cost || {});
    const pile = Math.max(...RES.map(k => (d[k] ? 1.5 : 1) * s.players.reduce((a, o, i) => a + (i === p ? 0 : o.res[k]), 0)));
    const c = playable.find(c => (c.k === 'nhimbe' && (plan.k === 'path' || L.path.length && used.path + 2 <= lim.path)) || c.k === 'harvest' || (c.k === 'marketday' && pile >= 4) || (c.k === 'ranger' && wantRanger));
    if (c) return { t: 'play', k: c.k };
  }
  if (plan.k === 'path' && E.canAfford(pl.res, E.COST.path) && used.path < lim.path) return { t: 'build', k: 'path', at: plan.goal.e };
  const tr = tradeToward(s, p, plan.cost || {}, false); if (tr) return tr;
  const after = Object.assign({}, pl.res); RES.forEach(k => { after[k] -= E.COST.card[k] || 0; });
  const over = s.settings.baboons && total(pl.res) > s.settings.discardLimit;
  if (E.canAfford(pl.res, E.COST.card) && s.deck.length && (plan.k === 'card' || over || total(deficit(after, plan.cost || {})) <= total(deficit(pl.res, plan.cost || {})))) return { t: 'buyCard' };
  // ask the table: 1-for-1 first, then 2-for-1 when it would finish the build
  const d = deficit(pl.res, plan.cost || {}), dn = total(d);
  if (dn >= 1 && dn <= 2 && (T.offers || 0) < 2) {
    const sp = RES.filter(k => !d[k] && pl.res[k] - ((plan.cost || {})[k] || 0) >= 1).sort((a, b) => (pl.res[b] - ((plan.cost || {})[b] || 0)) - (pl.res[a] - ((plan.cost || {})[a] || 0)));
    const want = Object.keys(d).sort((a, b) => prod[a] - prod[b])[0];
    if (sp.length) {
      const give = emptyRes(), get = emptyRes(); get[want] = 1;
      if (!T.offers) give[sp[0]] = 1;
      else { const sum = sp.reduce((a, k) => a + pl.res[k] - ((plan.cost || {})[k] || 0), 0); if (dn > 1 || sum < 2) return { t: 'end' }; give[sp[0]] = 1; if (sp[1]) give[sp[1]] = 1; else give[sp[0]] = 2; if (give[sp[0]] > pl.res[sp[0]]) return { t: 'end' }; }
      return { t: 'offer', give, get };
    }
  }
  // too many cards with baboons about: spend or swap rather than lose half
  if (over) {
    const tr2 = tradeToward(s, p, plan.cost && total(plan.cost) ? plan.cost : E.COST.home, true); if (tr2) return tr2;
    if (E.canAfford(pl.res, E.COST.path) && L.path.length && used.path < lim.path) { const g = pathGoal(s, p, lv); return { t: 'build', k: 'path', at: g ? g.e : pickPath(s, p, L.path) }; }
  }
  // longest trade route: push when it's in reach and the cards are spare
  if (E.canAfford(pl.res, E.COST.path) && L.path.length && used.path < lim.path && plan.k !== 'home') {
    const lead = Math.max(...s.players.map((o, i) => i === p ? 0 : o.route || 0));
    const spareP = E.canAfford(Object.assign({}, pl.res, { timber: pl.res.timber - 1, clay: pl.res.clay - 1 }), plan.cost || {}) || plan.k === 'card' && total(pl.res) >= 6;
    if (spareP && s.awards.route !== p && (pl.route || 0) + 2 >= Math.max(lead, s.settings.routeMin - 1)) return { t: 'build', k: 'path', at: pickPath(s, p, L.path) };
  }
  return { t: 'end' };
}

/* ---------------- per-player view ---------------- */
E.viewFor = function (s, pid) {
  const v = clone(s);
  const me = idxOf(s, pid);
  v.me = me;
  v.isHost = pid === s.hostPid;
  delete v.diceDeck; delete v.seasonDeck;
  if (v.deck) v.deck = v.deck.length;
  if (v.players) v.players.forEach((pl, i) => {
    pl.isMe = i === me; pl.isHost = s.players[i].pid === s.hostPid; delete pl.pid;
    if (!pl.res) return;
    pl.nres = total(pl.res);
    pl.ncards = pl.cards.length;
    pl.vp = i === me || s.phase === 'over' ? E.totalVP(s, i) : E.publicVP(s, i);
    if (i !== me && s.phase !== 'over') { pl.res = null; pl.cards = null; }
    delete pl.pid; pl.isMe = i === me; pl.isHost = s.players[i].pid === s.hostPid;
  });
  if (v.turn && v.turn.lastSteal) { const ls = v.turn.lastSteal; if (ls.by !== me && ls.from !== me) delete ls.k; }
  if (v.board) v.board.hexes.forEach(h => { if (h.hidden) { h.t = 'hidden'; h.n = null; h.animal = null; } });
  if (s.players.length && s.players[0].res) { v.bank = {}; RES.forEach(k => { v.bank[k] = bankCount(s, k); }); }
  return v;
};

if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.Dzimba = E;
})(typeof window !== 'undefined' ? window : this);
