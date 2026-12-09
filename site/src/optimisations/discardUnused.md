Removes at-rules that do not have any bearing on the CSS (Cascading Style Sheets) file. This is unsafe
if you have other stylesheets which pair up to these rules.

## Options

Set options under `discardUnused` in the cssnano configuration.

### fontFace

Type: `boolean`. Default: `true`.

Pass `false` to keep unused `@font-face` rules.

### counterStyle

Type: `boolean`. Default: `true`.

Pass `false` to keep unused `@counter-style` rules.

### keyframes

Type: `boolean`. Default: `true`.

Pass `false` to keep unused `@keyframes` rules.

### namespace

Type: `boolean`. Default: `true`.

Pass `false` to keep unused `@namespace` rules.
