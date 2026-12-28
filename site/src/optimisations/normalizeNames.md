Lowercases property, descriptor and at-rule names, which CSS compares case-insensitively.

Names that are not made only of letters and hyphens stay as written, which covers browser hacks, preprocessor syntax and escapes. So do the names whose case matters:

- custom properties (`--*`)
- `@CHARSET`, since browsers ignore it unless it is lowercase
- the names declared in the blocks of `@font-feature-values`

It takes no options. The `lite` preset does not run it.
