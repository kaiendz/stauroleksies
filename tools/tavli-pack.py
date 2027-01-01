#!/usr/bin/env python3
"""Γράφει το tavli-net.js από τα βάρη που έβγαλε το tavli-train.   Χρήση: python3 tools/tavli-pack.py <αρχείο βαρών>"""
import base64, os, struct, sys
w = [float(x) for x in open(sys.argv[1])]
top = max(map(abs, w))
assert len(w) == 197 * 48 + 49 * 3 and all(x == x for x in w) and top < 200, (len(w), top)
k = top / 32000
b = base64.b64encode(struct.pack(f'<{len(w)}h', *(round(x / k) for x in w))).decode()
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tavli-net.js')
open(p, 'w').write('// Παράγεται από το tools/tavli-pack.py — μην το αλλάζετε με το χέρι.\nconst TAVLI_NET = { k: ' + repr(k) + ', w: "' + b + '" };\nif (typeof global !== "undefined") global.TAVLI_NET = TAVLI_NET;\n')
