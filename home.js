'use strict';
// Το μενού: συνέχισε από εκεί που έμεινες, ή διάλεξε παιχνίδι.
const canReload = () => true;
const CROSS = { E: 'Εύκολο', M: 'Μέτριο', H: 'Δύσκολο' };
const SUDO = { k: ['Μικρό', 'Mini'], e: ['Εύκολο', 'Easy'], m: ['Μέτριο', 'Medium'], h: ['Δύσκολο', 'Hard'] };
const GAMES = [
  { id: 'crossword', href: 'crossword.html', prefix: 'p:', total: 72, last: 'last', name: ['Σταυρόλεξα', 'Crosswords'],
    text: ['Λέξεις και ερωτήσεις', 'In Greek only'],
    title: id => L(`Σταυρόλεξο, ${CROSS[id[0]]} ${id.slice(1)}`, `Crossword ${id.slice(1)} (Greek)`),
    art: '<path class="a" d="M6 6h16v16H6zM24 6h16v16H24zM42 6h16v16H42zM24 24h16v16H24zM24 42h16v16H24zM42 42h16v16H42z"/><text x="14" y="19">Κ</text><text x="32" y="19">Α</text><text x="50" y="19">Ι</text><text x="32" y="37">Λ</text><text x="32" y="55">Α</text>' },
  { id: 'sudoku', href: 'sudoku.html', prefix: 's:', total: 160, last: 'sLast', name: ['Σουντόκου', 'Sudoku'],
    text: ['Αριθμοί και λογική', 'Numbers and logic'],
    title: id => `${L('Σουντόκου', 'Sudoku')}, ${L(...SUDO[id[0]])} ${id.slice(1)}`,
    art: '<path class="a" d="M6 6h52v52H6z"/><path class="l" d="M23.300 6v52M40.700 6v52M6 23.300h52M6 40.700h52"/><text x="14.700" y="19.500">5</text><text x="49.300" y="19.500">3</text><text x="32" y="37">7</text><text x="14.700" y="54">1</text><text x="49.300" y="54">9</text>' },
  { id: 'tavli', href: 'tavli.html', prefix: 't:', last: 'tLast', name: ['Τάβλι', 'Tavli'],
    text: ['Πόρτες', 'Greek backgammon'],
    title: () => L('Τάβλι, Πόρτες', 'Tavli (backgammon)'),
    count() { const s = store.get('tstats', { won: 0 }); return L(`Νίκες: ${s.won}`, `Matches won: ${s.won}`); },
    art: '<path class="a" d="M6 6h52v52H6z"/><path d="M8 6h12l-6 30zM26 6h12l-6 30zM44 6h12l-6 30zM17 58h12l-6-30zM35 58h12l-6-30z" fill="#8e2f25"/><circle cx="23" cy="50" r="7" fill="#fffaf0" stroke="#22201a" stroke-width="1.500"/><circle cx="23" cy="37" r="7" fill="#fffaf0" stroke="#22201a" stroke-width="1.500"/><circle cx="50" cy="14" r="7" fill="#22201a" stroke="#fffaf0" stroke-width="1.500"/>' }
];
function solved(g) {
  let n = 0;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('stavro:' + g.prefix) && store.get(k.slice(7), {}).done) n++; } } catch { /* χωρίς αποθήκευση */ }
  return Math.min(n, g.total);
}
function render() {
  applyLang(); document.title = L('Παιχνίδια', 'Games');
  // Όποιος έπαιζε πριν φτιαχτεί το μενού είχε μόνο σταυρόλεξα.
  const g = GAMES.find(x => x.id === (cfg.game || (cfg.last ? 'crossword' : ''))), id = g && cfg[g.last], s = id && store.get(g.prefix + id, null);
  $('resume').hidden = !id || !!s?.done || (g.id === 'tavli' && !s);
  if (!$('resume').hidden) { $('resume').href = `${g.href}#${id}`; $('resume').innerHTML = `<span>${L('Συνέχισε', 'Continue')}<small>${g.title(id)}</small></span><svg><use href="#i-next"/></svg>`; }
  $('games').innerHTML = GAMES.map(g => `<a class="gcard" href="${g.href}"><svg class="art" viewBox="0 0 64 64" aria-hidden="true">${g.art}</svg>
    <span><b>${L(...g.name)}</b><span>${L(...g.text)}</span><small>${g.count ? g.count() : L(`Λυμένα: ${solved(g)} από ${g.total}`, `Solved: ${solved(g)} of ${g.total}`)}</small></span></a>`).join('');
  $('lang').innerHTML = [['el', 'Ελληνικά'], ['en', 'English']].map(([v, t]) => `<button data-set="lang" data-v='"${v}"' lang="${v}" aria-pressed="${cfg.lang === v}">${t}</button>`).join('');
  document.querySelector('[data-act=install]').hidden = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
}
const ACT = { settings: () => dialog(L('Ρυθμίσεις', 'Settings'), sizeGroup() + langGroup() + soundGroups() + lookGroups()), install: showInstall, close: closeDlg };
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === $('dlg')) closeDlg(); return; }
  if (b.dataset.act) return ACT[b.dataset.act]();
  if (b.dataset.set) { setOption(b); if (b.dataset.set === 'lang') { render(); if ($('dlg').open) ACT.settings(); } }
});
applyCfg(); render();
