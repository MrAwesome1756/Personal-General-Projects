const E = require('../engine.js'); const assert = require('assert');
const s = E.newState('T'); s.hostPid = 'a';
E.apply(s, { t: 'join', pid: 'a', name: 'A' }); E.apply(s, { t: 'join', pid: 'b', name: 'B' });
E.apply(s, { t: 'settings', pid: 'a', v: { mod_fog: true, friendlyBaboons: 3 } });
assert.strictEqual(E.apply(s, { t: 'settings', pid: 'b', v: { vpToWin: 3 } }), null); assert.strictEqual(s.settings.vpToWin, 10);
E.apply(s, { t: 'start', pid: 'a' });
assert(s.board.hexes.some(h => h.hidden));
const v = E.viewFor(s, 'a'); assert(v.board.hexes.some(h => h.t === 'hidden'));
while (s.phase === 'setup') { const p = s.setup.order[s.setup.i]; assert.strictEqual(E.apply(s, Object.assign({ pid: s.players[p].pid }, E.botMove(s, p))), null); }
const cur = s.turn.p, oth = 1 - cur, P = s.players;
P[cur].res = { timber: 3, clay: 0, cattle: 0, maize: 0, granite: 0 }; P[oth].res = { timber: 0, clay: 2, cattle: 0, maize: 0, granite: 0 };
s.turn.rolled = true;
assert.strictEqual(E.apply(s, { t: 'offer', pid: P[cur].pid, give: { timber: 2 }, get: { clay: 1 } }), null);
assert(E.apply(s, { t: 'acceptOffer', pid: P[cur].pid, with: oth }));
assert.strictEqual(E.apply(s, { t: 'respond', pid: P[oth].pid, accept: true }), null);
assert.strictEqual(E.apply(s, { t: 'acceptOffer', pid: P[cur].pid, with: oth }), null);
assert.deepStrictEqual([P[cur].res.timber, P[cur].res.clay, P[oth].res.timber, P[oth].res.clay], [1, 1, 2, 1]);
// friendly baboons: other player has 2 pts < 3, so their tiles are protected
const t = E.topology(s.board.hexes);
const prot = s.board.hexes.map((h, i) => i).filter(i => t.hexV[i].some(x => s.buildings[x] && s.buildings[x].p === oth));
prot.forEach(i => assert(!E.baboonOK(s, i)));
// view hides opponent hand
assert.strictEqual(E.viewFor(s, P[cur].pid).players[oth].res, null);
console.log('unit ok');
