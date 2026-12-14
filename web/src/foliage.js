// Procedural foliage atlas. R is leaf lightness, G stores the relief of veins.
// Tree silhouettes come from the planted 3D branches, never camera-facing sprites.
import * as T from 'three';
export function foliage(r) {
  const c = document.createElement('canvas'),
    w = 512;
  c.width = w * 4;
  c.height = w * 2;
  const g = c.getContext('2d');
  function line(x, y, u, v, k, paint = '#907766') {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = paint;
    g.lineWidth = k;
    g.stroke();
  }
  function blade(type, x, y, a, size) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(size, size * (0.73 + r() * 0.39));
    const hue = 109 + 140 * r();
    g.beginPath();
    g.moveTo(0, 0);
    if (type === 0 || type === 5) {
      const l = type === 0 ? 0.63 : 0.52;
      for (let [u, v] of [
        [0.07, -0.18],
        [-0.08, -0.29],
        [0.21, -0.32],
        [0.13, -l],
        [0.34, -0.48],
        [0.39, -0.58],
        [0.45, -0.34],
        [0.54, -0.29],
        [0.75, -0.33],
        [0.7, -0.19],
        [1, 0],
        [0.72, 0.16],
        [0.74, 0.28],
        [0.56, 0.25],
        [0.41, 0.35],
        [0.29, 0.57],
        [0.25, 0.49],
        [0.09, l],
        [0.14, 0.34],
        [-0.08, 0.29],
        [0.1, 0.18],
      ])
        g.lineTo(u + (r() - 0.5) * 0.038, v);
    } else if (type === 3) {
      g.lineTo(0.49, -0.65);
      g.quadraticCurveTo(0.85, -0.55, 1, -0.09);
      g.lineTo(0.83, 0);
      g.lineTo(0.97, 0.06);
      g.quadraticCurveTo(0.87, 0.47, 0.4, 0.61);
    } else {
      const k = type === 2 ? 0.065 : type === 4 ? 0.113 : type === 6 ? 0.249 : 0.29;
      for (let s of [-1, 1])
        for (let i = 0; i <= 24; i++) {
          const f = s === -1 ? i / 24 : 1 - i / 24;
          g.lineTo(f, s * k * Math.sin(f ** 0.86 * Math.PI) ** 0.84 * (type === 6 && i % 2 ? 0.86 : 1));
        }
    }
    g.closePath();
    g.fillStyle = 'rgb(' + hue + ',124,105)';
    g.fill();
    g.save();
    g.clip();
    line(-0.02, 0, 0.985, 0, 0.022, '#edffc8');
    if (type !== 2) {
      for (let k of [-1, 1])
        for (let j = 0; j < 4; j++)
          if (type === 0 || type === 3 || type === 5)
            line(0.0, 0, 1, k * (0.28 + j * 0.33), 0.016, '#d2e7ab');
          else line(0.08 + j * 0.165, 0, 0.44 + j * 0.17, 0.27 * k, 0.014, '#dbea9b');
    }
    g.restore();
    g.restore();
  }
  for (let k = 0; k < 8; k++) {
    g.save();
    g.translate((k % 4) * w, Math.floor(k / 4) * w);
    g.beginPath();
    g.rect(4, 4, 504, 504);
    g.clip();
    line(250, 3, 263, 441, 5.2);
    for (let j = 0; j < 14; j++) {
      const side = j % 2 ? 1 : -1,
        h = 15 + j * 25.2,
        dx = side * (105 + 88 * r()) * (1 - 0.27 * (j / 14) ** 4),
        dy = 56 + 65 * r();
      line(250 + j, h, 250 + j + dx, h + dy, 3.2);
      const n = k === 2 ? 33 : k === 4 ? 15 : 9;
      for (let m = 0; m < n; m++) {
        const f = (m + 0.6) / n,
          a = Math.atan2(dy, dx) + (m % 2 ? 1 : -1) * (0.5 + 0.68 * r());
        const size = (k === 2 ? 39 : k === 4 ? 85 : k === 0 ? 49 : 61) * (0.47 + 0.98 * r());
        blade(k, 250 + j + dx * f, h + dy * f, a, size);
      }
    }
    g.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}
