'use strict';
const NAMES = { k: [['Μικρά', '6×6'], ['Mini', '6×6']], e: [['Εύκολα'], ['Easy']], m: [['Μέτρια'], ['Medium']], h: [['Δύσκολα'], ['Hard']] };
const ONE = { k: ['Μικρό', 'Mini'], e: ['Εύκολο', 'Easy'], m: ['Μέτριο', 'Medium'], h: ['Δύσκολο', 'Hard'] };
const ALL = Object.values(SUDOKU).flat();
const byId = id => ALL.find(p => p.id === id);
const nameOf = id => `${L(...ONE[id[0]])} ${id.slice(1)}`;
function progress(p) {
  const s = store.get('s:' + p.id, null);
  return s && s.g === p.g ? s : { g: p.g, v: {}, n: {}, shown: [], done: false };
}

/* ---------- Κατάσταση ---------- */
let P = null, S = null, N = 9, BH = 3, BW = 3, cur = 0, notes = false, units = [], peers = [], els = [], past = [], wrong = new Set(), lit = null, hot = [];
const given = i => +P.g[i];
const val = i => given(i) || S.v[i] || 0;
const good = i => val(i) === +P.s[i];
const locked = i => !!given(i) || S.done || S.shown.includes(i) || (cfg.sAuto && !!val(i) && good(i));
const save = () => store.set('s:' + P.id, S);
const range = n => [...Array(n).keys()];

function openPuzzle(id) {
  P = byId(id); S = progress(P); past = []; wrong = new Set(); lit = null; hot = []; notes = false;
  N = id[0] === 'k' ? 6 : 9; BH = N === 6 ? 2 : 3; BW = 3;
  const rows = range(N).map(r => range(N).map(c => r * N + c)), cols = range(N).map(c => range(N).map(r => r * N + c));
  const boxes = range(N).map(b => range(N).map(i => (Math.floor(b / (N / BW)) * BH + Math.floor(i / BW)) * N + (b % (N / BW)) * BW + i % BW));
  units = [...boxes.map(u => ({ t: 'box', u })), ...rows.map(u => ({ t: 'row', u })), ...cols.map(u => ({ t: 'col', u }))];
  peers = range(N * N).map(i => new Set(units.filter(x => x.u.includes(i)).flatMap(x => x.u).filter(j => j !== i)));
  cfg.game = 'sudoku'; cfg.sLast = id; cfg.sLevel = id[0]; saveCfg();
  $('home').hidden = true; $('game').hidden = false; $('game').dataset.n = N;
  // Τα κουτιά είναι ξεχωριστά, ώστε οι χοντρές γραμμές να φαίνονται καθαρά.
  els = []; $('sgrid').innerHTML = boxes.map(u => `<div class="box">${u.map(i => `<button class="sq" data-i="${i}" tabindex="-1"></button>`).join('')}</div>`).join('');
  for (const e of $('sgrid').querySelectorAll('.sq')) els[e.dataset.i] = e;
  $('digits').innerHTML = range(N).map(d => `<button data-d="${d + 1}">${d + 1}</button>`).join('') + `<button data-act="erase" class="erase"><svg><use href="#i-erase"/></svg><span>${L('Σβήσε', 'Erase')}</span></button>`;
  cur = range(N * N).find(i => !val(i)) ?? 0;
  firstTip();
  fit(); draw();
}
function fit() {
  if (!P) return;
  const b = $('board'), lines = N === 9 ? 16 : 14;
  $('sgrid').style.setProperty('--c', Math.max(24, Math.min(Math.floor((Math.min(b.clientWidth, b.clientHeight) - 10 - lines) / N), 84)) + 'px');
}
const fits = i => val(i) ? [] : range(N).map(d => d + 1).filter(d => ![...peers[i]].some(j => val(j) === d));
// S.x: όσα έχει ήδη αποκλείσει με λογική η «Βοήθεια». Ισχύουν πάντα, γιατί η λύση είναι μία.
const cands = i => fits(i).filter(d => !S.x?.[i]?.includes(d));

/* ---------- Εμφάνιση ---------- */
function draw() {
  const v = val(cur), left = {};
  document.title = `${nameOf(P.id)} – ${L('Σουντόκου', 'Sudoku')}`;
  $('gameTitle').textContent = nameOf(P.id);
  els.forEach((e, i) => {
    const x = val(i), n = !x && S.n[i]?.length ? S.n[i] : null, bad = x && !given(i) && !good(i) && (cfg.sAuto || wrong.has(i));
    if (x && !bad) left[x] = (left[x] || 0) + 1;
    e.innerHTML = n ? `<i>${range(N).map(d => `<u${d + 1 === v ? ' class="hit"' : ''}>${n.includes(d + 1) ? d + 1 : ''}</u>`).join('')}</i>` : x || '';
    e.className = 'sq' + (given(i) ? ' given' : '') + (lit && hot.length ? (hot.includes(i) ? ' same' : lit.includes(i) ? ' unit' : '') : i === cur && !S.done ? ' cur' : lit ? (lit.includes(i) ? ' unit' : '') : S.done ? '' : v && x === v ? ' same' : peers[cur].has(i) ? ' peer' : '') + (bad ? ' wrong' : '') + (S.shown.includes(i) ? ' shown' : '');
    e.setAttribute('aria-label', `${L('Γραμμή', 'Row')} ${Math.floor(i / N) + 1}, ${L('στήλη', 'column')} ${i % N + 1}: ${x || (n ? L('σημειώσεις', 'notes') + ' ' + n.join(' ') : L('κενό', 'empty'))}${bad ? L(', λάθος', ', wrong') : ''}`);
  });
  for (const b of $('digits').querySelectorAll('[data-d]')) { const full = left[b.dataset.d] >= N; b.classList.toggle('full', full); b.classList.toggle('noted', !v && !!S.n[cur]?.includes(+b.dataset.d)); b.setAttribute('aria-label', b.dataset.d + (full ? L(', συμπληρώθηκε', ', complete') : '')); }
  $('digits').classList.toggle('noting', notes); $('notes').setAttribute('aria-pressed', notes); $('undo').disabled = !past.length;
  const all = N * N - [...P.g].filter(c => c !== '0').length, n = range(N * N).filter(i => !given(i) && val(i)).length;
  $('count').textContent = S.done ? L('Λύθηκε', 'Solved') : all - n === 1 ? L('Μένει 1', '1 left') : L(`Μένουν ${all - n}`, `${all - n} left`);
  $('bar').style.width = 100 * n / all + '%';
  $('digits').hidden = S.done; $('after').hidden = !S.done; if (S.done) { $('tools').hidden = true; $('tip').hidden = true; }
}
function tip(t, more) { $('tipText').textContent = t; $('tipBtn').textContent = more ? L('Συνέχεια', 'Next') : L('Εντάξει', 'OK'); $('tipBtn').dataset.act = more ? 'more' : 'tip'; $('tip').hidden = !t; $('tools').hidden = !!t; }
const firstTip = () => tip(store.get('seenS', false) ? '' : L('Διάλεξε ένα άδειο τετράγωνο και πάτα έναν αριθμό.', 'Pick an empty square, then tap a number.'));
const clearHint = () => { if (lit) { lit = null; hot = []; tip(''); } };
function endTip() { store.set('seenS', true); clearHint(); tip(''); draw(); }

/* ---------- Κίνηση ---------- */
const remember = () => { past.push(JSON.stringify([S.v, S.n, S.shown, cur])); if (past.length > 200) past.shift(); };
let typedAt = 0, typedD = 0;
function type(d) {
  if (S.done) return;
  if (d === typedD && Date.now() - typedAt < TWICE) return;
  typedD = d; typedAt = Date.now(); clearHint();
  if (locked(cur)) return toast(given(cur) ? L('Αυτός ο αριθμός δεν αλλάζει. Διάλεξε άδειο τετράγωνο.', 'This number is fixed. Pick an empty square.') : L('Αυτός ο αριθμός είναι σωστός', 'This number is correct'), 2000);
  if (!store.get('seenS', false)) { store.set('seenS', true); tip(''); }
  if (notes) {
    remember(); delete S.v[cur]; wrong.delete(cur);
    const n = new Set(S.n[cur]); n.has(d) ? n.delete(d) : n.add(d); S.n[cur] = [...n].sort();
    if (!S.n[cur].length) delete S.n[cur];
    play('tap'); save(); return draw();
  }
  if (val(cur) === d) return erase();
  remember(); put(cur, d); after([cur]);
}
function put(i, d) {
  S.v[i] = d; delete S.n[i]; wrong.delete(i);
  if (d === +P.s[i] || !cfg.sAuto) for (const j of peers[i]) if (S.n[j]) { S.n[j] = S.n[j].filter(x => x !== d); if (!S.n[j].length) delete S.n[j]; }
}
function after(ks) {
  save();
  if (els.every((_, i) => good(i))) return win();
  const i = ks[0];
  if (cfg.sAuto && !good(i)) { play('bad'); toast(L('Δεν ταιριάζει εδώ', 'That does not fit here'), 1600); }
  else if (els.every((_, j) => val(j))) { play('bad'); toast(L('Κάπου υπάρχει λάθος. Πάτα «Βοήθεια» και «Έλεγξε τα λάθη».', 'There is a mistake. Tap Help, then “Check for mistakes”.'), 4500); }
  else {
    const full = cfg.sAuto && units.filter(x => x.u.includes(i) && x.u.every(good));
    play(full?.length ? 'good' : 'tap');
    if (full && matchMedia('(prefers-reduced-motion:no-preference)').matches) for (const j of new Set(full.flatMap(x => x.u))) els[j].animate?.([{}, { background: '#a6e3bd' }, {}], 600);
  }
  draw();
}
function erase() {
  typedD = 0;
  if (S.done) return; clearHint();
  if (given(cur) || locked(cur)) return val(cur) && toast(given(cur) ? L('Αυτός ο αριθμός δεν αλλάζει', 'This number is fixed') : L('Αυτός ο αριθμός είναι σωστός', 'This number is correct'), 1600);
  if (!val(cur) && !S.n[cur]) return;
  remember(); delete S.v[cur]; delete S.n[cur]; wrong.delete(cur); play('del'); save(); draw();
}
function undo() {
  typedD = 0;
  if (!past.length || S.done) return;
  [S.v, S.n, S.shown, cur] = JSON.parse(past.pop()); wrong.clear(); clearHint(); play('del'); save(); draw();
}
function win() {
  S.done = true; past = []; clearHint(); wrong.clear(); save(); play('win'); draw();
  const solved = P;
  setTimeout(() => {
    if (P !== solved || !S.done) return;
    const list = SUDOKU[P.id[0]], next = list.slice(list.indexOf(P) + 1).concat(list, ALL).find(p => p !== P && !progress(p).done), helped = S.helped || S.shown.length;
    dialog(L('Το έλυσες!', 'Solved!'), `<div class="win"><div class="stamp" aria-hidden="true">${[...L('ΜΠΡΑΒΟ', 'BRAVO!')].map(c => `<span>${c}</span>`).join('')}</div>
      <strong>${L('Μπράβο!', 'Well done!')}</strong><p>${!helped ? L('Το έλυσες χωρίς καμία βοήθεια.', 'You solved it without any help.') : L('Το σουντόκου ολοκληρώθηκε.', 'The sudoku is complete.')}</p><br>
      ${next ? `<button class="primary big" data-go="${next.id}">${L('Επόμενο', 'Next')}: ${nameOf(next.id)}</button>` : ''}
      <button class="plain" data-act="home">${L('Όλα τα σουντόκου', 'All puzzles')}</button></div>`);
  }, 900);
}

/* ---------- Βοήθεια ---------- */
const KIND = { box: ['κουτί', 'box'], row: ['γραμμή', 'row'], col: ['στήλη', 'column'] };
const here = t => L(t === 'box' ? 'αυτό το κουτί' : `αυτή τη ${KIND[t][0]}`, `this ${KIND[t][1]}`);
const inThe = t => L(t === 'box' ? 'στο κουτί' : `στη ${KIND[t][0]}`, `in the ${KIND[t][1]}`);
// Ένας αριθμός που μπαίνει τώρα, και το γιατί.
function findNumber() {
  for (const { t, u } of units) { const e = u.filter(i => !val(i)); if (e.length === 1) return { i: e[0], u, why: L(`Σε ${here(t)} λείπει μόνο ένας αριθμός. Ποιος είναι;`, `Only one number is missing in ${here(t)}. Which one?`) }; }
  for (const { t, u } of units) for (let d = 1; d <= N; d++) {
    const e = u.filter(i => cands(i).includes(d));
    if (e.length === 1) return { i: e[0], u, why: u.filter(i => fits(i).includes(d)).length > 1 ? L(`Με όσα βρήκαμε πριν, σε ${here(t)} το ${d} χωράει μόνο εδώ.`, `From what we found before, in ${here(t)} ${d} fits only here.`) : L(`Σε ${here(t)}, το ${d} χωράει μόνο εδώ.`, `In ${here(t)}, ${d} fits only here.`) };
  }
  for (let i = 0; i < N * N; i++) { const c = cands(i); if (c.length === 1) return { i, u: [...peers[i]], why: fits(i).length > 1 ? L(`Με όσα βρήκαμε πριν, εδώ μένει μόνο το ${c[0]}.`, `From what we found before, only ${c[0]} is left here.`) : L('Εδώ χωράει μόνο ένας αριθμός. Κοίτα τη γραμμή, τη στήλη και το κουτί.', 'Only one number fits here. Look at the row, column and box.') }; }
  return null;
}
// Στα δύσκολα, πριν μπει αριθμός πρέπει πρώτα να αποκλειστεί κάτι. Ίδιες τεχνικές με το tools/sudoku.py.
function findCross() {
  const all = range(N * N).map(cands), found = [];
  const add = (hot, u, ds, out, why) => { const o = out.filter(i => all[i].some(d => ds.includes(d))); if (o.length) found.push({ hot, u, ds, out: o, why }); };
  for (const a of units) for (let d = 1; d <= N; d++) {
    const s = a.u.filter(i => all[i].includes(d)); if (s.length < 2) continue;
    for (const b of units) if (b !== a && s.every(i => b.u.includes(i))) add(s, b.u, [d], b.u.filter(i => !s.includes(i)),
      L(`Σε ${here(a.t)}, το ${d} μπαίνει μόνο στα κίτρινα. Άρα δεν μπαίνει αλλού ${inThe(b.t)}.`, `In ${here(a.t)}, ${d} fits only in the yellow squares. So it goes nowhere else ${inThe(b.t)}.`));
  }
  for (const k of [2, 3]) for (const { t, u } of units) {
    const free = u.filter(i => all[i].length), go = (from, pick) => {
      if (pick.length === k) {
        const ds = [...new Set(pick.flatMap(i => all[i]))].sort();
        if (ds.length === k) add(pick, u, ds, free.filter(i => !pick.includes(i)), L(`Τα κίτρινα θα πάρουν τα ${ds.slice(0, -1).join(', ')} και ${ds.at(-1)}. Άρα αυτά δεν μπαίνουν αλλού ${inThe(t)}.`, `The yellow squares will take ${ds.slice(0, -1).join(', ')} and ${ds.at(-1)}. So these go nowhere else ${inThe(t)}.`));
        return;
      }
      for (let x = from; x < free.length; x++) if (all[free[x]].length <= k) go(x + 1, [...pick, free[x]]);
    };
    go(0, []);
  }
  // Καλύτερα εκείνος ο αποκλεισμός που δίνει αμέσως αριθμό.
  const keep = S.x || {};
  const best = found.find(f => { S.x = crossed(keep, f); return findNumber(); }) || found[0];
  S.x = keep; return best;
}
const crossed = (x, f) => { const n = { ...x }; for (const i of f.out) n[i] = [...new Set([...(n[i] || []), ...f.ds])]; return n; };
const markWrong = () => { wrong = new Set(range(N * N).filter(i => val(i) && !good(i))); return wrong.size; };
const HELP = {
  step() {
    if (markWrong()) { draw(); return toast(L('Διόρθωσε πρώτα τα κόκκινα', 'Fix the red numbers first'), 3000); }
    clearHint(); S.helped = true; notes = false;
    const s = findNumber();
    if (s) { cur = s.i; lit = s.u; tip(s.why); save(); return draw(); }
    const f = findCross();
    remember(); S.x = crossed(S.x, f); lit = f.u; hot = f.hot; cur = f.hot[0];
    for (const i of f.out) if (S.n[i]) { S.n[i] = S.n[i].filter(d => !f.ds.includes(d)); if (!S.n[i].length) delete S.n[i]; }
    tip(f.why, true); save(); draw();
  },
  number() {
    clearHint(); S.helped = true;
    if (given(cur) || good(cur)) cur = range(N * N).find(i => val(i) && !good(i)) ?? findNumber()?.i ?? range(N * N).find(i => !val(i));
    remember(); put(cur, +P.s[cur]); S.shown.push(cur); after([cur]);
  },
  check() { S.helped = true; save(); const n = markWrong(); draw(); toast(!n ? L('Ως εδώ όλα σωστά!', 'All correct so far!') : n === 1 ? L('Ένα λάθος, με κόκκινο χρώμα', 'One mistake, shown in red') : L(`${n} λάθη, με κόκκινο χρώμα`, `${n} mistakes, shown in red`), 3500); },
  fill() {
    if (markWrong()) { draw(); return toast(L('Διόρθωσε πρώτα τα κόκκινα', 'Fix the red numbers first'), 3000); }
    clearHint(); remember(); S.helped = true; for (let i = 0; i < N * N; i++) if (!val(i)) S.n[i] = cands(i); save(); draw();
  }
};
function showHelp() {
  dialog(L('Βοήθεια', 'Help'),
    opt('step', L('Δείξε μου το επόμενο βήμα', 'Show me the next step'), L('Σου λέει πού να κοιτάξεις και γιατί', 'Tells you where to look, and why')) +
    opt('number', L('Βάλε έναν αριθμό', 'Fill in one number'), L('Συμπληρώνει ένα τετράγωνο', 'Completes one square')) +
    opt('check', L('Έλεγξε τα λάθη', 'Check for mistakes'), L('Δείχνει με κόκκινο τα λάθη', 'Shows mistakes in red')) +
    opt('fill', L('Γράψε όλες τις σημειώσεις', 'Write all the notes'), L('Με μικρά νούμερα, ό,τι χωράει κάπου', 'Small numbers: everything that could fit')) +
    `<button class="opt" data-act="how">${L('Πώς παίζεται', 'How to play')}</button>`);
}
function showHow() {
  dialog(L('Πώς παίζεται', 'How to play'), L(`<ol>
    <li><b>Ο κανόνας είναι ένας:</b> σε κάθε γραμμή, σε κάθε στήλη και σε κάθε κουτί, κάθε αριθμός μπαίνει μία φορά.</li>
    <li><b>Πάτα ένα άδειο τετράγωνο</b> και μετά έναν αριθμό.</li>
    <li><b>Λάθος;</b> Πάτα «Σβήσε» ή «Αναίρεση».</li>
    <li><b>Έχεις αμφιβολία;</b> Με τις «Σημειώσεις» γράφεις μικρά νούμερα για να θυμάσαι τι χωράει.</li>
    <li><b>Κόλλησες;</b> Η «Βοήθεια» δείχνει το επόμενο βήμα και εξηγεί το γιατί.</li></ol>
    <p>Αν είναι η πρώτη σου φορά, ξεκίνα από τα «Μικρά», που έχουν αριθμούς ως το 6. Ό,τι γράφεις αποθηκεύεται μόνο του.</p>
    <button class="primary" data-act="close">Κατάλαβα</button>`, `<ol>
    <li><b>There is one rule:</b> each number appears once in every row, every column and every box.</li>
    <li><b>Tap an empty square,</b> then tap a number.</li>
    <li><b>Made a mistake?</b> Tap “Erase” or “Undo”.</li>
    <li><b>Not sure?</b> With “Notes” you can write small numbers to remember what could fit.</li>
    <li><b>Stuck?</b> “Help” shows the next step and explains why.</li></ol>
    <p>If this is your first time, start with “Mini”, which only goes up to 6. Your progress is saved automatically.</p>
    <button class="primary" data-act="close">Got it</button>`));
}
function showSettings() {
  dialog(L('Ρυθμίσεις', 'Settings'), sizeGroup() + langGroup() + group('sAuto', L('Να φαίνεται αμέσως αν ένας αριθμός είναι λάθος', 'Show mistakes straight away'), yesNo()) + soundGroups() + lookGroups() +
    (P ? `<button class="plain" data-act="restart" style="width:100%">${L('Ξεκίνα αυτό το σουντόκου από την αρχή', 'Start this sudoku again')}</button>` : ''));
}

/* ---------- Αρχική ---------- */
function mini(p, s) {
  const n = Math.sqrt(p.g.length), sq = i => `M${i % n + .08} ${Math.floor(i / n) + .08}h.84v.84h-.84z`, all = [...p.g].map((_, i) => i);
  return `<svg class="mini" viewBox="0 0 ${n} ${n}" aria-hidden="true"><path class="off" d="${all.filter(i => p.g[i] !== '0').map(sq).join('')}"/><path class="on" d="${all.filter(i => s.v[i]).map(sq).join('')}"/></svg>`;
}
function drawHome() {
  P = null; $('game').hidden = true; $('home').hidden = false; document.title = L('Σουντόκου', 'Sudoku');
  const last = cfg.sLast && byId(cfg.sLast), open = last && !progress(last).done, target = open ? last : SUDOKU[cfg.sLevel].concat(ALL).find(p => !progress(p).done);
  $('resume').hidden = !target;
  if (target) { $('resume').dataset.go = target.id; $('resume').innerHTML = `${mini(target, progress(target))}<span>${open ? L('Συνέχισε', 'Continue') : last ? L('Παίξε το επόμενο', 'Play the next one') : L('Ξεκίνα να παίζεις', 'Start playing')}<small>${nameOf(target.id)}</small></span>`; }
  $('levels').innerHTML = Object.keys(SUDOKU).map(l => { const t = L(...NAMES[l]); return `<button data-level="${l}" aria-pressed="${l === cfg.sLevel}">${t[0]}<small>${t[1] ? t[1] + ' · ' : ''}${L(`${SUDOKU[l].filter(p => progress(p).done).length} από ${SUDOKU[l].length}`, `${SUDOKU[l].filter(p => progress(p).done).length} of ${SUDOKU[l].length}`)}</small></button>`; }).join('');
  $('tiles').innerHTML = SUDOKU[cfg.sLevel].map((p, i) => {
    const s = progress(p), part = !s.done && Object.keys(s.v).length + Object.keys(s.n).length;
    return `<button class="tile ${s.done ? 'done' : part ? 'part' : ''}" data-go="${p.id}" aria-label="${nameOf(p.id)}${s.done ? L(', λυμένο', ', solved') : part ? L(', μισό', ', started') : ''}">${mini(p, s)}<b>${i + 1}</b>${s.done ? '<small><svg><use href="#i-check"/></svg></small>' : ''}</button>`;
  }).join('');
}
function route() {
  closeDlg(); const id = location.hash.slice(1);
  if (byId(id)) openPuzzle(id); else { fromHome = false; if (stale) return location.reload(); drawHome(); scrollTo(0, 0); }
}
let fromHome = false;
const goHome = () => { closeDlg(); if (fromHome) { fromHome = false; return history.back(); } if (location.hash) history.replaceState(null, '', location.pathname); route(); };
const canReload = () => !P;

/* ---------- Χειρισμός ---------- */
const ACT = {
  settings: showSettings, how: showHow, help: showHelp, close: closeDlg, home: goHome, erase, undo, tip: endTip, more: () => HELP.step(),
  notes() { notes = !notes; typedD = 0; clearHint(); tip(''); draw(); if (notes) toast(L('Σημειώσεις: οι αριθμοί γράφονται μικροί', 'Notes: numbers are written small'), 2000); },
  restart() { dialog(L('Από την αρχή;', 'Start again?'), `<p>${L(`Θα σβηστούν όλα όσα έγραψες στο ${nameOf(P.id)}.`, `Everything you wrote in ${nameOf(P.id)} will be erased.`)}</p><button class="opt" data-act="wipe">${L('Ναι, σβήσ\' τα', 'Yes, erase it')}</button><button class="opt" data-act="close">${L('Όχι, άσ\' τα όπως είναι', 'No, keep it')}</button>`); },
  wipe() { store.set('s:' + P.id, { g: P.g, v: {}, n: {}, shown: [], done: false }); closeDlg(); openPuzzle(P.id); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('dlg')) closeDlg(); return; }
  const d = b.dataset;
  if (d.act) ACT[d.act]();
  else if (d.d) type(+d.d);
  else if (d.i) { if (S.done) return; clearHint(); cur = +d.i; typedD = 0; draw(); }
  else if (d.help) { closeDlg(); HELP[d.help](); }
  else if (d.go) { if (location.hash.slice(1) === d.go) route(); else if (P) { history.replaceState(null, '', '#' + d.go); route(); } else { fromHome = true; location.hash = d.go; } }
  else if (d.level) { cfg.sLevel = d.level; saveCfg(); drawHome(); }
  else if (d.set) {
    setOption(b);
    if (d.set === 'lang') { applyLang(); clearHint(); if (P) firstTip(); if (P) document.querySelector('.erase span').textContent = L('Σβήσε', 'Erase'); else drawHome(); showSettings(); }
    if (P) { fit(); draw(); }
  }
});
document.addEventListener('keydown', e => {
  if (!P || S.done || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key];
  if (m) {
    e.preventDefault(); const t = cur + m;
    if (t >= 0 && t < N * N && (Math.abs(m) > 1 || Math.floor(t / N) === Math.floor(cur / N))) { cur = t; clearHint(); typedD = 0; draw(); }
  } else if (/^[1-9]$/.test(e.key) && +e.key <= N) { typedD = 0; type(+e.key); }
  else if (['Backspace', 'Delete', '0'].includes(e.key)) { e.preventDefault(); erase(); }
  else if (/^[nνNΝ]$/.test(e.key)) ACT.notes();
});
addEventListener('hashchange', route);
new ResizeObserver(fit).observe($('board'));
applyCfg(); applyLang(); route();
