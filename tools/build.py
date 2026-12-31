#!/usr/bin/env python3
"""Φτιάχνει το puzzles.js από το bank.txt.   Χρήση: python3 tools/build.py
Μόνο διορθώσεις ερωτήσεων:  python3 tools/build.py --clues
Προσοχή: χωρίς το --clues αλλάζει τα σταυρόλεξα, άρα μηδενίζεται η πρόοδος όσων παίζουν ήδη."""
import json, math, os, random, re, sys, unicodedata
from collections import Counter
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__))
COUNT = 24
#            στήλες, γραμμές, λέξεις (στόχος). Καμία λέξη δεν μπαίνει σε δύο σταυρόλεξα.
LEVELS = {'E': (8, 8, 10), 'M': (9, 9, 11), 'H': (10, 10, 13)}
LETTERS = set('ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ')

def plain(s):
    s = unicodedata.normalize('NFD', s.upper())
    return ''.join(c for c in s if not unicodedata.combining(c))

def load():
    bank, seen, lvl, errs = {k: {} for k in LEVELS}, set(), None, []
    for n, line in enumerate(open(os.path.join(HERE, 'bank.txt'), encoding='utf-8'), 1):
        line = line.strip()
        if not line or line[0] == '#': continue
        if line[0] == '[': lvl = line[1]; continue
        w, clue = line.split('|')
        if set(w) - LETTERS: errs.append(f'{n}: μη ελληνικό γράμμα στο {w}')
        if re.search('[A-Za-z]', clue): errs.append(f'{n}: λατινικό γράμμα: {clue}')
        if w in seen: errs.append(f'{n}: διπλό {w}')
        stem = w if len(w) < 5 else w[:max(4, len(w) - 2)]
        if any(t.startswith(stem) for t in re.findall(r'\w+', plain(clue))): errs.append(f'{n}: η ερώτηση προδίδει το {w}')
        seen.add(w); bank[lvl][w] = clue
    if errs: sys.exit('\n'.join(errs))
    return bank

def fits(g, own, w, r, c, d, R, C):
    """Πλήθος διασταυρώσεων, ή -1 αν δεν χωράει."""
    dr, dc = (0, 1) if d == 0 else (1, 0)
    er, ec = r + dr * (len(w) - 1), c + dc * (len(w) - 1)
    if r < 0 or c < 0 or er >= R or ec >= C: return -1
    if (r - dr, c - dc) in g or (er + dr, ec + dc) in g: return -1
    x = 0
    for i, ch in enumerate(w):
        p = (r + dr * i, c + dc * i)
        if p in g:
            if g[p] != ch or (p, d) in own: return -1   # όχι πάνω σε λέξη ίδιας φοράς
            x += 1
        elif (p[0] + dc, p[1] + dr) in g or (p[0] - dc, p[1] - dr) in g: return -1
    return -1 if x == len(w) else x

def attempt(job):
    seed, pool, use, R, C, target = job
    rng = random.Random(seed)
    words = sorted(pool, key=lambda w: use[w] * 1.0 + rng.random() * 1.2)[:260]
    first = rng.choice([w for w in words[:60] if 5 <= len(w) <= C])
    g, own, placed = {}, set(), []
    def put(w, r, c, d):
        for i, ch in enumerate(w):
            p = (r + i * d, c + i * (1 - d)); g[p] = ch; own.add((p, d))
        placed.append((w, r, c, d))
    put(first, rng.randrange(R), rng.randint(0, C - len(first)), 0)
    bias = rng.uniform(0, .8)             # οι μικρές λέξεις δένουν εύκολα: να μένουν και για τα επόμενα
    left = [w for w in words if w != first]
    while len(placed) < target:
        best = None
        for w in left:
            for (r, c), ch in g.items():
                for i, k in enumerate(w):
                    if k != ch: continue
                    for d in (0, 1):
                        rr, cc = r - i * d, c - i * (1 - d)
                        x = fits(g, own, w, rr, cc, d, R, C)
                        if x > 0:
                            s = x * 4 + len(w) * bias - use[w] * .7 + rng.random() * 2
                            if best is None or s > best[0]: best = (s, w, rr, cc, d)
        if not best: break
        put(*best[1:]); left.remove(best[1])
    crosses = sum(len(p[0]) for p in placed) - len(g)
    weak = 0
    for w, r, c, d in placed:
        n = sum((r + i*d + (1-d), c + i*(1-d) + d) in g or (r + i*d - (1-d), c + i*(1-d) - d) in g for i in range(len(w)))
        weak += n < 2
    return len(placed) * 6 + crosses * 1.5 - weak * 1.5 + .45 * sum(len(p[0]) for p in placed), placed

def finish(pid, placed, clues):
    r0 = min(p[1] for p in placed); c0 = min(p[2] for p in placed)
    placed = sorted((r - r0, c - c0, d, w) for w, r, c, d in placed)
    nums = {}
    for r, c, _, _ in placed: nums.setdefault((r, c), len(nums) + 1)
    return {'id': pid, 'rows': max(r + (len(w) - 1) * d for r, c, d, w in placed) + 1,
            'cols': max(c + (len(w) - 1) * (1 - d) for r, c, d, w in placed) + 1,
            'words': [[nums[(r, c)], r, c, d, w, clues[w]] for r, c, d, w in placed]}

def check(p):
    """Κάθε οριζόντια/κάθετη σειρά 2+ γραμμάτων πρέπει να είναι δηλωμένη λέξη."""
    g = {}
    for n, r, c, d, w, _ in p['words']:
        for i, ch in enumerate(w):
            assert g.setdefault((r + i*d, c + i*(1-d)), ch) == ch, p['id']
    runs = []
    for d in (0, 1):
        for a in range(p['cols'] if d else p['rows']):
            s = ''.join(g.get((b, a) if d else (a, b), ' ') for b in range(p['rows'] if d else p['cols']))
            runs += [x for x in s.split() if len(x) > 1]
    assert Counter(runs) == Counter(w[4] for w in p['words']), p['id']
    assert len(set(runs)) == len(runs), p['id']

TRIES = 110

HEAD = '// Παράγεται από το tools/build.py — μην το αλλάζετε με το χέρι.\nconst PUZZLES = '
OUT = os.path.join(HERE, '..', 'puzzles.js')

def update_clues():
    """Αλλάζει μόνο τις ερωτήσεις. Τα σταυρόλεξα και η πρόοδος των παικτών μένουν όπως είναι."""
    bank = {w: c for lvl in load().values() for w, c in lvl.items()}
    text = open(OUT, encoding='utf-8').read()
    res = json.loads(text[text.index('{'):text.rindex(';')]); n = 0
    for p in (p for ps in res.values() for p in ps):
        for w in p['words']:
            n += w[5] != bank[w[4]]; w[5] = bank[w[4]]
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(HEAD); json.dump(res, f, ensure_ascii=False, separators=(',', ':')); f.write(';\n')
    print('Άλλαξαν', n, 'ερωτήσεις')

if __name__ == '__main__' and '--clues' in sys.argv:
    update_clues()
elif __name__ == '__main__':
    bank, uses, pools, res = load(), {}, {}, {k: [] for k in LEVELS}
    for k, (C, R, target) in LEVELS.items():
        uses[k], pools[k] = Counter(), dict(bank[k])
        pools[k] = {w: c for w, c in pools[k].items() if len(w) <= max(R, C)}
    with Pool() as pool:
        for n in range(1, COUNT + 1):
            jobs = [(f'{k}-{n}-{t}', [w for w in pools[k] if not uses[k][w]], uses[k], LEVELS[k][1], LEVELS[k][0], LEVELS[k][2])
                    for k in LEVELS for t in range(TRIES)]
            tries = pool.map(attempt, jobs, chunksize=2)
            for i, k in enumerate(LEVELS):
                best = max(filter(None, tries[i * TRIES:(i + 1) * TRIES]), key=lambda t: t[0])[1]
                for p in best: uses[k][p[0]] += 1
                res[k].append(finish(f'{k}{n}', best, pools[k])); check(res[k][-1])
    every = [w[4] for ps in res.values() for p in ps for w in p['words']]
    assert len(every) == len(set(every)), 'επανάληψη λέξης'
    for k, ps in res.items():
        cnt = Counter(w[4] for p in ps for w in p['words'])
        print(k, *[len(p['words']) for p in ps])
        print(k, 'λέξεις/σταυρόλεξο', min(len(p['words']) for p in ps), '-', max(len(p['words']) for p in ps),
              '| διαφορετικές', len(cnt), '| συχνότερες', cnt.most_common(3))
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(HEAD); json.dump(res, f, ensure_ascii=False, separators=(',', ':')); f.write(';\n')
