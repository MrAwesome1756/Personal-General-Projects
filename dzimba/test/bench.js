// Bot strength check: mixed-level tables, count wins per level. Usage: node test/bench.js [games]
const E = require('../engine.js');
function game(settings, lvls) {
  const s = E.newState('B'); s.hostPid = 'h';
  E.apply(s, { t: 'join', pid: 'h', name: 'Host', bot: true });
  E.apply(s, { t: 'settings', pid: 'h', v: settings });
  for (let i = 1; i < lvls.length; i++) E.apply(s, { t: 'addBot', pid: 'h' });
  s.players.forEach((p, i) => { p.lvl = lvls[i]; });
  const err = E.apply(s, { t: 'start', pid: 'h' }); if (err) throw err;
  let steps = 0, errs = 0;
  while (s.phase !== 'over' && steps < 30000) {
    steps++; let acted = false;
    for (let i = 0; i < s.players.length; i++) {
      const w = E.waitingOn(s);
      if (!w.includes(i) && !(s.phase === 'play' && s.turn.offer && s.turn.offer.resp[i] == null && i !== s.turn.p)) continue;
      const m = E.botMove(s, i); if (!m) continue;
      const e = E.apply(s, Object.assign({ pid: s.players[i].pid }, m));
      if (e) { errs++; if (errs < 6) console.log('ERR', s.players[i].lvl, e, JSON.stringify(m)); if (m.t !== 'end' && s.turn && s.turn.p === i) E.apply(s, { pid: s.players[i].pid, t: 'end' }); }
      acted = true;
      s.players.forEach(p => { if (p.res) Object.values(p.res).forEach(v => { if (v < 0) throw new Error('negative res'); }); });
    }
    if (!acted) throw new Error('stuck ' + JSON.stringify(s.turn));
  }
  return { winner: s.phase === 'over' ? s.players[s.winner].lvl : null, rounds: s.round, errs };
}
const N = +process.argv[2] || 200;
const tables = [['expert','expert','expert','expert'], ['easy', 'normal', 'hard', 'expert'], ['normal', 'normal', 'normal', 'hard'], ['normal', 'normal', 'normal', 'expert'], ['hard', 'hard', 'hard', 'expert'], ['easy', 'easy', 'easy', 'normal']];
for (const tb of tables) {
  const wins = {}, seats = {}; let rounds = 0, stalls = 0, errs = 0;
  for (let g = 0; g < N; g++) {
    const l = tb.slice().sort(() => Math.random() - 0.5);
    l.forEach(x => { seats[x] = (seats[x] || 0) + 1; });
    const r = game({}, l); if (!r.winner) { stalls++; continue; } wins[r.winner] = (wins[r.winner] || 0) + 1; rounds += r.rounds; errs += r.errs;
  }
  const share = Object.keys(seats).map(k => k + ' ' + Math.round(100 * (wins[k] || 0) / N / (seats[k] / N / 4) / 4) + '%/seat').join(', ');
  console.log(tb.join('/'), '->', share, '| avg rounds', (rounds / N).toFixed(1), stalls ? '| STALLS ' + stalls : '', errs ? '| errs ' + errs : '');
}
