#!/usr/bin/env python3
"""Φτιάχνει το sudoku-data.js.   Χρήση: python3 tools/sudoku.py
Κάθε σουντόκου έχει μία μόνο λύση και λύνεται με λογική, χωρίς μαντεψιά. Η δυσκολία βγαίνει από το ποιες
τεχνικές χρειάζονται. Αλλάζει όλα τα σουντόκου, άρα μηδενίζει την πρόοδο σε αυτά."""
import json, os, random
from itertools import combinations
from multiprocessing import Pool
COUNT = 40
#          πλευρά, ύψος και πλάτος κουτιού, λιγότεροι και περισσότεροι έτοιμοι αριθμοί
LEVELS = {'k': (6, 2, 3, 14, 17), 'e': (9, 3, 3, 38, 42), 'm': (9, 3, 3, 30, 34), 'h': (9, 3, 3, 24, 30)}

def shape(N, bh, bw):
    units = [[r * N + c for c in range(N)] for r in range(N)] + [[r * N + c for r in range(N)] for c in range(N)]
    units += [[(R + r) * N + C + c for r in range(bh) for c in range(bw)] for R in range(0, N, bh) for C in range(0, N, bw)]
    peers = [set().union(*(u for u in units if i in u)) - {i} for i in range(N * N)]
    return units, peers

def solutions(g, N, peers, rng=None, limit=2):
    """Έως limit λύσεις, διαλέγοντας πάντα το τετράγωνο με τις λιγότερες επιλογές."""
    g, out = list(g), []
    def go():
        best = None
        for i, v in enumerate(g):
            if v: continue
            opts = [d for d in range(1, N + 1) if all(g[p] != d for p in peers[i])]
            if best is None or len(opts) < len(best[1]): best = (i, opts)
            if len(opts) < 2: break
        if best is None: out.append(list(g)); return
        i, opts = best
        if rng: rng.shuffle(opts)
        for d in opts:
            g[i] = d; go(); g[i] = 0
            if len(out) >= limit: return
    go()
    return out

def grade(g, N, units, peers):
    """1: αρκεί «πού χωράει ο αριθμός στο κουτί», 2: απλά μοναδικά, 3: ζευγάρια και αποκλεισμοί, None: θέλει μαντεψιά."""
    g = list(g); cand = [set() if v else set(range(1, N + 1)) - {g[p] for p in peers[i]} for i, v in enumerate(g)]
    level, boxes = 1, units[2 * N:]
    def put(i, d):
        g[i] = d; cand[i] = set()
        for p in peers[i]: cand[p].discard(d)
    def hidden(us):
        for u in us:
            for d in range(1, N + 1):
                s = [i for i in u if d in cand[i]]
                if len(s) == 1: put(s[0], d); return True
    def naked():
        for i, c in enumerate(cand):
            if len(c) == 1: put(i, next(iter(c))); return True
    def drop(cells, ds):
        hit = False
        for i in cells:
            if cand[i] & ds: cand[i] -= ds; hit = True
        return hit
    def advanced():
        for a in units:                                  # αποκλεισμός ανάμεσα σε κουτί και γραμμή
            for d in range(1, N + 1):
                s = {i for i in a if d in cand[i]}
                if len(s) < 2: continue
                for b in units:
                    if b is not a and s <= set(b) and drop(set(b) - s, {d}): return True
        for u in units:                                  # φανερά ζευγάρια και τριάδες
            free = [i for i in u if cand[i]]
            for k in (2, 3):
                for t in combinations(free, k):
                    ds = set().union(*(cand[i] for i in t))
                    if len(ds) == k and drop(set(free) - set(t), ds): return True
    while 0 in g:
        if hidden(boxes): continue
        if naked() or hidden(units): level = max(level, 2); continue
        if advanced(): level = 3; continue
        return None
    return level

WANT = {'k': (1, 2), 'e': (1,), 'm': (2,), 'h': (3,)}
def make(job):
    k, n = job
    N, bh, bw, lo, hi = LEVELS[k]; units, peers = shape(N, bh, bw); rng = random.Random(f'{k}{n}')
    while True:
        sol = solutions([0] * N * N, N, peers, rng, 1)[0]
        g, order, goal = list(sol), list(range(N * N)), rng.randint(lo, hi)
        rng.shuffle(order)
        for i in order:
            j = N * N - 1 - i                            # συμμετρικά, όπως στα περιοδικά
            if not g[i] or sum(map(bool, g)) <= goal: continue
            keep = g[i], g[j]; g[i] = g[j] = 0
            if len(solutions(g, N, peers)) > 1 or (k != 'h' and (grade(g, N, units, peers) or 9) > WANT[k][-1]): g[i], g[j] = keep
        left = sum(map(bool, g))
        if left <= hi and grade(g, N, units, peers) in WANT[k]:
            return k, left, ''.join(map(str, g)), ''.join(map(str, sol))

if __name__ == '__main__':
    with Pool() as pool: made = pool.map(make, [(k, n) for k in LEVELS for n in range(COUNT)], chunksize=1)
    out = {}
    for k in LEVELS:
        ps = sorted((m for m in made if m[0] == k), key=lambda m: -m[1])    # από τα πιο εύκολα στα πιο δύσκολα
        assert len({m[2] for m in ps}) == COUNT
        out[k] = [{'id': f'{k}{i + 1}', 'g': m[2], 's': m[3]} for i, m in enumerate(ps)]
        print(k, 'έτοιμοι αριθμοί', ps[-1][1], '-', ps[0][1])
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sudoku-data.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('// Παράγεται από το tools/sudoku.py — μην το αλλάζετε με το χέρι.\nconst SUDOKU = ' + json.dumps(out, separators=(',', ':')) + ';\n')
