// A new world for Progress Worlds. Copy this file, rename it, and draw.
//
// Rules for a world:
// 1. The drawing lives in a 200 x 200 box (the SVG viewBox).
// 2. It must look finished at every value from 0 to 1, not only at the end.
// 3. Someone should be able to tell how far along it is without reading a number.
// 4. Use only the palette you are given (p.paper, p.ink, p.accent, p.soft, p.dark, p.light),
//    so every mood and every custom colour works.
// 5. Use rand() for anything random. It is seeded, so the drawing is the same every time.
// 6. Prefix any id with the id you are given, so two worlds on one page never clash.
// 7. Looping motion uses the classes twinkle, sweep or drift. Reduced motion turns them off.

import { ProgressWorld } from '../src/progress-world.js';

ProgressWorld.register('my-world', {
  label: 'My world',                        // what screen readers call it
  text: v => `${Math.round(v * 100)}% grown`, // what screen readers hear as the value
  render({ v, p, rand, id }) {
    // v: progress from 0 to 1 · p: palette · rand(): seeded random · id: unique prefix
    let s = `<rect width="200" height="200" fill="${p.paper}"/>`;
    const r = 8 + v * 70;
    s += `<circle cx="100" cy="100" r="${r}" fill="${p.accent}" opacity=".85"/>`;
    return s;
  },
  // Optional: runs after the drawing is on the page, for anything that needs to measure it.
  after(svg, { v }) {},
});
