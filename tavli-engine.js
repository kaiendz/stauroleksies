'use strict';
// Οι κανόνες στις Πόρτες και ο αντίπαλος. Κάθε πλευρά μετρά από τη δική της μεριά: 1–24 οι θέσεις
// (1–6 το δικό της σπίτι), 25 η φυλακή, 0 τα μαζεμένα. Η θέση p της μιας είναι η 25−p της άλλης.
const Tavli = (() => {
  const start = () => { const a = Array(26).fill(0); a[6] = 5; a[8] = 3; a[13] = 5; a[24] = 2; return a; };
  const flip = b => ({ me: b.op, op: b.me });
  // Μία κίνηση με ένα ζάρι, ή null αν δεν επιτρέπεται.
  function step(b, from, d) {
    const me = b.me;
    if (!me[from] || (me[25] && from !== 25)) return null;
    let to = from - d, hit = false;
    if (to <= 0) {
      for (let i = 7; i <= 25; i++) if (me[i]) return null;
      if (to < 0) for (let i = from + 1; i <= 6; i++) if (me[i]) return null;
      to = 0;
    } else if (b.op[25 - to] > 1) return null;
    const n = { me: me.slice(), op: b.op };
    if (to && b.op[25 - to] === 1) { n.op = b.op.slice(); n.op[25 - to] = 0; n.op[25]++; hit = true; }
    n.me[from]--; n.me[to]++; n.to = to; n.hit = hit;
    return n;
  }
  // Πόσα ζάρια μπορούν να παιχτούν το πολύ.
  function depth(b, dice, top = 25) {
    if (!dice.length) return 0;
    let best = 0;
    const same = dice.every(d => d === dice[0]);
    for (const k of same ? [0] : dice.keys()) {
      const rest = dice.filter((_, i) => i !== k);
      for (let f = same ? top : 25; f; f--) { const n = step(b, f, dice[k]); if (n) { best = Math.max(best, 1 + depth(n, rest, f)); if (best === dice.length) return best; } }
    }
    return best;
  }
  // Οι κινήσεις που επιτρέπονται τώρα: πρέπει να παίζονται όσα ζάρια γίνεται, κι αν παίζεται μόνο ένα, το μεγάλο.
  function legal(b, dice) {
    const max = depth(b, dice), out = [];
    if (!max) return out;
    for (const d of new Set(dice)) {
      const rest = dice.slice(); rest.splice(rest.indexOf(d), 1);
      for (let f = 25; f; f--) { const n = step(b, f, d); if (n && 1 + depth(n, rest) === max) out.push({ from: f, d, to: n.to, hit: n.hit, b: n, rest }); }
    }
    if (max === 1 && dice.length === 2 && dice[0] !== dice[1]) { const big = Math.max(...dice); if (out.some(s => s.d === big)) return out.filter(s => s.d === big); }
    return out;
  }
  // Πού μπορεί να φτάσει ένα πούλι, και με δύο ή περισσότερα ζάρια μαζί: θέση → οι κινήσεις ως εκεί.
  // Αν ο ένας δρόμος χτυπάει και ο άλλος όχι, δεν διαλέγουμε εμείς: ο παίκτης πάει ένα ένα.
  function reach(b, dice, from) {
    const out = new Map(), vague = new Set(), hits = p => p.filter(m => m.hit).map(m => m.to).join(); let now = [{ b, dice, at: from, path: [] }];
    while (now.length) {
      const next = [];
      for (const s of now) for (const m of legal(s.b, s.dice)) if (m.from === s.at) {
        const path = [...s.path, m];
        const old = out.get(m.to);
        if (!old) out.set(m.to, path); else if (old.length === path.length && hits(old) !== hits(path)) vague.add(m.to);
        if (m.to) next.push({ b: m.b, dice: m.rest, at: m.to, path });
      }
      now = next;
    }
    for (const p of vague) out.delete(p);
    return out;
  }
  // Όλοι οι διαφορετικοί τρόποι να παιχτεί η ζαριά.
  function plays(b, dice) {
    const seen = new Map(), been = new Set();
    (function go(b, dice, path) {
      const id = b.me.join() + '|' + b.op.join() + '|' + dice.length + (dice[0] !== dice[1] ? dice.join() : '');
      if (been.has(id)) return; been.add(id);
      const ms = legal(b, dice);
      if (!ms.length) { if (!seen.has(id)) seen.set(id, { b, path }); return; }
      for (const m of ms) go(m.b, m.rest, [...path, m]);
    })({ me: b.me, op: b.op }, dice, []);
    return [...seen.values()];
  }

  /* Ο αντίπαλος: μικρό νευρωνικό δίκτυο που έμαθε παίζοντας εκατομμύρια παρτίδες με τον εαυτό του (tools/tavli-train.c). */
  const NI = 196, NH = 48, sig = x => 1 / (1 + Math.exp(-x));
  let W = null;
  function weights() {
    if (!W) { const s = atob(TAVLI_NET.w), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); W = Float32Array.from(new Int16Array(u.buffer), x => x * TAVLI_NET.k); }
    return W;
  }
  const acc = new Float64Array(NH);
  function odds(b) {
    const w = weights(); acc.set(w.subarray(NI * NH, (NI + 1) * NH));
    const add = (i, v) => { for (let j = 0, k = i * NH; j < NH; j++) acc[j] += v * w[k + j]; };
    [b.me, b.op].forEach((p, s) => {
      const o = s * 98;
      for (let i = 1; i <= 24; i++) { const n = p[i], k = o + (i - 1) * 4; if (n >= 1) add(k, 1); if (n >= 2) add(k + 1, 1); if (n >= 3) add(k + 2, 1); if (n > 3) add(k + 3, (n - 3) * .5); }
      if (p[25]) add(o + 96, p[25] * .5); if (p[0]) add(o + 97, p[0] / 15);
    });
    const at = (NI + 1) * NH, out = [0, 0, 0];
    for (let o = 0; o < 3; o++) { let s = w[at + NH * 3 + o]; for (let j = 0; j < NH; j++) s += sig(acc[j]) * w[at + j * 3 + o]; out[o] = sig(s); }
    return out;
  }
  // Αξία της θέσης για όποιον μόλις έπαιξε, από −2 (διπλή ήττα) ως 2 (διπλή νίκη).
  function value(b) {
    if (b.me[0] === 15) return b.op[0] ? 1 : 2;
    const [w, g, l] = odds(b);
    return 2 * w - 1 + (b.op[0] ? 0 : g) - (b.me[0] ? 0 : l);
  }
  // Το ίδιο, κοιτώντας και την καλύτερη απάντηση του άλλου σε κάθε ζαριά.
  function ahead(b) {
    if (b.me[0] === 15) return value(b);
    let s = 0; const o = flip(b);
    for (let x = 1; x < 7; x++) for (let y = 1; y <= x; y++) s += (x === y ? 1 : 2) * Math.max(...plays(o, x === y ? [x, x, x, x] : [x, y]).map(p => value(p.b)));
    return -s / 36;
  }
  const NOISE = { e: .5, m: .12, h: 0 };
  // Ο εύκολος και ο μέτριος κρίνουν λίγο λάθος, όπως ένας άνθρωπος. Ποτέ δεν «πειράζουν» τα ζάρια.
  function choose(b, dice, level, rnd = Math.random) {
    const all = plays(b, dice).map(p => ({ path: p.path, b: p.b, v: value(p.b) + NOISE[level] * (rnd() + rnd() - 1) })).sort((a, c) => c.v - a.v);
    if (level === 'h' && all.length > 1) { const top = all.filter((p, i) => i < 4 && all[0].v - p.v < .15); if (top.length > 1) { for (const p of top) p.v = ahead(p.b); return top.sort((a, c) => c.v - a.v)[0].path; } }
    return all[0].path;
  }
  // Πραγματικά τυχαίο ζάρι, από τη γεννήτρια ασφαλείας της συσκευής.
  function die() { const u = new Uint8Array(1); do crypto.getRandomValues(u); while (u[0] >= 252); return u[0] % 6 + 1; }
  return { start, flip, step, legal, reach, plays, value, choose, die, odds, NOISE };
})();
if (typeof module !== 'undefined') module.exports = Tavli;
