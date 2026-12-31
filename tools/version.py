#!/usr/bin/env python3
"""Γράφει στο sw.js την έκδοση, από το περιεχόμενο των αρχείων. Τρέξε το πριν από κάθε δημοσίευση:
αλλιώς όσοι έχουν ήδη το παιχνίδι δεν παίρνουν τις αλλαγές.   --check: μόνο έλεγχος."""
import hashlib, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SW = os.path.join(ROOT, 'sw.js')
text = open(SW, encoding='utf-8').read()
files = re.findall(r"'([^']+)'", text[text.index('const FILES'):text.index('];')])
h = hashlib.sha256(re.sub(r"const VERSION = '.*?'", '', text).encode())
for f in files:
    h.update(open(os.path.join(ROOT, 'index.html' if f == './' else f), 'rb').read())
new = re.sub(r"const VERSION = '.*?'", f"const VERSION = '{h.hexdigest()[:10]}'", text)
if '--check' in sys.argv:
    sys.exit(new != text and 'Παλιά έκδοση στο sw.js: τρέξε python3 tools/version.py')
open(SW, 'w', encoding='utf-8').write(new)
