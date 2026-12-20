/* Dzimba: simple flat icons for tiles, cards and ports. Drawn in a 40x40 box centred on 0,0. */
(function () {
'use strict';
const I = {};
const OL = 'stroke="#3a2a1a" stroke-width="1.6" stroke-linejoin="round"';
// Mopane woodland: one chunky tree
I.woodland = () =>
  '<g>' +
  '<path d="M-2.8 16 L-2 2 L-7 -3 M2.8 16 L2 2 L7 -4" fill="#8a552a" stroke="#3a2a1a" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<rect x="-2.8" y="0" width="5.6" height="16" rx="2" fill="#8a552a" ' + OL + '/>' +
  '<path d="M-15 -2 Q-19 -9 -12 -13 Q-11 -20 -3 -19 Q2 -23 8 -18 Q16 -18 15 -10 Q20 -4 13 1 Q8 5 0 2 Q-8 5 -15 -2 Z" fill="#3aa346" ' + OL + '/>' +
  '<path d="M-10 -9 Q-8 -15 -2 -14 Q2 -18 6 -14" fill="none" stroke="#6fd16a" stroke-width="3" stroke-linecap="round"/>' +
  '</g>';
// Granite kopje: balancing rocks
I.kopje = () =>
  '<g>' +
  '<ellipse cx="0" cy="11" rx="16" ry="5.5" fill="#8d96a0" ' + OL + '/>' +
  '<ellipse cx="-2" cy="2" rx="10" ry="6.5" fill="#b3bcc6" ' + OL + '/>' +
  '<ellipse cx="2" cy="-7.5" rx="7.5" ry="5" fill="#cfd6dd" ' + OL + '/>' +
  '<ellipse cx="0" cy="-14.5" rx="4.2" ry="3" fill="#e3e8ec" ' + OL + '/>' +
  '<path d="M-7 0 q3 -2 6 -1 M-1 -9 q2 -1.5 5 -.5" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>' +
  '</g>';
// Highveld pasture: a happy Nguni cow face
I.pasture = () =>
  '<g>' +
  '<path d="M-10 -9 Q-17 -12 -17 -18 Q-12 -14 -7 -13 Z M10 -9 Q17 -12 17 -18 Q12 -14 7 -13 Z" fill="#f4ecd8" ' + OL + '/>' +
  '<ellipse cx="-12" cy="-4" rx="5" ry="3" fill="#fff" ' + OL + ' transform="rotate(-20 -12 -4)"/><ellipse cx="12" cy="-4" rx="5" ry="3" fill="#fff" ' + OL + ' transform="rotate(20 12 -4)"/>' +
  '<path d="M-9 -10 Q0 -15 9 -10 Q11 2 8 8 Q0 12 -8 8 Q-11 2 -9 -10 Z" fill="#fff" ' + OL + '/>' +
  '<path d="M1 -13 Q8 -12 8.5 -5 Q4 -3 2 -7 Z" fill="#8a4a24"/><circle cx="-6" cy="-6" r="2.6" fill="#8a4a24"/>' +
  '<circle cx="-4" cy="-3" r="1.5" fill="#2a1a0a"/><circle cx="4" cy="-3" r="1.5" fill="#2a1a0a"/>' +
  '<ellipse cx="0" cy="7" rx="8" ry="5.5" fill="#f6a7a7" ' + OL + '/><circle cx="-3" cy="7" r="1.1" fill="#9a4a4a"/><circle cx="3" cy="7" r="1.1" fill="#9a4a4a"/>' +
  '</g>';
// Maize fields: a fat cob in its husk
I.fields = () => {
  let k = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) k += '<circle cx="' + (-3.2 + c * 3.2) + '" cy="' + (-11 + r * 4) + '" r="1.5" fill="#f7b916"/>';
  return '<g>' +
    '<path d="M-3 -16 Q-8 -6 -5 8 Q0 12 5 8 Q8 -6 3 -16 Q0 -19 -3 -16 Z" fill="#ffd84a" ' + OL + '/>' + k +
    '<path d="M-3 14 Q-16 6 -14 -10 Q-9 -2 -3 2 Z" fill="#5cbf3a" ' + OL + '/>' +
    '<path d="M3 14 Q16 6 14 -10 Q9 -2 3 2 Z" fill="#4aa82e" ' + OL + '/>' +
    '<path d="M-2 14 L2 14 L1 18 L-1 18 Z" fill="#4aa82e" ' + OL + '/>' +
    '</g>';
};
// Red clay pits: a little stack of sun-dried bricks
I.pits = () =>
  '<g>' +
  '<rect x="-16" y="4" width="15" height="9" rx="1.5" fill="#c8553d" ' + OL + '/><rect x="1" y="4" width="15" height="9" rx="1.5" fill="#d9654a" ' + OL + '/>' +
  '<rect x="-8" y="-6" width="15" height="9" rx="1.5" fill="#e0735a" ' + OL + '/>' +
  '<rect x="-3" y="-16" width="13" height="9" rx="1.5" fill="#c8553d" ' + OL + '/>' +
  '<path d="M-13 7 h6 M4 7 h6 M-5 -3 h6" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>' +
  '</g>';
I.reef = I.pits;
// Kalahari sands: an aloe with an orange flower spike
I.sands = () =>
  '<g>' +
  '<path d="M0 -6 L0 -17" stroke="#6a8a3a" stroke-width="2"/><ellipse cx="0" cy="-17" rx="2.4" ry="4" fill="#ff7a2a" ' + OL + '/>' +
  '<path d="M-2 12 Q-16 4 -15 -6 Q-8 2 -2 4 Z M2 12 Q16 4 15 -6 Q8 2 2 4 Z" fill="#7fb04a" ' + OL + '/>' +
  '<path d="M-3 12 Q-7 0 -4 -10 Q0 -2 0 6 Q0 -2 4 -10 Q7 0 3 12 Z" fill="#94c456" ' + OL + '/>' +
  '<ellipse cx="0" cy="13" rx="13" ry="2.6" fill="#c9a860" opacity=".7"/>' +
  '</g>';
// Victoria Falls: a little rainbow over a splash
I.falls = () =>
  '<g>' +
  '<path d="M-14 4 A14 14 0 0 1 14 4" fill="none" stroke="#ff6b6b" stroke-width="3"/>' +
  '<path d="M-10.5 4 A10.5 10.5 0 0 1 10.5 4" fill="none" stroke="#ffd84a" stroke-width="3"/>' +
  '<path d="M-7 4 A7 7 0 0 1 7 4" fill="none" stroke="#5cc15a" stroke-width="3"/>' +
  '<path d="M-14 9 q3.5 -4 7 0 t7 0 t7 0 t7 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' +
  '<path d="M-14 14 q3.5 -4 7 0 t7 0 t7 0 t7 0" fill="none" stroke="#e6faff" stroke-width="2.2" stroke-linecap="round"/>' +
  '</g>';
I.hidden = () => '<text y="9" font-family="Fredoka" font-weight="700" font-size="26" text-anchor="middle" fill="#f6ecd9">?</text>';

// resources share their tile's icon
const RT = { timber: 'woodland', clay: 'pits', cattle: 'pasture', maize: 'fields', granite: 'kopje' };
const TILE = { woodland: '#47a447', kopje: '#a7b1bb', pasture: '#9fd55a', fields: '#f4c53c', pits: '#d4664c', sands: '#ead9a6', falls: '#5ccbea', hidden: '#5a4632' };
const CARD = { timber: '#3e9c44', clay: '#cc5a40', cattle: '#8fcf4c', maize: '#f2be2c', granite: '#8f9aa6' };
I.TILE = TILE; I.CARD = CARD; I.RT = RT;

/* ---------- board scenes: a printed-board look that fills each tile, kept calm and readable ---------- */
const rng = seed => { let a = (seed * 2654435761) >>> 0 || 7; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const f1 = n => n.toFixed(1);
// spots around the number token (token sits in the middle, r ~ 17)
function slots(r, n, a0, rad) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = a0 + i * Math.PI * 2 / n + (r() - .5) * .35, d = rad + (r() - .5) * 6; out.push([Math.cos(a) * d, Math.sin(a) * d * .92]); }
  return out;
}
const shadow = (x, y, rx, ry) => '<ellipse cx="' + f1(x + 2) + '" cy="' + f1(y + 1.5) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="#1d2a12" opacity=".22"/>';
const tuft = (x, y, c) => '<path d="M' + f1(x - 2.5) + ' ' + f1(y) + ' l1 -4 M' + f1(x) + ' ' + f1(y) + ' l0 -5 M' + f1(x + 2.5) + ' ' + f1(y) + ' l-1 -4" stroke="' + c + '" stroke-width="1.1" stroke-linecap="round" fill="none"/>';
const SC = {};
const zoom = (x, y, k, inner) => '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + k + ') translate(' + f1(-x) + ' ' + f1(-y) + ')">' + inner + '</g>';
SC.woodland = r => {
  let g = '';
  for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = 20 + r() * 20; g += '<ellipse cx="' + f1(Math.cos(a) * d) + '" cy="' + f1(Math.sin(a) * d) + '" rx="' + f1(8 + r() * 6) + '" ry="' + f1(4 + r() * 3) + '" fill="#5aa84a" opacity=".55"/>'; }
  const pts = slots(r, 6, r() * 6, 33).concat(slots(r, 3, r() * 6, 23).filter((p, i) => i !== 1)).sort((a, b) => a[1] - b[1]);
  pts.forEach(([x, y]) => {
    const s = 8 + r() * 2.5;
    g += shadow(x + 1, y + s * .9, s * .9, s * .35) + '<rect x="' + f1(x - .9) + '" y="' + f1(y) + '" width="1.8" height="' + f1(s * .9) + '" fill="#5b3a1e"/>' +
      '<circle cx="' + f1(x - s * .35) + '" cy="' + f1(y - s * .1) + '" r="' + f1(s * .62) + '" fill="#2d6e2c"/><circle cx="' + f1(x + s * .35) + '" cy="' + f1(y) + '" r="' + f1(s * .6) + '" fill="#2a6629"/>' +
      '<circle cx="' + f1(x) + '" cy="' + f1(y - s * .45) + '" r="' + f1(s * .66) + '" fill="#38863a"/><circle cx="' + f1(x - s * .22) + '" cy="' + f1(y - s * .62) + '" r="' + f1(s * .3) + '" fill="#62b456" opacity=".9"/>';
  });
  return g;
};
SC.kopje = r => {
  let g = '';
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 20 + r() * 22; g += tuft(Math.cos(a) * d, Math.sin(a) * d, '#7f8a5c'); }
  slots(r, 3, r() * 6, 31).sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
    const s = 1.3 + r() * .25;
    const rock = (dx, dy, rx, ry, c) => '<ellipse cx="' + f1(x + dx * s) + '" cy="' + f1(y + dy * s) + '" rx="' + f1(rx * s) + '" ry="' + f1(ry * s) + '" fill="' + c + '"/>' +
      '<path d="M' + f1(x + (dx - rx * .6) * s) + ' ' + f1(y + (dy - ry * .25) * s) + ' q' + f1(rx * .5 * s) + ' ' + f1(-ry * .7 * s) + ' ' + f1(rx * 1.1 * s) + ' ' + f1(-ry * .45 * s) + '" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M' + f1(x + (dx - rx * .8) * s) + ' ' + f1(y + (dy + ry * .3) * s) + ' q' + f1(rx * .8 * s) + ' ' + f1(ry * .7 * s) + ' ' + f1(rx * 1.6 * s) + ' 0" stroke="#4a5058" stroke-opacity=".35" stroke-width="1.3" fill="none"/>';
    g += shadow(x, y + 7 * s, 13 * s, 3.5 * s) + rock(-4, 3, 8, 5, '#8c939a') + rock(5, 4, 6.5, 4.2, '#9aa1a8') + rock(0, -3.5, 6, 4.2, '#b5bcc3') + rock(1, -9.5, 3.6, 2.8, '#cdd3d8');
  });
  return g;
};
SC.pasture = r => {
  let g = '';
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 19 + r() * 25; g += tuft(Math.cos(a) * d, Math.sin(a) * d, '#6aa83c'); }
  slots(r, 3, r() * 6, 31).sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => {
    const fl = r() < .5 ? -1 : 1, P = (dx, dy) => f1(x + dx * fl) + ' ' + f1(y + dy);
    const patch = ['#7a4426', '#2e2018', '#a8642e'][i % 3];
    g += zoom(x, y, 1.45, shadow(x, y + 5, 9, 2.4) +
      '<path d="M' + P(-5, 1) + ' L' + P(-5, 5.5) + ' M' + P(-2.5, 1) + ' L' + P(-2.5, 5.5) + ' M' + P(3, 1) + ' L' + P(3, 5.5) + ' M' + P(5.2, 1) + ' L' + P(5.2, 5.5) + '" stroke="#3b2a1e" stroke-width="1.4" stroke-linecap="round"/>' +
      '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="7" ry="3.8" fill="#f2ede1"/>' +
      '<ellipse cx="' + f1(x - 2 * fl) + '" cy="' + f1(y - .8) + '" rx="2.6" ry="2" fill="' + patch + '"/><ellipse cx="' + f1(x + 3 * fl) + '" cy="' + f1(y + .6) + '" rx="1.8" ry="1.5" fill="' + patch + '"/>' +
      '<ellipse cx="' + f1(x + 8 * fl) + '" cy="' + f1(y - 2.2) + '" rx="2.6" ry="2.1" fill="#f2ede1"/><circle cx="' + f1(x + 9.6 * fl) + '" cy="' + f1(y - 1.4) + '" r="1" fill="#e9b9a6"/>' +
      '<path d="M' + P(6.8, -3.8) + ' q-1 -2.4 -2.6 -2.2 M' + P(8.8, -4) + ' q1 -2.4 2.6 -2.2" stroke="#e8dcc0" stroke-width="1.1" fill="none" stroke-linecap="round"/>');
  });
  return g;
};
SC.fields = r => {
  let g = '';
  for (let row = -4; row <= 4; row++) {
    const y = row * 9.5 + 3, half = 46 - Math.abs(y) * .55;
    g += '<line x1="' + f1(-half) + '" y1="' + f1(y + 2) + '" x2="' + f1(half) + '" y2="' + f1(y + 2) + '" stroke="#c9952e" stroke-width="1.6" opacity=".6"/>';
    for (let x = -half + 3 + (row & 1) * 3; x < half - 2; x += 6.5) {
      if (x * x + (y + 1) * (y + 1) < 21 * 21) continue;
      const h = 6 + r() * 2;
      g += '<path d="M' + f1(x) + ' ' + f1(y + 2) + ' l0 ' + f1(-h) + ' M' + f1(x) + ' ' + f1(y - 1) + ' l-2.4 -1.6 M' + f1(x) + ' ' + f1(y - 3) + ' l2.4 -1.6" stroke="#5f8f2a" stroke-width="1.3" stroke-linecap="round" fill="none"/>' +
        '<circle cx="' + f1(x) + '" cy="' + f1(y + 2 - h) + '" r="1.2" fill="#fbe08a"/>';
    }
  }
  return g;
};
SC.pits = r => {
  let g = '';
  const [px, py] = slots(r, 1, r() * 6, 30)[0];
  g += '<ellipse cx="' + f1(px) + '" cy="' + f1(py) + '" rx="13" ry="8" fill="#a84a33" transform="translate(' + f1(px) + ' ' + f1(py) + ') scale(1.3) translate(' + f1(-px) + ' ' + f1(-py) + ')"/><ellipse cx="' + f1(px) + '" cy="' + f1(py + 1) + '" rx="9" ry="5.2" fill="#8f3b28"/><ellipse cx="' + f1(px) + '" cy="' + f1(py + 1.8) + '" rx="5" ry="2.8" fill="#76301f"/>';
  const ang = Math.atan2(py, px);
  [ang + 2.1, ang - 2.1].forEach((a, i) => {
    const x = Math.cos(a) * 31, y = Math.sin(a) * 29;
    let st = shadow(x, y + 5, 11, 2.6);
    for (let row = 0; row < 3; row++) for (let c = 0; c < 4 - row; c++) {
      const bx = x - 9 + c * 5 + row * 2.5, by = y + 2 - row * 3.3;
      st += '<rect x="' + f1(bx) + '" y="' + f1(by) + '" width="4.6" height="3" rx=".5" fill="' + (((row + c + i) & 1) ? '#dd7a5c' : '#cf6a4c') + '" stroke="#8f3b28" stroke-width=".5"/>';
    }
    g += zoom(x, y, 1.4, st);
  });
  const kx = Math.cos(ang + Math.PI) * 30, ky = Math.sin(ang + Math.PI) * 28;
  g += zoom(kx, ky, 1.45, shadow(kx, ky + 4, 9, 2.4) + '<path d="M' + f1(kx - 8) + ' ' + f1(ky + 4) + ' Q' + f1(kx) + ' ' + f1(ky - 11) + ' ' + f1(kx + 8) + ' ' + f1(ky + 4) + ' Z" fill="#9a432e"/><path d="M' + f1(kx - 2.4) + ' ' + f1(ky + 4) + ' q2.4 -4.5 4.8 0 Z" fill="#3a1a10"/><path d="M' + f1(kx - 5) + ' ' + f1(ky - 1) + ' q3 -4.5 7 -3" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" fill="none"/>');
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = 22 + r() * 20; g += '<ellipse cx="' + f1(Math.cos(a) * d) + '" cy="' + f1(Math.sin(a) * d) + '" rx="2" ry="1.1" fill="#a84a33" opacity=".6"/>'; }
  return g;
};
SC.sands = r => {
  let g = '';
  for (let i = -3; i <= 3; i++) {
    const y = i * 12 + r() * 4, w = 40 - Math.abs(i) * 5;
    g += '<path d="M' + f1(-w) + ' ' + f1(y) + ' q' + f1(w * .5) + ' -6 ' + f1(w) + ' 0 t' + f1(w) + ' 0" stroke="#d2b877" stroke-width="1.6" fill="none" opacity=".8"/><path d="M' + f1(-w + 3) + ' ' + f1(y - 2) + ' q' + f1(w * .5) + ' -6 ' + f1(w) + ' 0" stroke="#f6ebcd" stroke-width="1.2" fill="none" opacity=".8"/>';
  }
  slots(r, 2, r() * 6, 30).forEach(([x, y]) => {
    g += zoom(x, y, 1.5, shadow(x, y + 3, 7, 2) + '<path d="M' + f1(x) + ' ' + f1(y - 3) + ' l0 -9" stroke="#7a8a3a" stroke-width="1.2"/><ellipse cx="' + f1(x) + '" cy="' + f1(y - 13) + '" rx="1.6" ry="3" fill="#ef7a32"/>' +
      '<path d="M' + f1(x - 1.5) + ' ' + f1(y + 3) + ' q-8 -3 -8 -9 q5 4 8 5 Z M' + f1(x + 1.5) + ' ' + f1(y + 3) + ' q8 -3 8 -9 q-5 4 -8 5 Z M' + f1(x - 1.8) + ' ' + f1(y + 3) + ' q-1.5 -8 1.8 -12 q3.3 4 1.8 12 Z" fill="#7fa64a"/>');
  });
  return g;
};
SC.falls = r => {
  let g = '<path d="M-46 -30 Q-30 -10 -34 30 L-48 26 Z M46 -30 Q30 -10 34 30 L48 26 Z" fill="#8a6a4a" opacity=".85"/>';
  for (let i = -3; i <= 3; i++) g += '<path d="M' + (i * 8) + ' -44 q' + (r() * 4 - 2) + ' 30 0 60" stroke="#fff" stroke-width="' + f1(3 + r() * 2) + '" opacity=".8" fill="none" stroke-linecap="round"/>';
  for (let i = 0; i < 7; i++) g += '<circle cx="' + f1(-30 + i * 10) + '" cy="' + f1(26 + r() * 6) + '" r="' + f1(5 + r() * 4) + '" fill="#fff" opacity=".55"/>';
  return g + '<path d="M-24 -6 A24 24 0 0 1 24 -6" fill="none" stroke="#ff8a8a" stroke-width="2" opacity=".5"/><path d="M-20 -6 A20 20 0 0 1 20 -6" fill="none" stroke="#ffe27a" stroke-width="2" opacity=".5"/>';
};
I.SCENE_BASE = { woodland: '#4b9a44', kopje: '#a3a896', pasture: '#93cc5a', fields: '#e9be4a', pits: '#c9664b', sands: '#e8d6a4', falls: '#58bde0', hidden: '#5a4632' };
I.scene = (t, x, y, seed) => SC[t] ? '<g transform="translate(' + f1(x) + ',' + f1(y) + ')">' + SC[t](rng(seed + 1)) + '</g>' : '';
I.tile = (t, x, y, s) => '<g transform="translate(' + x + ',' + y + ') scale(' + (s || 1) + ')">' + (I[t] || I.hidden)() + '</g>';
I.res = (k, x, y, s) => I.tile(RT[k], x, y, s);
// standalone svg strings (for cards and inline icons)
I.resSVG = (k, card) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (card ? '-24 -32 48 64' : '-21 -21 42 42') + '">' +
  (card ? '<rect x="-24" y="-32" width="48" height="64" rx="7" fill="' + CARD[k] + '"/><rect x="-21" y="-29" width="42" height="58" rx="5" fill="#fff" fill-opacity=".22"/>' : '') +
  I.res(k, 0, card ? -3 : 0, card ? 1.05 : 1) + '</svg>';
I.resURL = (k, card) => 'data:image/svg+xml;utf8,' + encodeURIComponent(I.resSVG(k, card));

const O2 = 'stroke="#3a2a1a" stroke-width="1.6" stroke-linejoin="round"';
// the baboon troop token: a cheeky flat baboon face
I.baboon = () =>
  '<g><circle r="19" fill="#fffaf0" stroke="#e04646" stroke-width="3"/>' +
  '<circle cx="-12" cy="-3" r="4.5" fill="#a8744a" ' + O2 + '/><circle cx="12" cy="-3" r="4.5" fill="#a8744a" ' + O2 + '/>' +
  '<path d="M-11 -4 Q-11 -15 0 -15 Q11 -15 11 -4 Q11 8 0 12 Q-11 8 -11 -4 Z" fill="#a8744a" ' + O2 + '/>' +
  '<path d="M-7 -6 Q-7 -11 0 -11 Q7 -11 7 -6 Q7 -1 0 0 Q-7 -1 -7 -6 Z" fill="#f2cfa8"/>' +
  '<circle cx="-3.2" cy="-6.5" r="1.6" fill="#2a1a0a"/><circle cx="3.2" cy="-6.5" r="1.6" fill="#2a1a0a"/>' +
  '<path d="M-5 1 Q0 -2 5 1 Q5 9 0 9 Q-5 9 -5 1 Z" fill="#f2a6a0" ' + O2 + '/><circle cx="-1.6" cy="2.4" r=".9" fill="#7a3a2a"/><circle cx="1.6" cy="2.4" r=".9" fill="#7a3a2a"/>' +
  '<path d="M-2.5 6 Q0 7.5 2.5 6" fill="none" stroke="#7a3a2a" stroke-width="1.2" stroke-linecap="round"/></g>';
// Indaba card faces
I.ranger = () => '<g><path d="M0 -16 L13 -11 Q13 6 0 16 Q-13 6 -13 -11 Z" fill="#4a90d9" ' + O2 + '/><path d="M0 -10 L7 -7 Q7 3 0 9 Q-7 3 -7 -7 Z" fill="#fff" opacity=".85"/><path d="M-3 -1 L-1 2 L4 -4" fill="none" stroke="#4a90d9" stroke-width="2" stroke-linecap="round"/></g>';
I.nhimbe = () => '<g><path d="M-14 12 L6 -8" stroke="#8a552a" stroke-width="3.5" stroke-linecap="round"/><path d="M2 -14 Q12 -14 14 -4 L6 -4 Z" fill="#b3bcc6" ' + O2 + '/><circle cx="-8" cy="-6" r="3" fill="#f4c53c" ' + O2 + '/><circle cx="8" cy="9" r="3" fill="#f4c53c" ' + O2 + '/></g>';
I.harvest = () => '<g><path d="M-14 -2 H14 L10 14 H-10 Z" fill="#c98a3a" ' + O2 + '/><path d="M-12 3 H12 M-11 8 H11" stroke="#8a552a" stroke-width="1.4"/>' + '<ellipse cx="-6" cy="-6" rx="4" ry="7" fill="#ffd84a" ' + O2 + '/><circle cx="4" cy="-6" r="5" fill="#3aa346" ' + O2 + '/><ellipse cx="9" cy="-4" rx="3" ry="5" fill="#ec8a3c" ' + O2 + '/></g>';
I.marketday = () => '<g><ellipse cx="0" cy="10" rx="12" ry="4" fill="#e0a50b" ' + O2 + '/><ellipse cx="0" cy="4" rx="12" ry="4" fill="#f2b51c" ' + O2 + '/><ellipse cx="0" cy="-2" rx="12" ry="4" fill="#ffd84a" ' + O2 + '/><ellipse cx="0" cy="-2" rx="6" ry="1.8" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M10 -14 l1 2.5 2.5 1 -2.5 1 -1 2.5 -1 -2.5 -2.5 -1 2.5 -1 Z" fill="#fff"/></g>';
I.landmark = () => '<g><path d="M-8 14 L-5 -10 Q0 -17 5 -10 L8 14 Z" fill="#b3bcc6" ' + O2 + '/><path d="M-7 6 H7 M-6.2 -1 H6.2 M-5.4 -7 H5.4" stroke="#7d8790" stroke-width="1.3"/><path d="M-6 3 l2 2 2 -2 2 2 2 -2 2 2 2 -2" fill="none" stroke="#fff" stroke-width="1.2"/></g>';
I.trophy = () => '<g><path d="M-9 -13 H9 V-4 Q9 6 0 7 Q-9 6 -9 -4 Z" fill="#ffd84a" ' + O2 + '/><path d="M-9 -9 Q-15 -9 -14 -3 Q-13 1 -8 1 M9 -9 Q15 -9 14 -3 Q13 1 8 1" fill="none" stroke="#3a2a1a" stroke-width="1.6"/><rect x="-2" y="7" width="4" height="5" fill="#e0a50b" ' + O2 + '/><rect x="-8" y="12" width="16" height="4" rx="1.5" fill="#8a552a" ' + O2 + '/></g>';
I.die = () => '<g><rect x="-13" y="-13" width="26" height="26" rx="6" fill="#fff" ' + O2 + '/><circle cx="-6" cy="-6" r="2.4" fill="#3a2a1a"/><circle r="2.4" fill="#3a2a1a"/><circle cx="6" cy="6" r="2.4" fill="#3a2a1a"/></g>';
I.gear = () => '<g><path d="M-3 -16 h6 l1 4 4 2 4 -2 4 4 -2 4 2 4 4 1 v6 l-4 1 -2 4 2 4 -4 4 -4 -2 -4 2 -1 4 h-6 l-1 -4 -4 -2 -4 2 -4 -4 2 -4 -2 -4 -4 -1 v-6 l4 -1 2 -4 -2 -4 4 -4 4 2 4 -2 Z" fill="#a7b1bb" ' + O2 + ' transform="scale(.85)"/><circle r="5" fill="#fffaf0" ' + O2 + '/></g>';
I.book = () => '<g><path d="M0 -10 Q-8 -14 -15 -11 V12 Q-8 9 0 13 Q8 9 15 12 V-11 Q8 -14 0 -10 Z" fill="#fff" ' + O2 + '/><path d="M0 -10 V13" stroke="#3a2a1a" stroke-width="1.4"/><path d="M-11 -5 Q-6 -7 -3 -5 M-11 0 Q-6 -2 -3 0 M3 -5 Q6 -7 11 -5 M3 0 Q6 -2 11 0" fill="none" stroke="#4aa3df" stroke-width="1.4"/></g>';
I.bot = () => '<g><rect x="-10" y="-8" width="20" height="16" rx="5" fill="#bfe0f5" ' + O2 + '/><circle cx="-4" cy="0" r="2.2" fill="#3a2a1a"/><circle cx="4" cy="0" r="2.2" fill="#3a2a1a"/><path d="M0 -8 V-13" stroke="#3a2a1a" stroke-width="1.6"/><circle cy="-14" r="2" fill="#ff6b5a" ' + O2 + '/></g>';
I.svg = (name, px) => '<svg class="ico" width="' + px + '" height="' + px + '" viewBox="-20 -20 40 40">' + (I[name] ? I[name]() : '') + '</svg>';
window.DZI = I;
})();
