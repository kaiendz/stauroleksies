'use strict';
// Κοινά για το μενού και όλα τα παιχνίδια: ρυθμίσεις, γλώσσα, ήχοι, παράθυρα, εκδόσεις.
const $ = id => document.getElementById(id);

/* ---------- Αποθήκευση ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('stavro:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('stavro:' + k, JSON.stringify(v)); } catch { /* ιδιωτική περιήγηση */ } }
};
const cfg = Object.assign({ size: 1, letters: 'smart', auto: true, sound: true, haptic: true, read: false, voice: '', rate: .95, dark: false, scene: 'kafeneio', level: 'E', last: null, lang: 'el', game: null, sLevel: 'e', sLast: null, sAuto: true, tMode: 'cpu', tLevel: 'e', tGoal: 3, tSlow: false, tLast: null }, store.get('cfg', {}));
const saveCfg = () => store.set('cfg', cfg);
// Τα σταυρόλεξα είναι μόνο στα ελληνικά. Το μενού και το σουντόκου μιλούν και αγγλικά.
const GREEK = document.documentElement.hasAttribute('data-greek');
const L = (el, en) => cfg.lang === 'en' && !GREEK ? en : el;
const applyLang = () => {
  document.documentElement.lang = L('el', 'en');
  for (const e of document.querySelectorAll('[data-en]')) { e.dataset.el ??= e.textContent; e.textContent = L(e.dataset.el, e.dataset.en); }
  for (const e of document.querySelectorAll('[data-en-label]')) { e.dataset.elLabel ??= e.getAttribute('aria-label'); e.setAttribute('aria-label', L(e.dataset.elLabel, e.dataset.enLabel)); }
};
const applyCfg = () => {
  document.documentElement.dataset.size = cfg.size;
  document.documentElement.toggleAttribute('data-dark', cfg.dark);
  document.documentElement.dataset.scene = cfg.scene;
  document.documentElement.toggleAttribute('data-read', cfg.read);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--head').trim();
};

/* ---------- Μηνύματα και παράθυρα ---------- */
let toastT;
function toast(t, ms = 2400) {
  const e = $('toast'), open = $('dlg').open;
  (open ? $('dlg') : document.body).append(e);
  e.textContent = t; e.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms);
}

function dialog(title, html) {
  $('dlgTitle').textContent = title; $('dlgBody').innerHTML = html;
  if (!$('dlg').open) $('dlg').showModal();
  $('dlg').scrollTop = 0;
}
const closeDlg = () => { if ($('dlg').open) $('dlg').close(); };
const opt = (h, t, s) => `<button class="opt" data-help="${h}">${t}<small>${s}</small></button>`;
// Το χέρι που τρέμει πατά συχνά δύο φορές: το δεύτερο πάτημα δεν πρέπει να κάνει κάτι άλλο.
const TWICE = 450;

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

/* ---------- Ρυθμίσεις ---------- */
const SCENES = { kafeneio: ['Καφενείο', 'Kafeneio'], aigaio: ['Αιγαίο', 'Aegean'], elaionas: ['Ελαιώνας', 'Olive grove'], akropoli: ['Ακρόπολη', 'Acropolis'] };
const yesNo = () => [[true, L('Ναι', 'Yes')], [false, L('Όχι', 'No')]];
const sizeGroup = () => group('size', L('Μέγεθος γραμμάτων', 'Text size'), [[1, L('Κανονικό', 'Normal')], [2, L('Μεγάλο', 'Large')], [3, L('Πολύ μεγάλο', 'Very large')]]);
const soundGroups = () => group('sound', L('Ήχοι', 'Sounds'), yesNo()) +
  (CAN_BUZZ ? group('haptic', IOS ? L('Δόνηση (σε όσα iPhone το επιτρέπουν)', 'Vibration (on iPhones that allow it)') : L('Δόνηση στα πατήματα', 'Vibration'), yesNo()) : '');
const lookGroups = () => `<div class="set"><p>${L('Φόντο', 'Background')}</p><div class="scenes" role="group" aria-label="${L('Φόντο', 'Background')}">` + Object.entries(SCENES).map(([v, t]) =>
  `<button data-set="scene" data-v='"${v}"' aria-pressed="${cfg.scene === v}" style="background-image:url(bg/${v}.svg)">${L(...t)}</button>`).join('') + '</div></div>' +
  group('dark', L('Χρώμα οθόνης', 'Screen colour'), [[false, L('Φωτεινό', 'Light')], [true, L('Σκούρο', 'Dark')]]);
const langGroup = () => group('lang', 'Γλώσσα / Language', [['el', 'Ελληνικά'], ['en', 'English']]);
// Αλλάζει μια ρύθμιση από το κουμπί της.
function setOption(b) {
  const d = b.dataset; cfg[d.set] = JSON.parse(d.v); saveCfg(); applyCfg();
  for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b);
  if (d.set === 'sound') play('good');
  if (d.set === 'haptic') buzz('good');
}
const group = (name, title, list) => `<div class="set"><p>${title}</p><div class="levels" role="group" aria-label="${title}">` +
  list.map(([v, t]) => `<button data-set="${name}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[name] === v}">${t}</button>`).join('') + '</div></div>';

let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
async function showInstall() {
  if (installEvt) { const e = installEvt; installEvt = null; e.prompt(); return; }
  dialog(L('Βάλ\' το στην οθόνη', 'Add to home screen'), L(`<p><b>iPhone ή iPad (Safari)</b></p><ol><li>Πάτα το κουμπί με το τετράγωνο και το βέλος προς τα πάνω.</li><li>Διάλεξε «Προσθήκη στην οθόνη Αφετηρίας».</li><li>Πάτα «Προσθήκη».</li></ol>
    <p><b>Android (Chrome)</b></p><ol><li>Πάτα τις τρεις τελείες επάνω δεξιά.</li><li>Διάλεξε «Προσθήκη στην αρχική οθόνη» ή «Εγκατάσταση».</li></ol>
    <p>Μετά ανοίγει με ένα πάτημα, ακόμα και χωρίς ίντερνετ.</p>`,
    `<p><b>iPhone or iPad (Safari)</b></p><ol><li>Tap the square button with the arrow pointing up.</li><li>Choose “Add to Home Screen”.</li><li>Tap “Add”.</li></ol>
    <p><b>Android (Chrome)</b></p><ol><li>Tap the three dots at the top right.</li><li>Choose “Add to Home screen” or “Install”.</li></ol>
    <p>It then opens with one tap, even without internet.</p>`));
}

/* ---------- Έκδοση ---------- */
// Υπάρχει νεότερη έκδοση· μπαίνει όταν ο παίκτης δεν είναι μέσα σε παιχνίδι. Κάθε σελίδα ορίζει το canReload.
let stale = false;
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const sw = navigator.serviceWorker; let had = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    stale = true; if (canReload() && !$('dlg').open) location.reload();
  });
  sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    // Το εικονίδιο στην οθόνη μένει ανοιχτό για μέρες: κοίτα για νέα έκδοση όταν ξανανοίγει.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
// Γυρίζοντας με το «πίσω», η σελίδα μπορεί να έρθει παλιά από τη μνήμη.
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
