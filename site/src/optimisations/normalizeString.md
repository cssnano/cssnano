Standardises the usage of double (by default) or single quoted strings, for
better gzip (GNU zip) compression. Can also remove linebreaks which are inserted for
aesthetic purposes. If you prefer single quotes, you can set
`preferredQuote: 'single'` instead.

## Options

Set options under `normalizeString` in the cssnano configuration.

### preferredQuote

Type: `'double' | 'single'`. Default: `'double'`.

The quote to prefer for strings.
