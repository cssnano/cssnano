---
"cssnano": patch
---

fix(cssnano): published declarations no longer import bugs.json

`types/utils/browserBugs.d.ts` imported `./data/bugs.json`, which the package does not ship next to the declarations, so a TypeScript project with `skipLibCheck` off failed with TS2307. The bug data is now a JS module (`src/utils/data/bugs.js`), so the declarations import its own `.d.ts` and the bug keys still come from the data.
