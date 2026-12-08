// Dump video 06 beats (app/src/videos/gen06/timeline.ts B) as JSON for the sound script (mix06.py).
//   cd <ROOT>/Generations/app && npx tsx ../tools/audio/beats06_dump.ts
import { B, TOTAL } from "../../app/src/videos/gen06/timeline";
console.log(JSON.stringify({ ...B, TOTAL }));
