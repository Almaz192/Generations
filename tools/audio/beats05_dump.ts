// Dump video 05 beats (app/src/videos/gen05/timeline.ts B) as JSON for the sound script (mix05.py).
//   cd <ROOT>/Generations/app && npx tsx ../tools/audio/beats05_dump.ts
import { B, TOTAL } from "../../app/src/videos/gen05/timeline";
console.log(JSON.stringify({ ...B, TOTAL }));
