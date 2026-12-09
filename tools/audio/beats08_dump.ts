// Dump video 08 beats (app/src/videos/gen08/timeline.ts B) as JSON for the sound script (mix08.py).
//   cd <ROOT>/Generations/app && npx tsx ../tools/audio/beats08_dump.ts
import { B, TOTAL } from "../../app/src/videos/gen08/timeline";
console.log(JSON.stringify({ ...B, TOTAL }));
