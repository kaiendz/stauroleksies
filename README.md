# Σταυρόλεξα

Ελληνικά σταυρόλεξα για κινητό, τάμπλετ και υπολογιστή: μεγάλα γράμματα, εύκολη βοήθεια, χωρίς διαφημίσεις και χωρίς λογαριασμό. Παίζει και χωρίς ίντερνετ.

**Παίξε:** https://kaiendz.github.io/stauroleksies/

## Για όποιον το συντηρεί

- `index.html`, `home.js`: το μενού με τα παιχνίδια (ελληνικά και αγγλικά). Δεν χρειάζεται build.
- `crossword.html`, `crossword.js`: τα σταυρόλεξα (μόνο στα ελληνικά).
- `sudoku.html`, `sudoku.js`, `sudoku-data.js`: το σουντόκου (ελληνικά και αγγλικά). Τα 160 σουντόκου τα φτιάχνει το `tools/sudoku.py`.
- `tavli.html`, `tavli.js`, `tavli-engine.js`: το τάβλι (Πόρτες), με τον υπολογιστή ή για δύο παίκτες. Ο αντίπαλος είναι ένα μικρό νευρωνικό δίκτυο (`tavli-net.js`) που έμαθε παίζοντας με τον εαυτό του: `tools/tavli-train.c` και `tools/tavli-pack.py`.
- `common.js`, `style.css`: κοινά για όλα (ρυθμίσεις, γλώσσα, ήχοι, παράθυρα, εκδόσεις). Νέο παιχνίδι: μια σελίδα, μια εγγραφή στο `GAMES` του `home.js` και τα αρχεία στο `FILES` του `sw.js`.
- `tools/bank.txt`: οι λέξεις και οι ερωτήσεις, ανά δυσκολία.
- `python3 tools/build.py --clues`: περνά διορθώσεις στις ερωτήσεις χωρίς να αλλάξουν τα σταυρόλεξα.
- `python3 tools/scenes.py`: σχεδιάζει τα φόντα στο `bg/`.
- `python3 tools/build.py`: ελέγχει τις λέξεις και ξαναφτιάχνει το `puzzles.js`. Καμία λέξη δεν επαναλαμβάνεται. Αλλάζει τα σταυρόλεξα: όσα έχουν μισολυθεί χάνονται, εκτός αν μπουν στο `puzzles-old.js`.
- Πριν από κάθε δημοσίευση: `python3 tools/version.py` και μετά `node tools/test.js` και `node tools/test-sudoku.js` και `node tools/test-tavli.js` (θέλουν Playwright). Χωρίς το πρώτο, όσοι έχουν ήδη το παιχνίδι δεν παίρνουν τις αλλαγές.
- Δοκιμή τοπικά: `python3 -m http.server`

Γραμματοσειρά: Commissioner (SIL Open Font License, `fonts/OFL.txt`).
