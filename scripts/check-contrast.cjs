const { theme } = require('../tailwind.config.js');

const c = theme.extend.colors;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const [r, g, b] = hex(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// Texte petit (≤ 14px) partout dans l'UI mono : seuil AA 4.5:1.
const PAIRS = [
  ['ink', c.ink, 'bg', c.bg],
  ['ink', c.ink, 'panel', c.panel],
  ['dim', c.dim, 'bg', c.bg],
  ['dim', c.dim, 'panel', c.panel],
  ['dim', c.dim, 'raised', c.raised],
  ['neon', c.neon.DEFAULT, 'panel', c.panel],
  ['cyan', c.cyan.DEFAULT, 'panel', c.panel],
  ['hot', c.hot.DEFAULT, 'panel', c.panel],
  ['tier.low', c.tier.low, 'panel', c.panel],
  ['noir sur neon (bouton)', '#000000', 'neon', c.neon.DEFAULT],
];

let fail = 0;
for (const [fa, a, fb, b] of PAIRS) {
  const r = ratio(a, b);
  const ok = r >= 4.5;
  if (!ok) fail++;
  process.stdout.write(`${ok ? 'OK ' : 'KO '} ${r.toFixed(2).padStart(5)}:1  ${fa} sur ${fb}\n`);
}
process.exit(fail ? 1 : 0);
