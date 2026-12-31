'use strict';
const $ = id => document.getElementById(id);
const LEVELS = { E: 'Εύκολα', M: 'Μέτρια', H: 'Δύσκολα' };
const ONE = { E: 'Εύκολο', M: 'Μέτριο', H: 'Δύσκολο' };
const DIR = ['Οριζόντια', 'Κάθετα'], ARROW = ['→', '↓'];
const ALPHA = ['ΑΒΓΔΕΖΗΘ', 'ΙΚΛΜΝΞΟΠ', 'ΡΣΤΥΦΧΨΩ'];
const PHONE = ['ΕΡΤΥΘΙΟΠ', 'ΑΣΔΦΓΗΞΚΛ', 'ΖΧΨΩΒΝΜ'];
// Για όσους έχουν κανονικό πληκτρολόγιο γυρισμένο στα αγγλικά.
const LATIN = { A: 'Α', B: 'Β', G: 'Γ', D: 'Δ', E: 'Ε', Z: 'Ζ', H: 'Η', U: 'Θ', I: 'Ι', K: 'Κ', L: 'Λ', M: 'Μ', N: 'Ν', J: 'Ξ', O: 'Ο', P: 'Π', R: 'Ρ', S: 'Σ', W: 'Σ', T: 'Τ', Y: 'Υ', F: 'Φ', X: 'Χ', C: 'Ψ', V: 'Ω' };

const key = (r, c) => r + ',' + c;

/* ---------- Αποθήκευση ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('stavro:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('stavro:' + k, JSON.stringify(v)); } catch { /* ιδιωτική περιήγηση */ } }
};
const cfg = Object.assign({ size: 1, letters: 'smart', auto: true, sound: true, haptic: true, read: false, voice: '', rate: .95, dark: false, scene: 'kafeneio', level: 'E', last: null }, store.get('cfg', {}));
const saveCfg = () => store.set('cfg', cfg);
const applyCfg = () => {
  document.documentElement.dataset.size = cfg.size;
  document.documentElement.toggleAttribute('data-dark', cfg.dark);
  document.documentElement.dataset.scene = cfg.scene;
  document.documentElement.toggleAttribute('data-read', cfg.read);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--head').trim();
};

const byId = id => ALL.find(p => p.id === id);
const nameOf = id => `${ONE[id[0]]} ${id.slice(1)}`;
const sig = p => p.words.map(w => w[4]).join('');
// Το «ΟΔΗ» ήταν ορθογραφικό λάθος και άλλαξε σε δύο σταυρόλεξα· όσοι τα έπαιζαν κρατούν την πρόοδό τους.
const FIXED = { H1: 'ΟΠΗ', H5: 'ΩΔΗ' };
function migrate(p, s) {
  const a = FIXED[p.id];
  if (!a || !s || s.sig !== p.words.map(w => w[4] === a ? 'ΟΔΗ' : w[4]).join('')) return;
  const [, r, c, d] = p.words.find(w => w[4] === a);
  [...a].forEach((ch, i) => {
    const k = key(r + i * d, c + i * (1 - d));
    if (s.done || s.shown.includes(k)) s.v[k] = ch; else if (ch !== 'ΟΔΗ'[i] && s.v[k] === 'ΟΔΗ'[i]) delete s.v[k];
  });
  s.sig = sig(p); store.set('p:' + p.id, s);
}
function progress(p) {
  const s = store.get('p:' + p.id, null);
  migrate(p, s);
  return s && s.sig === sig(p) ? s : { sig: sig(p), v: {}, shown: [], done: false };
}

// Τα σταυρόλεξα ανανεώθηκαν. Όποιος είχε αρχίσει ή λύσει ένα παλιό το κρατά, ώσπου να το ξεκινήσει από την αρχή.
const FRESH = {};
for (const ps of Object.values(PUZZLES)) ps.forEach((p, i) => {
  FRESH[p.id] = p;
  const s = store.get('p:' + p.id, null), old = OLD_PUZZLES[p.id];
  if (!s || s.sig === sig(p) || !old) return;
  const q = progress(old);
  if (q.done || Object.keys(q.v).length) ps[i] = old;
});
let ALL = Object.values(PUZZLES).flat();

/* ---------- Κατάσταση παιχνιδιού ---------- */
let P = null, S = null, words = [], cells = {}, cur = null, w = null, few = new Set(), wrong = new Set();
const val = k => S.v[k] || '';
const filled = x => x.keys.every(val);
const right = x => x.keys.every((k, i) => val(k) === x.a[i]);
const locked = k => S.done || S.shown.includes(k) || (cfg.auto && cells[k].words.some(right));
const save = () => store.set('p:' + P.id, S);

function openPuzzle(id) {
  P = byId(id);
  if (!P) { location.hash = ''; return; }
  S = progress(P); cells = {}; wrong = new Set(); few = new Set(); w = null; cur = null;
  words = P.words.map(([n, r, c, d, a, clue]) => ({ n, d, a, clue, keys: [...a].map((_, i) => key(r + i * d, c + i * (1 - d))) }))
    .sort((a, b) => a.d - b.d || a.n - b.n);
  for (const x of words) x.keys.forEach((k, i) => {
    const o = cells[k] ||= { a: x.a[i], words: [], n: 0 };
    o.words[x.d] = x; if (!i) o.n = x.n;
  });
  for (const k in cells) cells[k].words = cells[k].words.filter(Boolean);
  cfg.last = id; cfg.level = id[0]; saveCfg();
  $('home').hidden = true; $('game').hidden = false;
  $('gameTitle').textContent = nameOf(id);
  document.title = nameOf(id) + ' – Σταυρόλεξα';
  buildGrid(); idle();
  pick(words.find(x => !right(x)) || words[0]);
}

function buildGrid() {
  const g = $('grid'); g.textContent = '';
  g.style.gridTemplateColumns = `repeat(${P.cols},auto)`;
  for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
    const o = cells[key(r, c)];
    if (!o) { g.append(document.createElement('span')); continue; }
    const b = document.createElement('button');
    b.className = 'cell'; b.dataset.k = key(r, c); b.tabIndex = -1;
    b.innerHTML = (o.n ? `<i>${o.n}</i>` : '') + '<span></span>';
    o.el = b; g.append(b);
  }
  fit();
}

function fit() {
  if (!P || $('game').hidden) return;
  const b = $('board'), W = b.clientWidth - 16, H = b.clientHeight - 16;
  const min = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mincell'));
  const cw = W / P.cols - 2, ch = H / P.rows - 2;
  // Στο κανονικό μέγεθος χωράει πάντα στο πλάτος· στα μεγαλύτερα μπορεί να κυλά και στις δύο κατευθύνσεις.
  const low = cfg.size === 1 ? Math.min(min, cw) : min;
  $('grid').style.setProperty('--c', Math.floor(Math.max(low, Math.min(cw, ch, 92))) + 'px');
  reveal();
}
// Κρατά ορατή όλη τη λέξη αν χωράει, αλλιώς το τρέχον τετράγωνο.
function reveal() {
  if (!w) return;
  const b = $('board'), B = b.getBoundingClientRect();
  const a = cells[w.keys[0]].el.getBoundingClientRect(), z = cells[w.keys.at(-1)].el.getBoundingClientRect(), c = cells[cur].el.getBoundingClientRect();
  const shift = (lo, hi, cl, ch, L, H) => {
    if (hi - lo > H - L - 12) { lo = cl; hi = ch; }
    return lo < L + 6 ? lo - L - 6 : hi > H - 6 ? hi - H + 6 : 0;
  };
  b.scrollBy({ left: shift(a.left, z.right, c.left, c.right, B.left, B.right), top: shift(a.top, z.bottom, c.top, c.bottom, B.top, B.bottom) });
}

// Τα γράμματα της λέξης μαζί με μερικά «ξένα», πάντα τα ίδια για την ίδια λέξη.
// Το πλήθος είναι σταθερό ανά επίπεδο, ώστε το σταυρόλεξο να μη μετακινείται από λέξη σε λέξη.
const KEYCOUNT = { E: 10, M: 12, H: 12 };
function lettersFor(x) {
  const set = new Set(x.a), pool = [...'ΑΕΗΙΟΥΩΚΛΜΝΠΡΣΤΑΕΙΟΣΤΒΓΔΘΦΧΖΞΨ'];
  let h = 7; for (const c of x.a + x.n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  while (set.size < KEYCOUNT[P.id[0]]) { h = (h * 1103515245 + 12345) >>> 0; set.add(pool[(h >>> 8) % pool.length]); }
  return [...set].sort();
}
// Η λέξη σε μεγάλα τετράγωνα, δίπλα στα πλήκτρα: εκεί γράφει κανείς, το σταυρόλεξο μένει σαν χάρτης.
function drawStrip() {
  const box = $('strip'); box.style.setProperty('--n', w.a.length);
  if (box.childElementCount !== w.a.length) box.innerHTML = '<button></button>'.repeat(w.a.length);
  w.keys.forEach((k, i) => {
    const e = box.children[i], g = cells[k].el.classList;
    e.dataset.s = k; e.textContent = val(k);
    const can = val(k) && !locked(k);
    e.className = ['cur', 'right', 'wrong', 'shown'].filter(c => g.contains(c)).join(' ') + (can ? ' can' : '');
    e.setAttribute('aria-label', `Γράμμα ${i + 1} από ${w.a.length}: ${val(k) || 'κενό'}${can ? ', πάτα για να σβηστεί' : ''}`);
  });
}
function buildKeys() {
  const box = $('keys'), smart = cfg.letters === 'smart'; box.textContent = '';
  let rows = cfg.letters === 'phone' ? PHONE : ALPHA;
  if (smart) { const l = lettersFor(w), h = Math.ceil(l.length / 2); rows = [l.slice(0, h), l.slice(h)]; }
  box.classList.toggle('smart', smart);
  for (const row of rows) {
    const d = document.createElement('div'); d.className = 'krow';
    for (const ch of row) {
      const b = document.createElement('button');
      b.textContent = ch; b.dataset.key = ch; b.disabled = few.has(w) && !w.a.includes(ch);
      d.append(b);
    }
    box.append(d);
  }
}

/* ---------- Εμφάνιση ---------- */
function draw() {
  for (const k in cells) {
    const o = cells[k], e = o.el, v = val(k), ok = v && (S.done || (cfg.auto && o.words.some(right)));
    e.lastChild.textContent = v;
    e.classList.toggle('word', w.keys.includes(k));
    e.classList.toggle('cur', k === cur);
    e.classList.toggle('shown', S.shown.includes(k));
    e.classList.toggle('right', !!ok && !S.shown.includes(k));
    e.classList.toggle('wrong', wrong.has(k));
    e.classList.toggle('can', !!v && w.keys.includes(k) && !locked(k));
    e.setAttribute('aria-label', `${o.words.map(x => x.n + ' ' + DIR[x.d]).join(', ')}: ${v || 'κενό'}${wrong.has(k) ? ', λάθος' : ''}`);
  }
  drawStrip();
  const ok = right(w) && (cfg.auto || S.done);
  // Όταν η λέξη βρεθεί, τα γράμματα δεν χρειάζονται: μένει μία μόνο προφανής κίνηση.
  if (ok && !$('pad').classList.contains('found')) foundAt = Date.now();
  $('pad').classList.toggle('found', ok); $('pad').classList.toggle('done', S.done);
  $('helpBtn').dataset.act = S.done ? 'restart' : 'help'; $('helpBtn').lastChild.textContent = S.done ? 'Ξανά' : 'Βοήθεια';
  $('nextBig').firstChild.textContent = S.done ? 'Όλα τα σταυρόλεξα' : 'Επόμενη λέξη';
  $('nextBig').dataset.act = S.done ? 'home' : 'next';
  coach(ok);
  $('clueNo').textContent = `${w.n} ${ARROW[w.d]}`;
  $('clue').classList.toggle('long', w.clue.length > 46);
  $('clueMeta').textContent = `${w.n} ${DIR[w.d]} ${ARROW[w.d]} ${ok ? 'Σωστό ✓' : w.a.length + ' γράμματα'}`;
  $('clueText').textContent = w.clue;
  $('clue').parentNode.classList.toggle('ok', ok);
  const n = words.filter(x => cfg.auto || S.done ? right(x) : filled(x)).length;
  const left = words.length - n;
  $('count').textContent = !n ? `${words.length} λέξεις` : !left ? 'Λύθηκε' : left === 1 ? 'Μένει 1 λέξη' : left <= words.length / 2 ? `Μένουν ${left} λέξεις` : `${n} από ${words.length} λέξεις`;
  $('bar').style.width = 100 * n / words.length + '%';
  clueList($('side'));
}
function clueList(box) {
  const top = box.scrollTop;
  box.innerHTML = '<div class="clues">' + [0, 1].map(d => `<h3>${DIR[d]}</h3>` + words.map((x, i) => {
    if (x.d !== d) return '';
    const f = cfg.auto || S.done ? right(x) : filled(x);
    return `<button data-w="${i}" class="${x === w ? 'sel ' : ''}${f ? 'fin' : ''}"><b>${x.n}</b><span>${x.clue}</span>${f ? '<svg role="img" aria-label="Συμπληρωμένη"><use href="#i-check"/></svg>' : `<small>${x.a.length} γράμματα</small>`}</button>`;
  }).join('')).join('') + '</div>';
  box.scrollTop = top;
}
// Οδηγίες την ώρα που χρειάζονται, μόνο στο πρώτο παιχνίδι: γράψε → επόμενη → διάλεξε ελεύθερα.
let lesson = store.get('seen', false) ? 3 : 0;
function coach(ok) {
  if (lesson === 0 && ok) lesson = 1;
  else if (lesson === 1 && !ok) lesson = 2;
  $('coach').hidden = lesson > 2 || S.done;
  $('coachText').textContent = ['Διάβασε την ερώτηση και πάτα τα γράμματα της απάντησης.', 'Τη βρήκες! Πάτα «Επόμενη λέξη».', 'Κόλλησες; Πάτα «Βοήθεια» ή διάλεξε άλλη λέξη.'][lesson] || '';
}
function endCoach() { lesson = 3; store.set('seen', true); coach(false); }
// Αν περάσει ώρα χωρίς κίνηση, το κουμπί της βοήθειας ξεχωρίζει διακριτικά. Δεν διακόπτει.
let idleT;
function idle() {
  $('helpBtn').classList.remove('hint'); clearTimeout(idleT);
  idleT = setTimeout(() => { if (P && !S.done && !right(w)) $('helpBtn').classList.add('hint'); }, 40000);
}
let toastT;
function toast(t, ms = 2400) {
  const e = $('toast'), open = $('dlg').open;
  (open ? $('dlg') : document.body).append(e);
  e.textContent = t; e.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms);
}

/* ---------- Ήχοι ---------- */
// Φτιάχνονται από τον κώδικα, χωρίς αρχεία: πούλι από τάβλι για τα γράμματα, νύξη χορδής για τις λέξεις.
function pluck(ac, out, hz, at, len, vol) {   // Karplus–Strong
  const sr = ac.sampleRate, n = Math.floor(sr * len), N = Math.round(sr / hz), buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = i < N ? Math.random() * 2 - 1 : .497 * (d[i - N] + (d[i - N - 1] || 0));
  for (let i = 0, e = Math.floor(sr * .05); i < e; i++) d[n - 1 - i] *= i / e;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 3200; g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start(at);
}
function knock(ac, out, hz, at, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(hz * .55, at + .05);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .002); g.gain.exponentialRampToValueAtTime(.0001, at + .07);
  o.connect(g).connect(out); o.start(at); o.stop(at + .08);
}
const SOUND = {
  tap: (a, o, t) => knock(a, o, 720, t, .22),
  del: (a, o, t) => knock(a, o, 380, t, .22),
  bad: (a, o, t) => { knock(a, o, 260, t, .3); knock(a, o, 210, t + .13, .3); },
  good: (a, o, t) => [[440, .05], [587.3, .17]].forEach(([h, d]) => { pluck(a, o, h, t + d, .9, .3); pluck(a, o, h * 2.003, t + d, .7, .12); }),
  win: (a, o, t) => [[293.7, 0], [311.1, .15], [370, .3], [392, .45], [440, .6], [392, .8], [370, .95], [440, 1.1], [587.3, 1.35]].forEach(([h, d], i) => {
    pluck(a, o, h, t + .1 + d, i === 8 ? 1.8 : .8, .3); pluck(a, o, h * 2.003, t + .1 + d, i === 8 ? 1.4 : .6, .12); })
};
/* ---------- Δόνηση ---------- */
// Android: κανονική δόνηση. iPhone: δεν την επιτρέπει σε ιστοσελίδες· ο διακόπτης του Safari δίνει ένα μικρό
// χτύπημα στα iOS 18 έως 26.4 περίπου. Όπου δεν γίνεται, απλώς δεν συμβαίνει τίποτα.
const BUZZ = { tap: 15, del: 25, bad: [45, 70, 45], good: [30, 60, 45], win: [40, 70, 40, 70, 120] };
const TOUCH = matchMedia('(any-pointer:coarse)').matches;
const IOS = !navigator.vibrate && 'switch' in HTMLInputElement.prototype;
const CAN_BUZZ = TOUCH && (!!navigator.vibrate || IOS);
let tick = null;
function buzz(name) {
  if (!cfg.haptic || !CAN_BUZZ) return;
  if (navigator.vibrate) { navigator.vibrate(BUZZ[name]); return; }
  if (!tick) {
    tick = document.createElement('label'); tick.hidden = true;
    tick.innerHTML = '<input type="checkbox" switch tabindex="-1">';
    tick.addEventListener('click', e => e.stopPropagation());
    document.body.append(tick);
  }
  tick.click();
  if (name !== 'tap' && name !== 'del') setTimeout(() => tick.click(), 110);
}

let AC = null;
// Ήχος και δόνηση μαζί, το καθένα με τη δική του ρύθμιση.
function play(name) {
  buzz(name);
  if (!cfg.sound) return;
  try {
    if (!AC) {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';   // iPhone: σέβεται τη σίγαση και δεν κόβει τη μουσική
      AC = new (window.AudioContext || window.webkitAudioContext)();
    }
    const go = () => SOUND[name](AC, AC.destination, AC.currentTime + .01);
    if (AC.state === 'running') go(); else AC.resume().then(go, () => {});
  } catch { /* χωρίς ήχο */ }
}

/* ---------- Ανάγνωση ---------- */
const TTS = window.speechSynthesis;
TTS?.getVoices();   // οι φωνές φορτώνουν στο παρασκήνιο
let speech = null, readT, unlocked = false;
const COUNT = ['', 'Ένα', 'Δύο', 'Τρία', 'Τέσσερα', 'Πέντε', 'Έξι', 'Επτά', 'Οκτώ', 'Εννέα', 'Δέκα', 'Έντεκα', 'Δώδεκα', 'Δεκατρία', 'Δεκατέσσερα', 'Δεκαπέντε'];
// Όπως θα το έλεγε άνθρωπος: χωρίς εισαγωγικά και παρενθέσεις, με ολόκληρες τις συντομογραφίες.
const spoken = t => t.replace(/π\.Χ\.?/g, 'προ Χριστού').replace(/[«»]/g, '').replace(/\s*\(/g, ', ').replace(/\)/g, '');
const clueSpeech = () => { const t = spoken(w.clue); return `${t}${/[.…;]$/.test(t) ? '' : '.'} ${COUNT[w.a.length] || w.a.length} γράμματα.`; };
// Οι ελληνικές φωνές της συσκευής, η πιο φυσική πρώτη.
const score = v => (/natural|neural|premium|φυσικ/i.test(v.name) ? 8 : 0) + (/enhanced|βελτιωμέν|siri/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 3 : 0) + (v.localService === false ? 2 : 0) - (/espeak|compact|eloquence/i.test(v.name + v.voiceURI) ? 5 : 0);
const greek = () => (TTS ? [...TTS.getVoices()] : []).filter(v => /^el/i.test(v.lang)).sort((a, b) => score(b) - score(a));
function hush() { clearTimeout(readT); TTS?.cancel(); }
// asked: το ζήτησε με πάτημα, άρα του λέμε αν δεν γίνεται.
function speak(text, asked) {
  if (!TTS) return asked && toast('Η συσκευή δεν μπορεί να διαβάσει δυνατά', 3500);
  const voices = TTS.getVoices(), g = greek(), v = g.find(x => x.voiceURI === cfg.voice) || g[0];
  if (voices.length && !v) return asked && toast('Η συσκευή δεν έχει ελληνική φωνή', 3500);
  hush();
  speech = new SpeechSynthesisUtterance(text); speech.lang = 'el-GR'; speech.rate = cfg.rate; if (v) speech.voice = v;
  TTS.speak(speech); unlocked = true;
}
// Μικρή αναμονή, ώστε όποιος περνά γρήγορα τις ερωτήσεις να ακούει μόνο την τελευταία.
function readClue() {
  hush();
  if (cfg.read && !S.done) readT = setTimeout(() => { if (P && w && !S.done) speak(clueSpeech()); }, 250);
}
// Το iPhone μιλά μόνο αν η πρώτη φορά γίνει μέσα σε πάτημα.
function unlockSpeech() {
  if (unlocked || !cfg.read || !TTS) return;
  unlocked = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

/* ---------- Κίνηση ---------- */
function pick(x, k) {
  const changed = x !== w;
  w = x; cur = k || x.keys.find(q => !val(q)) || x.keys[0];
  if (changed) buildKeys();
  draw(); reveal();
  if (changed) { showInSide(); readClue(); }
}
// Στην πλατιά οθόνη η λίστα ακολουθεί τη λέξη.
function showInSide() {
  const box = $('side'), e = box.querySelector('.sel'); if (!e || !box.clientHeight) return;
  const B = box.getBoundingClientRect(), r = e.getBoundingClientRect();
  if (r.top < B.top || r.bottom > B.bottom) box.scrollTop += r.top - B.top - (B.height - r.height) / 2;
}
function step(by) {
  const i = words.indexOf(w), n = words.length, full = !cfg.auto && words.every(filled);
  for (let j = 1; j <= n; j++) {
    const x = words[(i + by * j + n * j) % n];
    if (S.done || full || !(cfg.auto ? right(x) : filled(x)) || j === n) return pick(x);
  }
}
// Το χέρι που τρέμει πατά συχνά δύο φορές: το δεύτερο πάτημα δεν πρέπει να κάνει κάτι άλλο.
let foundAt = 0, removedAt = 0, removedK = null;
const TWICE = 450;
function tap(k) {
  if (k === removedK && Date.now() - removedAt < TWICE) return;
  const o = cells[k], other = o.words.find(x => x !== w);
  if (o.words.includes(w) && val(k) && !locked(k)) return remove(k);   // γράμμα της λέξης που γράφουμε
  if (k === cur && other) return pick(other, k);
  pick(o.words.includes(w) ? w : o.words[0], k);
}
function flip() { const o = cells[cur].words.find(x => x !== w); if (o) pick(o, cur); }

function type(ch) {
  if (S.done) return;
  if (!locked(cur)) {
    S.v[cur] = ch; wrong.delete(cur); play('tap');
    after(cells[cur].words);
    if (S.done) return;
  }
  const i = w.keys.indexOf(cur), rest = w.keys.slice(i + 1);
  cur = rest.find(k => !val(k)) || w.keys.find(k => !val(k)) || rest.find(k => !locked(k)) || cur;
  draw(); reveal();
}
// Πάτημα σε γραμμένο γράμμα: σβήνει και ο δείκτης μένει εκεί για το σωστό.
function remove(k) {
  if (val(k) && locked(k)) { if (!S.done) toast('Αυτό το γράμμα είναι σωστό', 1500); return; }
  if (val(k)) { delete S.v[k]; wrong.delete(k); save(); play('del'); removedK = k; removedAt = Date.now(); }
  pick(w, k);
}
function erase() {
  if (S.done) return;
  const i = w.keys.indexOf(cur);
  if (!val(cur) || locked(cur)) {
    const k = w.keys.slice(0, i).reverse().find(q => !locked(q));
    if (!k) { if (locked(cur)) toast('Αυτό το γράμμα είναι σωστό'); return; }
    cur = k;
  }
  if (val(cur)) play('del');
  delete S.v[cur]; wrong.delete(cur); save(); draw(); reveal();
}
// Μετά από κάθε γράμμα: σωστή λέξη; τέλος;
function after(touched) {
  save();
  if (words.every(right)) return win();
  if (Object.keys(cells).every(val)) { play('bad'); return toast('Κάπου υπάρχει λάθος. Πάτα «Βοήθεια» και μετά «Έλεγξε τα λάθη».', 4500); }
  if (!cfg.auto) return;
  const good = touched.filter(right);
  for (const x of good) for (const k of x.keys) {
    const e = cells[k].el; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
  }
  if (good.length) play('good');
  if (good.some(x => x !== w)) toast(good.includes(w) ? 'Σωστά! Βρήκες δύο λέξεις μαζί.' : 'Βρήκες και μια δεύτερη λέξη!', 1800);
  else if (!good.length && touched.includes(w) && filled(w)) { play('bad'); toast('Κάτι δεν ταιριάζει. Πάτα ένα γράμμα για να σβηστεί.', 3500); }
}
function win() {
  hush(); S.done = true; wrong.clear(); save(); draw(); play('win');
  const solved = P;
  setTimeout(() => {
    if (P !== solved || !S.done) return;   // έφυγε ήδη από το σταυρόλεξο
    const own = words.filter(x => !x.keys.some(k => S.shown.includes(k))).length;
    const list = PUZZLES[P.id[0]], next = list.slice(list.indexOf(P) + 1).concat(list, ALL).find(p => p !== P && !progress(p).done);
    dialog('Το έλυσες!', `<div class="win"><div class="stamp" aria-hidden="true">${[...'ΜΠΡΑΒΟ'].map(c => `<span>${c}</span>`).join('')}</div>
      <strong>Μπράβο!</strong><p>${own === words.length ? `Βρήκες και τις ${own} λέξεις χωρίς καμία βοήθεια.` : own > 1 ? `Βρήκες ${own} από τις ${words.length} λέξεις χωρίς βοήθεια.` : 'Το σταυρόλεξο ολοκληρώθηκε.'}</p><br>
      ${next ? `<button class="primary big" data-go="${next.id}">Επόμενο: ${nameOf(next.id)}</button>` : ''}
      <button class="plain" data-act="home">Όλα τα σταυρόλεξα</button></div>`);
  }, 700);
}

/* ---------- Βοήθεια ---------- */
const HELP = {
  letter() {
    const k = !locked(cur) && val(cur) !== cells[cur].a ? cur : w.keys.find((q, i) => val(q) !== w.a[i]);
    if (!k) return toast('Αυτή η λέξη είναι ήδη σωστή');
    show([k]);
  },
  clear() { w.keys.forEach(k => { if (!locked(k)) { delete S.v[k]; wrong.delete(k); } }); save(); play('del'); pick(w); },
  word() { show(w.keys.filter((k, i) => val(k) !== w.a[i])); },
  few() { few.add(w); buildKeys(); toast('Έμειναν λιγότερα γράμματα'); },
  check() {
    wrong = new Set(Object.keys(cells).filter(k => val(k) && val(k) !== cells[k].a));
    draw();
    toast(wrong.size ? (wrong.size === 1 ? 'Ένα λάθος, με κόκκινο χρώμα' : `${wrong.size} λάθη, με κόκκινο χρώμα`) : 'Ως εδώ όλα σωστά!', 3500);
  },
  async ask() {
    const pat = w.keys.map(k => val(k) || '_').join(' ');
    const text = `Βοήθησέ με στο σταυρόλεξο!\n«${w.clue}»\n${w.a.length} γράμματα: ${pat}`;
    if (navigator.share) { try { await navigator.share({ text }); } catch { /* ακυρώθηκε */ } return; }
    try { await navigator.clipboard.writeText(text); toast('Η ερώτηση αντιγράφηκε. Επικόλλησέ την σε ένα μήνυμα.', 3500); }
    catch { dialog('Στείλε αυτό το μήνυμα', `<p style="white-space:pre-line">${text}</p>`); }
  },
  say() { speak(clueSpeech(), true); }
};
function show(ks) {
  const touched = new Set();
  for (const k of ks) { S.v[k] = cells[k].a; if (!S.shown.includes(k)) S.shown.push(k); wrong.delete(k); cells[k].words.forEach(x => touched.add(x)); }
  after([...touched]);
  if (!S.done) { cur = w.keys.find(k => !val(k)) || cur; draw(); reveal(); }
}

/* ---------- Παράθυρα ---------- */
function dialog(title, html) {
  $('dlgTitle').textContent = title; $('dlgBody').innerHTML = html;
  if (!$('dlg').open) $('dlg').showModal();
  $('dlg').scrollTop = 0;
}
const closeDlg = () => { if ($('dlg').open) $('dlg').close(); };
const opt = (h, t, s) => `<button class="opt" data-help="${h}">${t}<small>${s}</small></button>`;
function showHelp() {
  if (S.done) return toast('Το σταυρόλεξο είναι λυμένο');
  dialog('Βοήθεια', `<p>${w.n} ${DIR[w.d]}: <b>${w.clue}</b></p>` +
    opt('few', 'Λίγη βοήθεια', 'Κρύβει τα γράμματα που δεν έχει η λέξη') +
    opt('letter', 'Ένα γράμμα', 'Γράφει ένα γράμμα της λέξης') +
    opt('word', 'Όλη η λέξη', 'Τη συμπληρώνει ολόκληρη') +
    '<details><summary>Περισσότερα</summary>' +
    opt('check', 'Έλεγξε τα λάθη', 'Δείχνει με κόκκινο τα λάθος γράμματα') +
    opt('say', 'Διάβασέ μου την ερώτηση', 'Την ακούς δυνατά') +
    opt('ask', 'Ρώτησε έναν δικό σου άνθρωπο', 'Στέλνει την ερώτηση με μήνυμα') +
    '<button class="opt" data-act="settings">Μέγεθος γραμμάτων και ρυθμίσεις</button>' +
    '<button class="opt" data-act="how">Πώς παίζεται</button></details>');
  if (filled(w)) $('dlgBody').querySelector('p').insertAdjacentHTML('afterend', opt('clear', 'Σβήσε αυτή τη λέξη', 'Για να τη γράψεις από την αρχή'));
  if (few.has(w)) $('dlgBody').querySelector('[data-help=few]').remove();
  if (Object.keys(cells).every(val)) $('dlgBody').querySelector('p').after($('dlgBody').querySelector('[data-help=check]'));
}
function showList() { dialog('Όλες οι ερωτήσεις', ''); clueList($('dlgBody')); $('dlgBody').querySelector('.sel')?.scrollIntoView({ block: 'center' }); }
function showHow() {
  dialog('Πώς παίζεται', `<ol>
    <li><b>Πάτα ένα τετράγωνο.</b> Η ερώτηση φαίνεται επάνω και η λέξη χρωματίζεται.</li>
    <li><b>Γράψε με τα μεγάλα γράμματα</b> της οθόνης. Τόνοι δεν χρειάζονται.</li>
    <li><b>Λάθος γράμμα;</b> Πάτα το και σβήνεται.</li>
    <li><b>Μόλις βρεις τη λέξη,</b> πάτα «Επόμενη λέξη». Με τα βέλη αλλάζεις ερώτηση όποτε θέλεις.</li>
    <li><b>Πάτα ξανά το ίδιο άδειο τετράγωνο</b> για να αλλάξεις από οριζόντια σε κάθετα.</li>
    <li><b>Κόλλησες;</b> Πάτα «Βοήθεια».</li></ol>
    <p>Ό,τι γράφεις αποθηκεύεται μόνο του. Μπορείς να σταματήσεις όποτε θέλεις.</p>
    <button class="primary" data-act="close">Κατάλαβα</button>`);
}
const SCENES = { kafeneio: 'Καφενείο', aigaio: 'Αιγαίο', elaionas: 'Ελαιώνας', akropoli: 'Ακρόπολη' };
const group = (name, title, list) => `<div class="set"><p>${title}</p><div class="levels" role="group" aria-label="${title}">` +
  list.map(([v, t]) => `<button data-set="${name}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[name] === v}">${t}</button>`).join('') + '</div></div>';
// Φαίνεται μόνο αν η συσκευή έχει πάνω από μία ελληνική φωνή. Τα ονόματα έρχονται από τη συσκευή.
function voiceGroup() {
  const g = greek(); if (g.length < 2) return '';
  const now = (g.find(v => v.voiceURI === cfg.voice) || g[0]).voiceURI, esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  return '<div class="set"><p>Φωνή</p><div class="levels" role="group" aria-label="Φωνή">' + g.slice(0, 6).map((v, i) => {
    const n = v.name.replace(/^(Microsoft|Google)\s+/i, '').replace(/\s+(Online\b.*|-\s.*)$/i, '');
    return `<button data-set="voice" data-v="${esc(JSON.stringify(v.voiceURI))}" aria-pressed="${v.voiceURI === now}">${i + 1}. ${esc(n)}</button>`;
  }).join('') + '</div></div>';
}
function showSettings() {
  dialog('Ρυθμίσεις',
    group('size', 'Μέγεθος γραμμάτων', [[1, 'Κανονικό'], [2, 'Μεγάλο'], [3, 'Πολύ μεγάλο']]) +
    group('read', 'Να διαβάζεται δυνατά κάθε ερώτηση', [[true, 'Ναι'], [false, 'Όχι']]) + '<div class="readopts">' + voiceGroup() +
    group('rate', 'Ταχύτητα ανάγνωσης', [[.78, 'Αργά'], [.95, 'Κανονικά']]) + '</div>' +
    group('sound', 'Ήχοι', [[true, 'Ναι'], [false, 'Όχι']]) +
    (CAN_BUZZ ? group('haptic', IOS ? 'Δόνηση (σε όσα iPhone το επιτρέπουν)' : 'Δόνηση στα γράμματα', [[true, 'Ναι'], [false, 'Όχι']]) : '') +
    group('letters', 'Ποια γράμματα να φαίνονται', [['smart', 'Λίγα, για κάθε λέξη'], ['alpha', 'Όλα, αλφαβητικά'], ['phone', 'Όλα, όπως στο κινητό']]) +
    group('auto', 'Να φαίνεται αμέσως αν μια λέξη είναι σωστή', [[true, 'Ναι'], [false, 'Όχι']]) +
    '<div class="set"><p>Φόντο</p><div class="scenes" role="group" aria-label="Φόντο">' + Object.entries(SCENES).map(([v, t]) =>
      `<button data-set="scene" data-v='"${v}"' aria-pressed="${cfg.scene === v}" style="background-image:url(bg/${v}.svg)">${t}</button>`).join('') + '</div></div>' +
    group('dark', 'Χρώμα οθόνης', [[false, 'Φωτεινό'], [true, 'Σκούρο']]) +
    ($('game').hidden ? '' : '<button class="plain" data-act="restart" style="width:100%">Ξεκίνα αυτό το σταυρόλεξο από την αρχή</button>'));
}
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
async function showInstall() {
  if (installEvt) { const e = installEvt; installEvt = null; e.prompt(); return; }
  dialog('Βάλ\' το στην οθόνη', `<p><b>iPhone ή iPad (Safari)</b></p><ol><li>Πάτα το κουμπί με το τετράγωνο και το βέλος προς τα πάνω.</li><li>Διάλεξε «Προσθήκη στην οθόνη Αφετηρίας».</li><li>Πάτα «Προσθήκη».</li></ol>
    <p><b>Android (Chrome)</b></p><ol><li>Πάτα τις τρεις τελείες επάνω δεξιά.</li><li>Διάλεξε «Προσθήκη στην αρχική οθόνη» ή «Εγκατάσταση».</li></ol>
    <p>Μετά ανοίγει με ένα πάτημα, ακόμα και χωρίς ίντερνετ.</p>`);
}

/* ---------- Αρχική ---------- */
// Μικρογραφία του σταυρόλεξου· τα γραμμένα τετράγωνα φαίνονται χρωματιστά.
function mini(p, s) {
  const seen = new Set(); let on = '', off = '';
  for (const [, r, c, d, a] of p.words) for (let i = 0; i < a.length; i++) {
    const y = r + i * d, x = c + i * (1 - d), k = key(y, x);
    if (seen.has(k)) continue; seen.add(k);
    const q = `M${x + .06} ${y + .06}h.88v.88h-.88z`;
    if (s.v[k]) on += q; else off += q;
  }
  return `<svg class="mini" viewBox="0 0 ${p.cols} ${p.rows}" aria-hidden="true"><path class="off" d="${off}"/><path class="on" d="${on}"/></svg>`;
}
function leftOf(p) {
  const v = progress(p).v, n = p.words.filter(([, r, c, d, a]) => [...a].some((ch, i) => v[key(r + i * d, c + i * (1 - d))] !== ch)).length;
  return n === p.words.length ? '' : n === 1 ? ' · μένει 1 λέξη' : ` · μένουν ${n} λέξεις`;
}
function drawHome() {
  P = null; w = null;
  $('game').hidden = true; $('home').hidden = false; document.title = 'Σταυρόλεξα';
  document.querySelector('[data-act=install]').hidden = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const last = cfg.last && byId(cfg.last), lp = last && progress(last);
  const target = last && !lp.done ? last : PUZZLES[cfg.level].concat(ALL).find(p => !progress(p).done);
  $('resume').hidden = !target;
  if (target) {
    $('resume').dataset.go = target.id;
    $('resume').innerHTML = `${mini(target, progress(target))}<span>${target === last ? 'Συνέχισε' : last ? 'Παίξε το επόμενο' : 'Ξεκίνα να παίζεις'}<small>${nameOf(target.id)}${leftOf(target)}</small></span>`;
  }
  $('levels').innerHTML = Object.keys(LEVELS).map(l => `<button data-level="${l}" aria-pressed="${l === cfg.level}">${LEVELS[l]}<small>${PUZZLES[l].filter(p => progress(p).done).length} από ${PUZZLES[l].length}</small></button>`).join('');
  const list = PUZZLES[cfg.level], st = list.map(progress);
  $('listTitle').textContent = 'Διάλεξε σταυρόλεξο';
  $('tiles').innerHTML = list.map((p, i) => {
    const part = !st[i].done && Object.keys(st[i].v).length;
    return `<button class="tile ${st[i].done ? 'done' : part ? 'part' : ''}" data-go="${p.id}" aria-label="${nameOf(p.id)}${st[i].done ? ', λυμένο' : part ? ', μισό' : ''}">${mini(p, st[i])}<b>${i + 1}</b>${st[i].done ? '<small><svg><use href="#i-check"/></svg></small>' : part ? '<small>μισό</small>' : ''}</button>`;
  }).join('');
}
let stale = false;   // υπάρχει νεότερη έκδοση· μπαίνει όταν ο παίκτης βρεθεί στην αρχική
function route() {
  closeDlg();
  hush();
  const id = location.hash.slice(1);
  if (byId(id)) openPuzzle(id); else { fromHome = false; if (stale) return location.reload(); drawHome(); scrollTo(0, 0); }
}
// Το «Πίσω» της εφαρμογής κάνει ό,τι και το «πίσω» του κινητού, ώστε να μη μαζεύονται σελίδες στο ιστορικό.
let fromHome = false;
const goHome = () => { closeDlg(); if (fromHome) { fromHome = false; return history.back(); } if (location.hash) { history.replaceState(null, '', location.pathname + location.search); } route(); };

/* ---------- Χειρισμός ---------- */
const ACT = {
  coach: endCoach, say: HELP.say,
  settings: showSettings, how: showHow, install: showInstall, help: showHelp, list: showList, close: closeDlg, home: goHome,
  prev: () => step(-1), next: () => step(1), flip,
  restart() {
    dialog('Από την αρχή;', `<p>Θα σβηστούν όλα τα γράμματα που έγραψες στο ${nameOf(P.id)}.</p><button class="opt" data-act="wipe">Ναι, σβήσ' τα</button><button class="opt" data-act="close">Όχι, άσ' τα όπως είναι</button>`);
  },
  wipe() {
    if (FRESH[P.id] !== P) {
      const ps = PUZZLES[P.id[0]], p = FRESH[P.id]; ps[ps.indexOf(P)] = p; ALL = Object.values(PUZZLES).flat();
      store.set('p:' + p.id, { sig: sig(p), v: {}, shown: [], done: false }); closeDlg(); return openPuzzle(p.id);
    }
    S = { sig: sig(P), v: {}, shown: [], done: false }; wrong.clear(); few = new Set(); save(); closeDlg(); w = null; pick(words[0]);
  }
};
document.addEventListener('click', e => {
  idle(); unlockSpeech();
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('dlg')) closeDlg(); return; }
  const d = b.dataset;
  if (b.id === 'nextBig' && Date.now() - foundAt < TWICE) return;
  if (d.act) ACT[d.act]();
  else if (d.key) type(d.key);
  else if (d.k) { tap(d.k); if (lesson === 2) endCoach(); }
  else if (d.s) remove(d.s);
  else if (d.w) { closeDlg(); pick(words[d.w]); }
  else if (d.help) { closeDlg(); HELP[d.help](); }
  else if (d.go) { if (location.hash.slice(1) === d.go) route(); else if (P) { history.replaceState(null, '', '#' + d.go); route(); } else { fromHome = true; location.hash = d.go; } }
  else if (d.level) { cfg.level = d.level; saveCfg(); drawHome(); }
  else if (d.set) {
    cfg[d.set] = JSON.parse(d.v); saveCfg(); applyCfg();
    if (d.set === 'sound') play('good');
    if (d.set === 'haptic') buzz('good');
    if (d.set === 'voice' || d.set === 'rate') speak(P && !S.done ? clueSpeech() : 'Έτσι θα ακούγονται οι ερωτήσεις.', true);
    if (d.set === 'read') { if (cfg.read) speak(P && !S.done ? clueSpeech() : 'Έτσι θα ακούγονται οι ερωτήσεις.', true); else hush(); }
    for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b);
    if (P) { buildKeys(); draw(); fit(); }
  }
});
document.addEventListener('keydown', e => {
  if (!P || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
  if (move) {
    e.preventDefault();
    let [r, c] = cur.split(',').map(Number);
    do { r += move[0]; c += move[1]; } while (r >= 0 && c >= 0 && r < P.rows && c < P.cols && !cells[key(r, c)]);
    const k = key(r, c);
    if (cells[k]) pick(cells[k].words.includes(w) ? w : cells[k].words.find(x => x.d === (move[0] ? 1 : 0)) || cells[k].words[0], k);
    return;
  }
  if (e.key === 'Backspace') { e.preventDefault(); return erase(); }
  if (e.key === 'Enter' && document.activeElement?.closest('.clue,.pad,.top,#side')) return;
  if (e.key === 'Enter') { e.preventDefault(); return step(e.shiftKey ? -1 : 1); }
  if (e.key.length !== 1) return;
  let ch = e.key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  ch = LATIN[ch] || ch;
  if (/^[Α-Ω]$/.test(ch)) { e.preventDefault(); type(ch); }
});
// Μετά από παράθυρο ή κουμπί, το πληκτρολόγιο επιστρέφει στο τετράγωνο (αλλιώς το Enter ξανανοίγει τη Βοήθεια).
$('dlg').addEventListener('close', () => { if (P && cur) cells[cur].el.focus({ preventScroll: true }); });
addEventListener('hashchange', route);
new ResizeObserver(fit).observe($('board'));
document.fonts?.ready.then(fit);

applyCfg();
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const sw = navigator.serviceWorker; let had = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    stale = true; if (!P && !$('dlg').open) location.reload();
  });
  sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    // Το εικονίδιο στην οθόνη μένει ανοιχτό για μέρες: κοίτα για νέα έκδοση όταν ξανανοίγει.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
