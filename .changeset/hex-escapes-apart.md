---
'cssnano': patch
---

fix(cssnano): keep components apart after a hex escape

A hex escape takes in the space that follows it, so reordering or merging values no longer fuses a component that ends in one with the next. `flex-flow: wrap ro\77` now becomes `ro\77  wrap`, with two spaces, instead of `ro\77 wrap`, which browsers read as `rowwrap`. Likewise `column-width: 10p\78` with `column-count: 2` becomes `columns: 10p\78  2`.
