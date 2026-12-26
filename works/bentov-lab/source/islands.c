#include <math.h>
#include <stdlib.h>
/* The same oscillators and links as jello.c, with no push: let them settle and see how many separate islands form.
 Build: gcc -O3 -march=native -ffast-math -shared -fPIC islands.c -o islands.so -lm */
void settle(int n, int updates, double *restrict th, double *restrict A, const double *w, double K, double k, double eta) {
 double dt = .05, *s = malloc(8 * n), *c = malloc(8 * n), *C = malloc(8L * n * n);
 for (int u = 0; u < updates; u++) {
  for (int t = 0; t < 10; t++) { for (int i = 0; i < n; i++) { s[i] = sin(th[i]); c[i] = cos(th[i]); }
   for (int i = 0; i < n; i++) { double a = 0, b = 0, *r = A + (long)i * n; for (int j = 0; j < n; j++) { a += r[j] * s[j]; b += r[j] * c[j]; } th[i] += dt * (w[i] + K / k * (c[i] * a - s[i] * b)); } }
  for (int i = 0; i < n; i++) { s[i] = sin(th[i]); c[i] = cos(th[i]); }
  for (int i = 0; i < n; i++) { double *r = C + (long)i * n, *a = A + (long)i * n; for (int j = 0; j < n; j++) r[j] = a[j] + eta * .5 * (1 + c[i] * c[j] + s[i] * s[j]);
   r[i] = -9; double lo = -1, hi = 2; for (int b = 0; b < 22; b++) { double m = .5 * (lo + hi), x = 0; for (int j = 0; j < n; j++) { double v = r[j] - m; v = v < 0 ? 0 : v; x += v > 1 ? 1 : v; } if (x > k) lo = m; else hi = m; }
   for (int j = 0; j < n; j++) { double v = r[j] - lo; r[j] = v < 0 ? 0 : v > 1 ? 1 : v; } }
  for (int i = 0; i < n; i++) for (int j = 0; j < i; j++) A[(long)i * n + j] = A[(long)j * n + i] = .5 * (C[(long)i * n + j] + C[(long)j * n + i]);
 }
 free(s); free(c); free(C);
}
