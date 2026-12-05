---
"cssnano": patch
---

fix(cssnano): published declarations no longer import bugs.json

`types/utils/browserBugs.d.ts` imported `./data/bugs.json`, which the package does not ship next to the declarations, so a TypeScript project with `skipLibCheck` off failed with TS2307. The bug keys are now written out in the declarations.
