// Dump video 07 beats (app/src/videos/gen07/timeline.ts B) + the picture agents' exported sound-event constants as JSON for
// the sound script (mix07.py). The mix reads every event frame from here (never hard-coded): the shots are still polished.
//   cd <ROOT>/Generations/app && npx tsx ../tools/audio/beats07_dump.ts
// Output: { ...B, TOTAL, EV: { hook: {...}, a62: {...}, ... }, ERR: { module: message } }  (only numbers / number[] are kept)
import { B, TOTAL } from "../../app/src/videos/gen07/timeline";

const MODS: Record<string, () => Promise<any>> = {
  hook: () => import("../../app/src/videos/gen07/acts/hook"),
  a62: () => import("../../app/src/videos/gen07/acts/a62"),
  ax: () => import("../../app/src/videos/gen07/acts/ax"),
  am: () => import("../../app/src/videos/gen07/acts/am"),
  a17: () => import("../../app/src/videos/gen07/acts/a17"),
  a26: () => import("../../app/src/videos/gen07/acts/a26"),
};
const num = (v: any): any => {
  if (typeof v === "number" && isFinite(v)) return v;
  if (Array.isArray(v) && v.every((x) => typeof x === "number")) return v;
  return undefined;
};
async function main() {
// ax.tsx pulls in draw86.ts (canvas text measuring at import): a tiny stub is enough for constants
if (typeof (globalThis as any).document === "undefined") (globalThis as any).document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 0 }) }) }) };
const EV: Record<string, Record<string, any>> = {};
const ERR: Record<string, string> = {};
for (const [name, load] of Object.entries(MODS)) {
  try {
    const m = await load();
    const o: Record<string, any> = {};
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === "function") continue;
      const n = num(v);
      if (n !== undefined) o[k] = n;
      else if (v && typeof v === "object" && !Array.isArray(v)) {   // e.g. SFX7D: an object of numbers / number[]
        const sub: Record<string, any> = {};
        for (const [k2, v2] of Object.entries(v as any)) { const n2 = num(v2); if (n2 !== undefined) sub[k2] = n2; }
        if (Object.keys(sub).length && /^(SFX|EV|SND)/i.test(k)) Object.assign(o, Object.fromEntries(Object.entries(sub).map(([a, b]) => [`${k}.${a}`, b])));
      }
    }
    EV[name] = o;
  } catch (e: any) {
    ERR[name] = String(e?.message ?? e).slice(0, 200);
  }
}
console.log(JSON.stringify({ ...B, TOTAL, EV, ERR }));
}
main();
