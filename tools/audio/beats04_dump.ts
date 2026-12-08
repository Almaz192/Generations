// Dump video 04 beats (app/src/videos/gen04/timeline.ts B) as JSON for the sound script (mix04.py).
//   cd <ROOT>/Generations/app && npx tsx ../tools/audio/beats04_dump.ts
import { B, TOTAL } from "../../app/src/videos/gen04/timeline";
console.log(JSON.stringify({ ...B, TOTAL }));
