'use strict';
Object.assign(SOUND, {
  dice: (a, o, t) => [0, .07, .16, .22, .33, .41].forEach((d, i) => knock(a, o, 900 + i % 3 * 260, t + d, .16)),
  hit: (a, o, t) => { knock(a, o, 300, t, .4); knock(a, o, 520, t + .09, .25); }
});
Object.assign(BUZZ, { dice: 30, hit: [40, 40, 40] });
const LEVEL = { e: ['Εύκολος', 'Easy'], m: ['Μέτριος', 'Medium'], h: ['Δύσκολος', 'Hard'] };
const range = n => [...Array(n).keys()];
const KEY = 't:match';

/* ---------- Κατάσταση ---------- */
// G: το ματς όπως αποθηκεύεται. G.m[0] τα άσπρα (ο παίκτης), G.m[1] τα μαύρα, το καθένα από τη δική του μεριά.
let G = null, on = false, sel = null, hint = null, marks = [], run = 0, busy = false, note = '';
const two = () => G.mode === 'two', mine = () => two() || G.turn === 0;
const side = () => ({ me: G.m[G.turn], op: G.m[1 - G.turn] });
const save = () => store.set(KEY, G);
const name = t => two() ? (t ? L('Μαύρα', 'Black') : L('Άσπρα', 'White')) : (t ? L('Υπολογιστής', 'Computer') : L('Εσύ', 'You'));
const wait = ms => new Promise(r => setTimeout(r, ms));
const pace = () => cfg.tSlow ? 1.7 : 1;
const moves = () => G.phase === 'move' ? Tavli.legal(side(), G.left) : [];
const points = n => n === 1 ? L('1 πόντο', '1 point') : L(`${n} πόντους`, `${n} points`);

function newMatch() {
  G = { mode: cfg.tMode, level: cfg.tLevel, goal: cfg.tGoal, score: [0, 0], done: false };
  newGame(null);
}
function newGame(first) {
  G.m = [Tavli.start(), Tavli.start()]; G.dice = null; G.left = []; G.past = []; marks = []; sel = hint = null;
  if (first === null) {
    let a, b; do { a = Tavli.die(); b = Tavli.die(); } while (a === b);
    G.turn = a > b ? 0 : 1;
    note = two() ? L(`Τα άσπρα έφεραν ${a}, τα μαύρα ${b}. Ξεκινούν τα ${G.turn ? 'μαύρα' : 'άσπρα'}.`, `White rolled ${a}, Black ${b}. ${name(G.turn)} starts.`)
      : L(`Έφερες ${a}, ο υπολογιστής ${b}. ${G.turn ? 'Ξεκινά εκείνος.' : 'Ξεκινάς εσύ!'}`, `You rolled ${a}, the computer ${b}. ${G.turn ? 'It starts.' : 'You start!'}`);
  } else { G.turn = first; note = two() ? L(`Ξεκινούν τα ${first ? 'μαύρα' : 'άσπρα'}, που κέρδισαν.`, `${name(first)} won, so ${name(first)} starts.`) : first ? L('Ξεκινά ο υπολογιστής, που κέρδισε.', 'The computer won, so it starts.') : L('Κέρδισες, οπότε ξεκινάς εσύ.', 'You won, so you start.'); }
  G.phase = 'roll'; save();
}
function openMatch() {
  G = store.get(KEY, null);
  if (!G) newMatch(); else { note = ''; G.past ??= []; marks = []; sel = hint = null; }
  cfg.game = 'tavli'; cfg.tLast = 'match'; saveCfg();
  on = true; busy = false; run++;
  $('home').hidden = true; $('game').hidden = false;
  men = null; fit(); draw();
  if (!store.get('seenT', false)) { store.set('seenT', true); showHow(); }
  next(note ? 2200 : 600);
}

/* ---------- Σκηνή: το τάβλι ---------- */
// Σε όρθιο κινητό το τάβλι γυρίζει στο πλάι, ώστε τα πούλια να είναι μεγάλα: το σπίτι σου είναι κάτω δεξιά.
let men = null, c = 30, u = 30, tall = true;
const GAP = .5, LONG = 14.1, WIDE = 10 + GAP;
// Θέση πάνω στο τάβλι, όπως τη βλέπουν τα άσπρα: k κατά μήκος (0–12, 6 το κέντρο, 13 τα μαζεμένα), near η πλευρά των άσπρων.
function spot(t, p) {
  if (p === 0) return { k: 13.1, near: !t };
  if (p === 25) return { k: 6, near: !t, bar: true };
  const q = t ? 25 - p : p;
  return q <= 12 ? { k: q <= 6 ? 13 - q : 12 - q, near: true } : { k: q <= 18 ? q - 13 : q - 12, near: false };
}
function place(k, near, far, s) {          // κέντρο ενός πουλιού σε απόσταση far από την άκρη
  const along = k * u + u / 2, across = near ? WIDE * c - far : far;
  const x = tall ? across : along, y = tall ? along : across;
  return `translate(${(x - s / 2).toFixed(1)}px,${(y - s / 2).toFixed(1)}px)`;
}
function seat(t, p, i, n) {
  const { k, near, bar } = spot(t, p);
  if (p === 0) return place(k, near, c * .5 + i * c * .27, c);
  if (bar) return place(k, near, WIDE * c / 2 - c * .6 - i * Math.min(c, 3.4 * c / Math.max(1, n - 1)), c);
  return place(k, near, c / 2 + i * Math.min(c, 4 * c / Math.max(1, n - 1)), c);
}
function fit() {
  if (!on) return;
  const b = $('tboard'), w = b.clientWidth - 14, h = b.clientHeight - 14; tall = h > w * .95;
  const [lng, wid] = tall ? [h, w] : [w, h];
  c = Math.max(16, Math.min(wid / WIDE, lng / LONG, 76)); u = Math.max(c, Math.min(lng / LONG, c * 1.25));
  const e = $('tav'); e.style.width = (tall ? WIDE * c : LONG * u) + 'px'; e.style.height = (tall ? LONG * u : WIDE * c) + 'px';
  e.style.setProperty('--c', c + 'px'); e.classList.toggle('tall', tall);
  const box = (k, near, len, wd = 1) => { const a = k * u, s = near ? WIDE * c - len : 0; return tall ? `left:${s}px;top:${a}px;width:${len}px;height:${u * wd}px` : `left:${a}px;top:${s}px;width:${u * wd}px;height:${len}px`; };
  $('pts').innerHTML = range(24).map(i => { const p = i + 1, { k, near } = spot(0, p); return `<button class="pt ${near ? 'near' : 'far'} ${p % 2 ? 'odd' : ''}" data-p="${p}" style="${box(k, near, 5 * c)}"></button>`; }).join('') +
    `<button class="bar" data-p="25" style="${box(6, false, WIDE * c)}"></button>` + [1, 0].map(t => `<button class="tray" data-tray="${t}" style="${box(13.1, !t, WIDE * c / 2 - 2)}"></button>`).join('');
  layout(true);
}
// Κάθε πούλι είναι πάντα το ίδιο στοιχείο στην οθόνη, ώστε να φαίνεται να κινείται από τη μία θέση στην άλλη.
function layout(still) {
  if (!men) { $('men').innerHTML = range(30).map(i => `<div class="man ${i < 15 ? 'white' : 'black'}"><b></b></div>`).join(''); men = [0, 1].map(t => range(15).map(i => ({ e: $('men').children[t * 15 + i], at: null }))); still = true; }
  $('men').classList.toggle('still', !!still);
  const legal = mine() && !busy ? moves() : [], from = new Set(legal.map(m => m.from));
  men.forEach((list, t) => {
    const want = G.m[t], need = [], have = Array(26).fill(0);
    for (const m of list) if (m.at !== null && have[m.at] < want[m.at]) have[m.at]++; else m.at = null;
    want.forEach((n, p) => { for (let i = have[p]; i < n; i++) need.push(p); });
    for (const m of list) if (m.at === null) { m.at = need.shift(); m.fresh = true; }
    want.forEach((n, p) => {
      const here = list.filter(m => m.at === p).sort((a, b) => !!a.fresh - !!b.fresh);
      here.forEach((m, i) => {
        if (m.fresh && !still) { m.e.classList.remove('fly'); void m.e.offsetWidth; m.e.classList.add('fly'); }
        m.fresh = false; const last = i === n - 1;
        m.e.style.transform = seat(t, p, i, n); m.e.style.zIndex = i + 1;
        m.e.classList.toggle('off', p === 0);
        m.e.firstChild.textContent = last && p && n > 5 ? n : '';
        m.e.classList.toggle('can', last && t === G.turn && p > 0 && from.has(p) && !hint);
        m.e.classList.toggle('sel', last && t === G.turn && p > 0 && p === sel);
        m.e.classList.toggle('last', last && p > 0 && marks.some(x => x.t === t && x.p === p));
      });
    });
  });
}
function targets() {
  if (sel === null || G.phase !== 'move' || !mine() || busy) return new Map();
  const r = Tavli.reach(side(), G.left, sel);
  return hint ? new Map([[hint.to, [hint]]]) : r;
}

/* ---------- Εμφάνιση ---------- */
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// Κάθε ζάρι είναι αληθινός κύβος με έξι πλευρές (οι απέναντι κάνουν 7), γυρισμένος ώστε να φαίνεται μπροστά ο αριθμός του.
const TURN = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
const turnTo = ([x, y], dx = 0, dy = 0) => `rotateX(-14deg) rotateY(16deg) rotateX(${x + dx}deg) rotateY(${y + dy}deg)`;
const FACES = [1, 2, 3, 4, 5, 6].map(d => `<span class="f f${d}">${range(9).map(i => `<i${PIPS[d].includes(i) ? ' class="on"' : ''}></i>`).join('')}</span>`).join('');
const dieFace = (d, used) => `<span class="die${used ? ' used' : ''}" aria-hidden="true"><span class="cube" style="transform:${turnTo(TURN[d])}">${FACES}</span></span>`;
const DOUBLE = { 1: ['Άσοι', 'Double ones'], 2: ['Δυάρες', 'Double twos'], 3: ['Τριάρες', 'Double threes'], 4: ['Ντόρτια', 'Double fours'], 5: ['Πεντάρες', 'Double fives'], 6: ['Εξάρες', 'Double sixes'] };
const inside = r => r[0].toLowerCase() + r.slice(1);   // μέσα σε πρόταση: «έφερε εξάρες»
const rollName = ([a, b]) => a === b ? L(...DOUBLE[a]) : L(`${Math.max(a, b)} και ${Math.min(a, b)}`, `${Math.max(a, b)} and ${Math.min(a, b)}`);
function message() {
  if (note) return note;
  if (G.phase === 'over') return '';
  const you = mine();
  if (hint) return hint.to ? L('Καλή κίνηση: πήγαινε εκεί που δείχνει ο κύκλος', 'Good move: go where the circle is') : L('Καλή κίνηση: μάζεψε αυτό το πούλι', 'Good move: take this checker off');
  if (G.phase === 'roll') return two() ? L(`Παίζουν τα ${G.turn ? 'μαύρα' : 'άσπρα'}`, `${name(G.turn)} to play`) : you ? L('Σειρά σου', 'Your turn') : L('Παίζει ο υπολογιστής…', 'The computer is playing…');
  if (!you) return L(`Ο υπολογιστής έφερε ${inside(rollName(G.dice))}`, `The computer rolled ${inside(rollName(G.dice))}`);
  if (!moves().length) return G.left.length < (G.dice[0] === G.dice[1] ? 4 : 2) ? L('Έπαιξες. Πάτα «Τέλος»', 'All played. Tap Done') : L(`${rollName(G.dice)}: δεν υπάρχει κίνηση`, `${rollName(G.dice)}: no move possible`);
  if (side().me[25]) return sel === 25 ? L('Βάλε μέσα το χτυπημένο πούλι', 'Bring the hit checker back in') : L('Πρώτα μπαίνει το χτυπημένο πούλι', 'The hit checker must come in first');
  return sel === null ? L(`${rollName(G.dice)}. Διάλεξε πούλι`, `${rollName(G.dice)}. Pick a checker`) : L('Πάτα εκεί που θέλεις να πάει', 'Tap where it should go');
}
function draw() {
  if (!on) return;
  applyLang(); document.title = L('Τάβλι', 'Tavli');
  const ms = mine() && !busy ? moves() : [], from = new Set(ms.map(m => m.from));
  if (from.size === 1 && sel === null) sel = [...from][0];
  if (sel !== null && !from.has(sel)) sel = null;
  layout();
  const to = targets(), t = G.turn, b = side();
  $('tscore').textContent = `${name(0)} ${G.score[0]} – ${G.score[1]} ${name(1)}`;
  $('tgoal').textContent = (two() ? '' : L(...LEVEL[G.level]) + ' · ') + (G.goal === 1 ? L('Μία παρτίδα', 'Single game') : L(`Ως τους ${G.goal} πόντους`, `First to ${G.goal}`));
  for (const e of $('pts').children) {
    const p = +e.dataset.p, q = e.dataset.tray !== undefined ? (+e.dataset.tray === t ? 0 : -1) : p === 25 ? 25 : t ? 25 - p : p;
    e.classList.toggle('to', to.has(q));
    const w = e.dataset.tray !== undefined ? G.m[+e.dataset.tray][0] : 0, me = q > 0 ? b.me[q] : 0, op = q > 0 && q < 25 ? b.op[25 - q] : 0;
    e.setAttribute('aria-label', e.dataset.tray !== undefined ? L(`Μαζεμένα, ${name(+e.dataset.tray)}: ${w}`, `Off, ${name(+e.dataset.tray)}: ${w}`) : (q === 25 ? L('Φυλακή', 'Bar') : L('Θέση ', 'Point ') + q) + ': ' + (me ? me + ' ' + name(t) : op ? op + ' ' + name(1 - t) : L('άδεια', 'empty')) + (to.has(q) ? L(', εδώ μπορείς να πας', ', you can go here') : from.has(q) ? L(', παίζεται', ', can move') : ''));
    if (e.dataset.tray !== undefined) e.innerHTML = w ? `<span>${w}</span>` : '';
  }
  $('ghosts').innerHTML = [...to.keys()].map(p => {
    const n = b.me[p] + (p === sel ? -1 : 0), i = p ? Math.min(n, 4) : n; return `<i style="transform:${p ? place(spot(t, p).k, spot(t, p).near, c / 2 + i * c, c) : seat(t, 0, i, 15)}"></i>`;
  }).join('');
  $('tmsg').textContent = message();
  let left = G.left.slice(); const full = G.dice ? (G.dice[0] === G.dice[1] ? [...G.dice, ...G.dice] : G.dice) : [];
  $('dice').innerHTML = full.map(d => { const i = left.indexOf(d); if (i >= 0) left.splice(i, 1); return dieFace(d, i < 0); }).join('');
  $('dice').className = full.length > 2 ? 'four' : ''; $('dice').setAttribute('aria-label', G.dice ? rollName(G.dice) : '');
  const over = G.phase === 'over', end = G.phase === 'move' && mine() && !busy && !ms.length;
  $('main').hidden = !(over || end || (G.phase === 'roll' && mine())) || busy;
  $('main').textContent = over ? (G.done ? L('Νέο ματς', 'New match') : L('Επόμενη παρτίδα', 'Next game')) : end ? L('Τέλος', 'Done') : L('Ρίξε τα ζάρια', 'Roll the dice');
  $('tundo').hidden = !(G.phase === 'move' && mine() && G.past.length) || busy;
  $('tundo').disabled = !G.past.length;
  $('thelp').hidden = busy || !mine() || G.phase !== 'move' || !ms.length;
}

/* ---------- Παιχνίδι ---------- */
// Ό,τι γίνεται μόνο του μετά από λίγο: παίζει ο υπολογιστής.
function next(ms) {
  const id = ++run;
  pause(ms, id).then(go => { if (go && on && !mine() && G.phase !== 'over') computer(id); });
}
// Περιμένει, και όσο είναι ανοιχτό ένα παράθυρο (οδηγίες, ρυθμίσεις) ο υπολογιστής δεν παίζει πίσω από αυτό.
async function pause(ms, id) {
  await wait(ms);
  while (id === run && $('dlg').open) await wait(300);
  return id === run;
}
async function shake(id) {
  // Η ζαριά γράφεται πριν κυλήσουν τα ζάρια: όποιος κλείσει το παιχνίδι στη μέση βρίσκει την ίδια.
  const a = Tavli.die(), b = Tavli.die();
  busy = true; note = ''; marks = mine() ? marks : []; sel = hint = null;
  G.dice = [a, b]; G.left = a === b ? [a, a, a, a] : [a, b]; G.phase = 'move'; G.past = []; save(); play('dice'); draw();
  if (matchMedia('(prefers-reduced-motion:no-preference)').matches) {
    $('dice').className = 'roll'; $('dice').innerHTML = dieFace(a) + dieFace(b); $('tmsg').textContent = '…';
    [...$('dice').querySelectorAll('.cube')].forEach((e, i) => {
      e.animate([{ transform: turnTo(TURN[G.dice[i]], 810 - i * 190, 560 + i * 230) }, { transform: turnTo(TURN[G.dice[i]]) }], { duration: 950, easing: 'cubic-bezier(.15,.6,.3,1)' });
      e.parentNode.animate([{ transform: `translate(${i ? 60 : 90}px,-46px) scale(1.25)` }, { transform: 'translate(20px,4px)', offset: .45 }, { transform: 'translate(8px,-14px)', offset: .65 }, { transform: 'none' }], { duration: 850, easing: 'ease-out' });
    });
    await wait(1000); if (id !== run) return false;
  }
  busy = false; draw();
  return true;
}
async function roll() {
  if (busy || G.phase !== 'roll' || !mine()) return;
  const id = ++run; marks = []; await shake(id);
}
function apply(m) {
  const t = G.turn; G.m[t] = m.b.me; G.m[1 - t] = m.b.op; G.left = m.rest;
  marks = marks.filter(x => !(x.t === t && x.p === m.from)); if (m.to) marks.push({ t, p: m.to });
  play(m.hit ? 'hit' : 'tap');
}
const finished = () => G.m[G.turn][0] === 15;
async function computer(id) {
  if (G.phase === 'roll') { if (!await shake(id)) return; if (!await pause(900 * pace(), id)) return; }
  const path = Tavli.choose(side(), G.left, G.level);
  if (!path.length) { note = L(`Ο υπολογιστής έφερε ${inside(rollName(G.dice))} και δεν μπορεί να παίξει`, `The computer rolled ${inside(rollName(G.dice))} and cannot move`); draw(); if (!await pause(2000 * pace(), id)) return; note = ''; }
  let hits = 0;
  for (const m of path) { apply(m); hits += m.hit; draw(); if (!await pause(650 * pace(), id)) return; }
  if (finished()) return endGame();
  const r = inside(rollName(G.dice)); pass();
  note = hits ? L(`Ο υπολογιστής έφερε ${r} και σε χτύπησε! Σειρά σου`, `The computer rolled ${r} and hit you! Your turn`) : L(`Ο υπολογιστής έφερε ${r}. Σειρά σου`, `The computer rolled ${r}. Your turn`);
  if (hits) play('bad'); draw();
}
function pass() { G.turn = 1 - G.turn; G.phase = 'roll'; G.dice = null; G.left = []; G.past = []; sel = hint = null; save(); }
function endTurn() { if (finished()) return endGame(); pass(); note = ''; marks = two() ? marks : []; draw(); next(350); }
function go(p) {
  const path = targets().get(p); if (!path) return false;
  G.past.push(JSON.stringify([G.m, G.left])); marks = G.past.length === 1 ? [] : marks;
  hint = null; sel = null; note = '';
  for (const m of path) apply(m);
  save();
  if (finished()) { endGame(); return true; }
  draw(); return true;
}
let undoAt = 0, tapAt = 0, tapP = null;
function undo() {
  if (!G.past.length || busy || !mine() || Date.now() - undoAt < TWICE) return;
  undoAt = Date.now(); [G.m, G.left] = JSON.parse(G.past.pop()); marks = []; sel = hint = null; note = ''; play('del'); save(); draw();
}
function endGame() {
  const w = G.turn, n = G.m[1 - w][0] ? 1 : 2; run++; busy = false;
  G.score[w] += n; G.phase = 'over'; G.winner = w; G.dice = null; G.left = []; G.past = []; sel = hint = null; note = '';
  G.done = G.score[w] >= G.goal;
  const s = store.get('tstats', { won: 0, lost: 0 });
  if (G.done && !two()) { w ? s.lost++ : s.won++; store.set('tstats', s); }
  save(); const good = two() || !w; play(good ? 'win' : 'good'); draw();
  const g = G, who = two() ? L(`Κέρδισαν τα ${w ? 'μαύρα' : 'άσπρα'}!`, `${name(w)} wins!`) : w ? L('Κέρδισε ο υπολογιστής', 'The computer won') : L('Κέρδισες!', 'You won!');
  setTimeout(() => {
    if (!on || G !== g || G.phase !== 'over') return;
    dialog(G.done ? L('Τέλος του ματς', 'Match over') : L('Τέλος παρτίδας', 'Game over'), `<div class="win">${good ? `<div class="stamp" aria-hidden="true">${[...L('ΜΠΡΑΒΟ', 'BRAVO!')].map(x => `<span>${x}</span>`).join('')}</div>` : ''}
      <strong>${who}</strong><p>${n === 2 ? L(two() ? `Διπλό! Τα ${w ? 'άσπρα' : 'μαύρα'} δεν μάζεψαν κανένα πούλι, άρα μετράει για 2.` : w ? 'Διπλό! Δεν πρόλαβες να μαζέψεις κανένα πούλι, άρα μετράει για 2.' : 'Διπλό! Ο υπολογιστής δεν μάζεψε κανένα πούλι, άρα μετράει για 2.', 'A double win! The loser took no checkers off, so it counts as 2.') : L('Μετράει για 1 πόντο.', 'It counts as 1 point.')}</p>
      ${G.goal > 1 ? `<p><b>${name(0)} ${G.score[0]} – ${G.score[1]} ${name(1)}</b></p>` : ''}<br>
      <button class="primary big" data-act="again">${G.done ? L('Νέο ματς', 'New match') : L('Επόμενη παρτίδα', 'Next game')}</button>
      <button class="plain" data-act="home">${L('Πίσω', 'Back')}</button></div>`);
  }, 900);
}
function again() {
  closeDlg(); if (G.phase !== 'over') return;
  if (G.done) newMatch(); else newGame(G.winner);
  men = null; draw(); next(2200);
}
function tap(p) {
  if (busy || !mine() || G.phase !== 'move') { if (G.phase === 'roll' && mine() && !busy) toast(L('Πρώτα ρίξε τα ζάρια', 'Roll the dice first'), 1600); return; }
  // Το δεύτερο πάτημα ενός χεριού που τρέμει δεν πρέπει να ακυρώνει το πρώτο.
  if (p === tapP && Date.now() - tapAt < TWICE) return;
  tapP = p; tapAt = Date.now(); note = '';
  if (sel !== null && p !== sel && go(p)) return;
  const ms = moves();
  if (ms.some(m => m.from === p)) { const only = new Set(ms.map(m => m.from)).size === 1; hint = null; sel = sel === p && !only ? null : p; play('tap'); return draw(); }
  if (!ms.length) return toast(L('Πάτα «Τέλος» ή «Αναίρεση»', 'Tap Done or Undo'), 1800);
  if (p > 0 && side().me[p]) toast(side().me[25] ? L('Πρώτα μπαίνει το χτυπημένο πούλι', 'The hit checker must come in first') : L('Αυτό το πούλι δεν μπορεί να παίξει τώρα', 'That checker cannot move now'), 2000);
  else if (sel !== null) toast(L('Δεν πάει εκεί. Δες τους κύκλους.', 'It cannot go there. Look for the circles.'), 2000);
  draw();
}
function giveHint() {
  closeDlg(); if (!mine() || busy || !moves().length) return;
  hint = Tavli.choose(side(), G.left, 'h')[0]; sel = hint.from; note = ''; draw();
}

/* ---------- Παράθυρα ---------- */
function showHow() {
  const both = on ? two() : cfg.tMode === 'two';
  dialog(L('Πώς παίζονται οι Πόρτες', 'Portes: how to play'), L(`<ol>
    <li><b>Στόχος:</b> φέρε όλα τα άσπρα πούλια στο σπίτι σου, κάτω δεξιά, και μετά μάζεψέ τα. Κερδίζει όποιος τα μαζέψει πρώτος.</li>
    <li><b>Πάτα «Ρίξε τα ζάρια»</b> και μετά ένα πούλι με γαλάζιο δαχτυλίδι. Οι κύκλοι δείχνουν πού μπορεί να πάει. Πάτα έναν.</li>
    <li><b>Διπλές;</b> Παίζεις τέσσερις φορές.</li>
    <li><b>Πόρτα:</b> δύο ή περισσότερα πούλια μαζί. Εκεί δεν μπορεί να σταθεί ο άλλος.</li>
    <li><b>Χτύπημα:</b> ένα πούλι μόνο του μπορεί να χτυπηθεί. Πάει στη μέση και πρέπει να ξαναμπεί πριν παίξεις κάτι άλλο.</li>
    <li><b>Διπλό παιχνίδι:</b> αν ο άλλος δεν έχει μαζέψει κανένα, κερδίζεις 2 πόντους.</li></ol>
    ${both ? '<p><b>Τα μαύρα</b> πηγαίνουν αντίθετα και μαζεύουν στο απέναντι σπίτι.</p>' : ''}
    <p>Αν μετανιώσεις, πάτα «Αναίρεση» πριν από το «Τέλος». Τα ζάρια είναι τυχαία για όλους, και ο υπολογιστής δεν τα βλέπει από πριν.</p>
    <button class="primary" data-act="close">Κατάλαβα</button>`, `<ol>
    <li><b>Goal:</b> bring all the white checkers to your home, bottom right, then take them off. First to take off all 15 wins.</li>
    <li><b>Tap “Roll the dice”,</b> then a checker with a blue ring. The circles show where it can go. Tap one.</li>
    <li><b>A double?</b> You play it four times.</li>
    <li><b>A point (porta):</b> two or more checkers together. The other side cannot land there.</li>
    <li><b>Hitting:</b> a checker on its own can be hit. It goes to the middle and must come back in before you play anything else.</li>
    <li><b>Double win:</b> if the other side has taken none off, you win 2 points.</li></ol>
    ${both ? '<p><b>Black</b> moves the opposite way, to the home across from White’s.</p>' : ''}
    <p>Changed your mind? Tap “Undo” before “Done”. The dice are random for both sides, and the computer cannot see them in advance.</p>
    <button class="primary" data-act="close">Got it</button>`));
}
function showSettings() {
  dialog(L('Ρυθμίσεις', 'Settings'), (on ? `<button class="opt" data-act="how">${L('Πώς παίζεται', 'How to play')}</button>` : '') + sizeGroup() + langGroup() +
    group('tSlow', L('Ο υπολογιστής παίζει', 'The computer plays'), [[false, L('Κανονικά', 'Normally')], [true, L('Πιο αργά', 'Slower')]]) + soundGroups() + lookGroups() +
    (on && G.phase !== 'over' ? `<button class="plain" data-act="quit" style="width:100%">${L('Σταμάτα αυτό το ματς', 'End this match')}</button>` : ''));
}
const ask = (title, text, act, yes, no) => dialog(title, `<p>${text}</p><button class="opt" data-act="${act}">${yes}</button><button class="opt" data-act="close">${no}</button>`);

/* ---------- Αρχική ---------- */
function drawHome() {
  on = false; run++; busy = false; G = null; applyLang(); $('game').hidden = true; $('home').hidden = false; document.title = L('Τάβλι', 'Tavli');
  const s = store.get(KEY, null), open = s && !s.done;
  $('resume').hidden = !open;
  if (open) { G = s; $('resume').innerHTML = `<span>${L('Συνέχισε το ματς', 'Continue the match')}<small>${name(0)} ${s.score[0]} – ${s.score[1]} ${name(1)}</small></span>`; G = null; }
  $('begin').className = open ? 'plain big' : 'primary big';
  $('opts').innerHTML = group('tMode', L('Με ποιον παίζεις;', 'Who are you playing?'), [['cpu', L('Υπολογιστή', 'Computer')], ['two', L('Δύο παίκτες', 'Two players')]]) +
    (cfg.tMode === 'cpu' ? group('tLevel', L('Πόσο δυνατός ο υπολογιστής;', 'How strong is the computer?'), Object.entries(LEVEL).map(([k, t]) => [k, L(...t)])) : '') +
    group('tGoal', L('Ως πόσους πόντους;', 'Play to how many points?'), [[1, '1'], [3, '3'], [5, '5'], [7, '7']]);
  const st = store.get('tstats', { won: 0, lost: 0 });
  $('tstats').textContent = st.won + st.lost ? L(`Ματς με τον υπολογιστή: ${st.won} ${st.won === 1 ? 'νίκη' : 'νίκες'}, ${st.lost} ${st.lost === 1 ? 'ήττα' : 'ήττες'}`, `Matches against the computer: ${st.won} won, ${st.lost} lost`) : '';
}
let fromHome = false;
function route() {
  closeDlg();
  if (location.hash === '#match') openMatch(); else { fromHome = false; if (stale) return location.reload(); drawHome(); scrollTo(0, 0); }
}
const goHome = () => { closeDlg(); on = false; run++; if (fromHome) { fromHome = false; return history.back(); } if (location.hash) history.replaceState(null, '', location.pathname); route(); };
const canReload = () => !on;
const enter = () => { fromHome = true; location.hash = 'match'; };

/* ---------- Χειρισμός ---------- */
let mainAt = 0;
const ACT = {
  settings: showSettings, how: showHow, close: closeDlg, home: goHome, undo, hint: giveHint, again, resume: enter,
  begin() { const s = store.get(KEY, null); if (s && !s.done) return ask(L('Νέο ματς;', 'New match?'), L('Το ματς που έχεις αφήσει στη μέση θα χαθεί.', 'The match you left unfinished will be lost.'), 'fresh', L('Ναι, νέο ματς', 'Yes, new match'), L('Όχι', 'No')); ACT.fresh(); },
  fresh() { store.set(KEY, null); closeDlg(); enter(); },
  quit() { ask(L('Σταματάς το ματς;', 'End the match?'), L('Το σκορ αυτού του ματς θα χαθεί.', 'The score of this match will be lost.'), 'drop', L('Ναι, σταμάτα', 'Yes, end it'), L('Όχι, συνεχίζω', 'No, keep playing')); },
  drop() { store.set(KEY, null); goHome(); },
  main() {
    // Διπλό πάτημα στο «Τέλος» δεν πρέπει να ρίξει και τα ζάρια.
    if (Date.now() - mainAt < TWICE) return; mainAt = Date.now();
    if (G.phase === 'over') again(); else if (G.phase === 'roll') roll(); else if (!moves().length) endTurn();
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('dlg')) closeDlg(); return; }
  const d = b.dataset;
  if (d.act) ACT[d.act]();
  else if (d.tray !== undefined) tap(+d.tray === G.turn ? 0 : -1);
  else if (d.p) tap(d.p === '25' ? 25 : G.turn ? 25 - d.p : +d.p);
  else if (d.set) {
    setOption(b);
    if (d.set === 'lang') { note = ''; applyLang(); if (!on) drawHome(); showSettings(); }
    else if (!on && d.set[0] === 't' && d.set !== 'tSlow') { drawHome(); document.querySelector(`#opts [data-set=${d.set}][aria-pressed=true]`)?.focus(); }
    if (on) { fit(); draw(); }
  }
});
document.addEventListener('keydown', e => {
  if (!on || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === ' ' && !e.target.closest('button') && !$('main').hidden) { e.preventDefault(); ACT.main(); }
  if (e.key === 'Backspace') { e.preventDefault(); undo(); }
});
addEventListener('hashchange', route);
new ResizeObserver(() => { if (on) { fit(); draw(); } }).observe($('tboard'));
applyCfg(); applyLang(); route();
