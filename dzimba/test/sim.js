const E = require('../engine.js');
function game(settings, nP) {
  const s = E.newState('TEST'); s.hostPid = 'h';
  E.apply(s, { t: 'join', pid: 'h', name: 'Host', bot: true });
  E.apply(s, { t: 'settings', pid: 'h', v: settings });
  for (let i = 1; i < nP; i++) E.apply(s, { t: 'addBot', pid: 'h' });
  let err = E.apply(s, { t: 'start', pid: 'h' }); if (err) throw err;
  let steps = 0, errs = 0;
  while (s.phase !== 'over' && steps < 20000) {
    steps++;
    let acted = false;
    // other players respond to offers
    for (let i = 0; i < s.players.length; i++) {
      const w = E.waitingOn(s);
      if (!w.includes(i) && !(s.phase==='play' && s.turn.offer && s.turn.offer.resp[i]==null && i!==s.turn.p)) continue;
      const m = E.botMove(s, i); if (!m) continue;
      const e = E.apply(s, Object.assign({ pid: s.players[i].pid }, m));
      if (e) { errs++; if (errs < 10) console.log('ERR', e, JSON.stringify(m), s.turn && s.turn.sub); if (m.t !== 'end') E.apply(s, { pid: s.players[i].pid, t: 'end' }); }
      acted = true;
      // check invariants
      s.players.forEach(p => { if (p.res) Object.values(p.res).forEach(v => { if (v < 0) throw new Error('negative res'); }); });
    }
    if (!acted) { throw new Error('stuck ' + JSON.stringify(s.turn)); }
    // json round-trip for views
    if (steps % 500 === 0) { s.players.forEach(p => JSON.stringify(E.viewFor(s, p.pid))); }
  }
  return { steps, errs, winner: s.phase === 'over' ? s.players[s.winner].name : null, turns: s.turn.n, vps: s.players.map((p, i) => E.totalVP(s, i)) };
}
const configs = [
  [{}, 2], [{}, 4], [{ mapSize: 'large' }, 6], [{ mapSize: 'huge', maxPlayers: 8 }, 8], [{ mapSize: 'small' }, 3],
  [{ mod_seasons: true, mod_falls: true, mod_safari: true, mod_fog: true, mod_market: true, fairDice: true, friendlyBaboons: 3, startBonus: 'one', bankSize: 0, pieceLimits: 'none', vpToWin: 14 }, 4],
  [{ baboons: false, setupResources: 'both', cardsSameTurn: true }, 3],
];
for (const [c, n] of configs) for (let k = 0; k < 15; k++) { const r = game(c, n); if (!r.winner || r.errs) console.log(JSON.stringify(c), n, r); }
console.log('done');
