Removes comments in and around rules, selectors & declarations. Note that any
special comments marked with `!` are kept by default.

## Options

Set options under `discardComments` in the cssnano configuration.

### remove

Type: `function`. Returns: `boolean`.

Receives the text of each comment, without its delimiters, and returns `true` to remove it or `false` to keep it. When set, `removeAll` has no effect.

### removeAll

Type: `boolean`. Default: `false`.

Removes comments marked as important (`/*!`) too.
