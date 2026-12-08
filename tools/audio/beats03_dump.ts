// Dump video 03 beats (app/src/videos/gen03/timeline.ts B) as JSON for the sound scripts (mix03.py).
//   cd <ROOT>/Generations/app && npx tsx ../tools/audio/beats03_dump.ts
import { B, TOTAL } from "../../app/src/videos/gen03/timeline";
console.log(JSON.stringify({ ...B, TOTAL }));
