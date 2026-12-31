// Draws the living pictures of the pixel world away from the game itself, so the board never waits for them.
import { createFrame, clearFrame, createFx, composite } from './pixelfx/core/index.js';
const live = new Map();
onmessage = async ({ data: { id, name, opts, light, dt, end } }) => {
  if (end) { live.delete(id); return; }
  try {
    let q = live.get(id);
    if (!q) { const mod = await import(`./pixelfx/fx/${name}.js`), [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin || [w / 2, h]; q = { w, h, light, frame: createFrame(w, h, -ox, -oy), run: createFx(mod, opts) }; live.set(id, q); }
    q.run.update(dt); const out = new Uint8ClampedArray(q.w * q.h * 4); clearFrame(q.frame); q.run.draw(q.frame); composite(q.frame, out, null, q.light); postMessage({ id, bytes: out.buffer, done: q.run.done() }, [out.buffer]);
  } catch (e) { postMessage({ id, failed: `${name}: ${e.message}` }); }
};
