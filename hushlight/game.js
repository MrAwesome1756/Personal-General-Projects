// Hushlight game rules. Pure state logic: the host phone runs this,
// the other phones only send actions and draw what the host tells them.
(function (root) {
  const MAX_FLAMES = 5, MAX_GUSTS = 3, START_FLAMES = 3, START_GUSTS = 1;
  const NIGHTS = { 2: 12, 3: 10, 4: 8 };
  // Rewards for clearing a night: a flame after 4 and 8, a gust after 3, 6 and 9.
  const REWARD = { 3: 'gust', 4: 'flame', 6: 'gust', 8: 'flame', 9: 'gust' };

  function newState(code) {
    return { code, phase: 'lobby', players: [], night: 0, maxNight: 0, flames: 0, gusts: 0,
      pile: [], burned: [], event: null, seq: 0, reward: null };
  }

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function event(s, type, text, extra) { s.seq++; s.event = Object.assign({ id: s.seq, type, text }, extra || {}); }
  const nameOf = (s, pid) => (s.players.find(p => p.pid === pid) || {}).name || 'Someone';

  function deal(s, rnd) {
    const deck = shuffle(Array.from({ length: 100 }, (_, i) => i + 1), rnd);
    s.players.forEach(p => { p.hand = deck.splice(0, s.night).sort((a, b) => a - b); p.ready = false; p.gust = false; });
    s.pile = []; s.burned = []; s.reward = null; s.phase = 'ready';
  }

  function nightDone(s) {
    const r = REWARD[s.night];
    s.reward = null;
    if (r === 'flame' && s.flames < MAX_FLAMES) { s.flames++; s.reward = 'flame'; }
    if (r === 'gust' && s.gusts < MAX_GUSTS) { s.gusts++; s.reward = 'gust'; }
    if (s.night >= s.maxNight) { s.phase = 'won'; event(s, 'won', 'Every lantern is in the sky. You won!'); }
    else { s.phase = 'between'; event(s, 'night', 'Night ' + s.night + ' cleared'); }
  }

  const allEmpty = s => s.players.every(p => p.hand.length === 0);

  // act: {t, pid, ...}. Returns an error string or null. Mutates s.
  function apply(s, a, rnd) {
    rnd = rnd || Math.random;
    const me = s.players.find(p => p.pid === a.pid);
    switch (a.t) {
      case 'join': {
        const name = String(a.name || 'Player').slice(0, 14);
        if (me) { me.name = name; me.online = true; return null; }
        if (s.phase !== 'lobby') return 'This game already started.';
        if (s.players.length >= 4) return 'The room is full (4 players).';
        s.players.push({ pid: a.pid, name, hand: [], ready: false, gust: false, online: true });
        return null;
      }
      case 'online': if (me) me.online = !!a.v; return null;
      case 'leave': {
        if (!me) return null;
        if (s.phase === 'lobby') s.players = s.players.filter(p => p !== me);
        else me.online = false;
        return null;
      }
      case 'start': {
        if (s.phase !== 'lobby') return null;
        if (s.players.length < 2) return 'You need at least 2 players.';
        s.night = 1; s.maxNight = NIGHTS[s.players.length]; s.flames = START_FLAMES; s.gusts = START_GUSTS;
        deal(s, rnd); event(s, 'deal', 'Night 1. One lantern each.');
        return null;
      }
      case 'ready': {
        if (!me || s.phase !== 'ready') return null;
        me.ready = !!a.v;
        if (s.players.every(p => p.ready)) { s.phase = 'play'; event(s, 'go', 'Release when it feels right.'); }
        return null;
      }
      case 'hush': {
        if (!me || s.phase !== 'play') return null;
        s.players.forEach(p => { p.ready = false; p.gust = false; });
        s.phase = 'ready'; event(s, 'hush', me.name + ' asked for a hush. Settle, then get ready again.');
        return null;
      }
      case 'play': {
        if (!me || s.phase !== 'play') return null;
        const n = a.n;
        if (!me.hand.length || me.hand[0] !== n) return 'You can only release your lowest lantern.';
        me.hand.shift();
        s.players.forEach(p => { p.gust = false; });
        s.pile.push({ n, by: me.pid });
        const lost = [];
        s.players.forEach(p => {
          while (p.hand.length && p.hand[0] < n) { const x = p.hand.shift(); lost.push({ n: x, by: p.pid }); }
        });
        if (lost.length) {
          lost.forEach(l => s.burned.push({ n: l.n, by: l.by, why: 'late' }));
          s.flames--;
          const list = lost.map(l => l.n + ' (' + nameOf(s, l.by) + ')').join(', ');
          if (s.flames <= 0) { s.phase = 'over'; event(s, 'over', 'The last flame went out. ' + me.name + ' released ' + n + ' while ' + list + ' still waited.', { n, by: me.pid, lost }); return null; }
          event(s, 'miss', me.name + ' released ' + n + ', but ' + list + (lost.length > 1 ? ' were' : ' was') + ' lower. One flame lost.', { n, by: me.pid, lost });
        } else {
          event(s, 'play', me.name + ' released ' + n, { n, by: me.pid });
        }
        if (allEmpty(s)) nightDone(s);
        return null;
      }
      case 'gust': {
        if (!me || s.phase !== 'play') return null;
        if (s.gusts <= 0) return 'No gusts left.';
        me.gust = !!a.v;
        const holders = s.players.filter(p => p.hand.length);
        if (holders.length && s.players.every(p => p.gust || !p.hand.length)) {
          s.gusts--;
          const gone = [];
          s.players.forEach(p => { p.gust = false; if (p.hand.length) { const x = p.hand.shift(); s.burned.push({ n: x, by: p.pid, why: 'gust' }); gone.push({ n: x, by: p.pid }); } });
          event(s, 'gust', 'A gust! Everyone let go of their lowest: ' + gone.map(g => g.n + ' (' + nameOf(s, g.by) + ')').join(', '), { gone });
          if (allEmpty(s)) nightDone(s);
        }
        return null;
      }
      case 'next': {
        if (s.phase !== 'between') return null;
        s.night++; deal(s, rnd);
        event(s, 'deal', 'Night ' + s.night + '. ' + s.night + ' lanterns each.');
        return null;
      }
      case 'again': {
        if (!['over', 'won'].includes(s.phase)) return null;
        s.players = s.players.filter(p => p.online);
        s.players.forEach(p => { p.hand = []; p.ready = false; p.gust = false; });
        s.phase = 'lobby'; s.night = 0; s.pile = []; s.burned = []; s.reward = null;
        event(s, 'lobby', 'Back in the lobby');
        return null;
      }
    }
    return null;
  }

  // What one player may see: their own hand, only counts for everyone else.
  function viewFor(s, pid) {
    return {
      code: s.code, phase: s.phase, night: s.night, maxNight: s.maxNight, flames: s.flames, gusts: s.gusts,
      reward: s.reward, event: s.event, pile: s.pile, burned: s.burned,
      players: s.players.map(p => ({ pid: p.pid, name: p.name, count: p.hand.length, ready: p.ready, gust: p.gust, online: p.online, hand: p.pid === pid ? p.hand : undefined })),
      hostPid: s.hostPid
    };
  }

  const api = { newState, apply, viewFor, NIGHTS, REWARD, MAX_FLAMES, MAX_GUSTS, START_FLAMES, START_GUSTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hush = api;
})(typeof window !== 'undefined' ? window : globalThis);
