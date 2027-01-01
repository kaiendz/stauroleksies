// Εκπαιδεύει τον αντίπαλο στις Πόρτες παίζοντας μόνος του (TD-learning) και γράφει τα βάρη του.
//   gcc -O3 -march=native -ffast-math tools/tavli-train.c -lm -o /tmp/tavli-train
//   /tmp/tavli-train <δευτερόλεπτα> <σπόρος> <αρχείο βαρών>      και μετά  python3 tools/tavli-pack.py <αρχείο βαρών>
// Κάθε πλευρά μετρά από τη δική της μεριά: 1–24 οι θέσεις (1 η πιο κοντινή στο μάζεμα), 25 η φυλακή, 0 τα μαζεμένα.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
#define NI 196
#define NH 48
#define NO 3              // πιθανότητα νίκης, διπλής νίκης, διπλής ήττας για όποιον μόλις έπαιξε
typedef struct { signed char me[26], op[26]; } B;
static float w1[NI + 1][NH], w2[NH + 1][NO];
static unsigned long long rs;
static inline unsigned rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs >> 32; }
static float uni(void) { return rnd() / 4294967296.f; }
// Με όριο: αλλιώς ο εκθέτης ξεφεύγει και όλα τα βάρη γίνονται NaN.
static inline float sig(float x) { x = x > 15 ? 15 : x < -15 ? -15 : x; return 1 / (1 + expf(-x)); }
static int idx[NI + 1]; static float val[NI + 1]; static int nx;
static void enc(const B *b) {
  nx = 0;
  for (int s = 0; s < 2; s++) {
    const signed char *p = s ? b->op : b->me; int o = s * 98;
    for (int i = 1; i <= 24; i++) { int n = p[i], k = o + (i - 1) * 4;
      if (n >= 1) { idx[nx] = k; val[nx++] = 1; } if (n >= 2) { idx[nx] = k + 1; val[nx++] = 1; }
      if (n >= 3) { idx[nx] = k + 2; val[nx++] = 1; } if (n > 3) { idx[nx] = k + 3; val[nx++] = (n - 3) * .5f; } }
    if (p[25]) { idx[nx] = o + 96; val[nx++] = p[25] * .5f; } if (p[0]) { idx[nx] = o + 97; val[nx++] = p[0] / 15.f; }
  }
  idx[nx] = NI; val[nx++] = 1;
}
static float h[NH], out[NO];
static void fwd(const B *b) {
  enc(b); float a[NH] = {0};
  for (int k = 0; k < nx; k++) { float v = val[k], *w = w1[idx[k]]; for (int j = 0; j < NH; j++) a[j] += v * w[j]; }
  for (int j = 0; j < NH; j++) h[j] = sig(a[j]);
  for (int o = 0; o < NO; o++) { float s = w2[NH][o]; for (int j = 0; j < NH; j++) s += h[j] * w2[j][o]; out[o] = sig(s); }
}
static void learn(const B *b, const float *t, float lr) {
  fwd(b); float g[NH] = {0}, e[NO];
  for (int o = 0; o < NO; o++) e[o] = (t[o] - out[o]) * lr;
  for (int j = 0; j < NH; j++) { for (int o = 0; o < NO; o++) g[j] += e[o] * w2[j][o]; g[j] *= h[j] * (1 - h[j]); }
  for (int o = 0; o < NO; o++) { for (int j = 0; j < NH; j++) w2[j][o] += e[o] * h[j]; w2[NH][o] += e[o]; }
  for (int k = 0; k < nx; k++) { float v = val[k], *w = w1[idx[k]]; for (int j = 0; j < NH; j++) w[j] += v * g[j]; }
}
static int step(B *b, int from, int d) {          // μία κίνηση· 0 αν δεν γίνεται
  if (!b->me[from] || (b->me[25] && from != 25)) return 0;
  int to = from - d;
  if (to <= 0) { for (int i = 7; i <= 25; i++) if (b->me[i]) return 0;
    if (to < 0) for (int i = from + 1; i <= 6; i++) if (b->me[i]) return 0;
    b->me[from]--; b->me[0]++; return 1; }
  int q = 25 - to; if (b->op[q] > 1) return 0;
  if (b->op[q] == 1) { b->op[q] = 0; b->op[25]++; }
  b->me[from]--; b->me[to]++; return 1;
}
static B mv[6000]; static int nm, best;
static void gen(const B *b, const int *d, int n, int used, int start) {
  int any = 0;
  if (n) for (int f = start; f >= 1; f--) { B c = *b; if (step(&c, f, d[0])) { any = 1; gen(&c, d + 1, n - 1, used + 1, n > 1 && d[0] == d[1] ? f : 25); } }
  if (!any && used >= best && nm < 6000) { if (used > best) { best = used; nm = 0; }
    for (int i = nm - 1; i >= 0 && i > nm - 40; i--) if (!memcmp(&mv[i], b, sizeof(B))) return; mv[nm++] = *b; }
}
static void moves(const B *b, int x, int y) {
  nm = 0; best = 0;
  if (x == y) { int d[4] = {x, x, x, x}; gen(b, d, 4, 0, 25); return; }
  int p[2] = {x > y ? x : y, x > y ? y : x}, q[2] = {p[1], p[0]};
  gen(b, p, 2, 0, 25); gen(b, q, 2, 0, 25);        // πρώτα ο μεγάλος: αν παίζεται μόνο ένας, πρέπει ο μεγάλος
  if (best == 1) { nm = 0; best = 0; gen(b, p, 1, 0, 25); if (!best) { nm = 0; gen(b, q, 1, 0, 25); } }
}
static void start(B *b) { memset(b, 0, sizeof *b); b->me[6] = b->op[6] = 5; b->me[8] = b->op[8] = 3; b->me[13] = b->op[13] = 5; b->me[24] = b->op[24] = 2; }
static void flip(B *b) { signed char t[26]; memcpy(t, b->me, 26); memcpy(b->me, b->op, 26); memcpy(b->op, t, 26); }
static float eq(void) { return 2 * out[0] - 1 + out[1] - out[2]; }
int main(int c, char **v) {
  double secs = atof(v[1]); rs = 88172645463325252ULL ^ (atoll(v[2]) * 0x9E3779B97F4A7C15ULL);
  for (int i = 0; i <= NI; i++) for (int j = 0; j < NH; j++) w1[i][j] = (uni() - .5f) * .2f;
  for (int j = 0; j <= NH; j++) for (int o = 0; o < NO; o++) w2[j][o] = (uni() - .5f) * .2f;
  double said = 0; time_t t0 = time(0); long games = 0, plies = 0; float lr = .1f;
  for (; difftime(time(0), t0) < secs; games++) {
    double f = difftime(time(0), t0) / secs; lr = f < .3 ? .1f : f < .6 ? .03f : f < .85 ? .01f : .003f;
    if (f > said) { said += .1; float m = 0; for (int i = 0; i <= NI; i++) for (int j = 0; j < NH; j++) if (fabsf(w1[i][j]) > m) m = fabsf(w1[i][j]);
      B s; start(&s); fwd(&s); fprintf(stderr, "%.0f%% games %ld start %.3f %.3f %.3f max %.2f\n", f * 100, games, out[0], out[1], out[2], m); }
    B b, prev; int has = 0; start(&b);
    for (;;) {
      int x = rnd() % 6 + 1, y = rnd() % 6 + 1; moves(&b, x, y); plies++;
      int bi = 0; float be = -9, bo[NO];
      for (int i = 0; i < nm; i++) { fwd(&mv[i]); float e = eq(); if (e > be) { be = e; bi = i; memcpy(bo, out, sizeof bo); } }
      B n = mv[bi]; int over = n.me[0] == 15;
      if (over) { bo[0] = 1; bo[1] = n.op[0] == 0; bo[2] = 0; } else { if (n.op[0]) bo[1] = 0; if (n.me[0]) bo[2] = 0; }
      if (has) { float t[NO] = {1 - bo[0], bo[2], bo[1]}; learn(&prev, t, lr); }
      if (over) { learn(&n, bo, lr); break; }
      prev = n; has = 1; b = n; flip(&b);
    }
  }
  fprintf(stderr, "%ld games, %.1f plies\n", games, (double)plies / games);
  FILE *o = fopen(v[3], "w"); for (int i = 0; i <= NI; i++) for (int j = 0; j < NH; j++) fprintf(o, "%.5g\n", w1[i][j]);
  for (int j = 0; j <= NH; j++) for (int k = 0; k < NO; k++) fprintf(o, "%.5g\n", w2[j][k]); fclose(o);
}
