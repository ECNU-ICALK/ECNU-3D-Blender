// Blender world coordinates in metres. These values reproduce the campus
// model's ground surface and are not surveyed or navigation coordinates.
const road = 0.065;
const bridges = [
  [-103.607, 300.8215, 0.9402780886067023, 0.34040727971964213, 5.985, 0.47, 1.7],
  [-71.99950000000001, 311.7265, 0.9505980953073131, 0.31042432443046175, 8.7, 0.64, 1.7],
  [117.36232946525499, 179.68631500188735, 0.9246821389800525, 0.3807399924505895, 5.445, 0.41, 2.4],
  [-96.76599999999999, 317.414, 0.4750849436213146, -0.8799399390551222, 1.815, 0.18, 0.865],
  // center, eastward axis, half-span, rise
  [212.41061315401484, 36.30889797820651, 0.9601113410066071, 0.27961797665832333, 10.18, 0.58],
  [42.083, -10.3725, 0.9781432623534537, 0.20793210024559117, 18.35, 1.065],
];
const c = Math.cos(0.2613),
  s = Math.sin(0.2613);
const clamp = (t) => Math.max(0, Math.min(1, t));
function ease(t) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
// Half a shoe length of rounding at a riser avoids visible snapping when
// stepping backwards. Both sections are separated by a 1.52 m landing.
function flight(u) {
  const count = (u + 0.14) / 0.405;
  if (count <= 0) return 0;
  if (count >= 12) return 12;
  let n = Math.floor(count);
  return n + ease(((count - n) * 0.405) / 0.28);
}
export function height(x, y) {
  if (x < -154 && x > -187 && y > 47 && y < 73) {
    const dx = x + 159.629,
      dy = y - 63.292,
      lateral = Math.abs(dy * c - dx * s),
      u = -dx * c - dy * s;
    if (u >= -0.18 && u <= 21.56 && lateral < (u < 14.59 ? 4.32 : 9.86)) {
      return 0.056 + 0.1465 * (flight(u - 0.022) + flight(u - 6.402));
    }
  }
  for (const [cx, cy, a, b, l, h, width = 4.18] of bridges) {
    const dx = x - cx,
      dy = y - cy;
    if (Math.abs(dx) > l + 6 || Math.abs(dy) > 12) continue;
    const u = Math.abs(dx * a + dy * b),
      v = Math.abs(dy * a - dx * b);
    if (u > l + 0.22 || v > width) continue;
    const rise = h * Math.max(0, 1 - (u * u) / (l * l));
    const sidewalk = 0.117 * ease((v - 2.72) / 0.24) * ease((l + 0.22 - u) / 0.44);
    return Math.max(road, 0.061 + rise) + sidewalk;
  }
  return road;
}
