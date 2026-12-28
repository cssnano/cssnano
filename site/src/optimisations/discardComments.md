Removes comments in and around rules, selectors & declarations. Note that any
special comments marked with `!` are kept by default.

Browsers compare the comments inside custom properties, the `initial-value`
and `result` descriptors, and any value or at-rule prelude with a `style()`
query or a custom function. Those comments are always kept, even with `remove`
or `removeAll`.

## Options

Set options under `discardComments` in the cssnano configuration.

### remove

Type: `function`. Returns: `boolean`.

Receives the text of each comment, without its delimiters, and returns `true` to remove it or `false` to keep it. When set, `removeAll` has no effect.

### removeAll

Type: `boolean`. Default: `false`.

Removes comments marked as important (`/*!`) too.
