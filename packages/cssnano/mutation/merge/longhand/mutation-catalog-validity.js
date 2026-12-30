export const name = 'merge-longhand: validity gates';
export const target = new URL(
  '../../../src/merge/longhand/validateWsc.js',
  import.meta.url
).href;
// node --test expands this glob; a directory path would resolve to a single
// entry module instead of running every split test file.
export const test = new URL(
  '../../../test/merge/longhand/*.js',
  import.meta.url
).href;

const parseWsc = new URL(
  '../../../src/merge/longhand/parseWsc.js',
  import.meta.url
).href;
const lengthGrammar = new URL(
  '../../../src/merge/longhand/lengthGrammar.js',
  import.meta.url
).href;
const colorGrammar = new URL(
  '../../../src/merge/longhand/colorGrammar.js',
  import.meta.url
).href;
const isCustomProp = new URL(
  '../../../src/merge/longhand/isCustomProp.js',
  import.meta.url
).href;
const syntaxFeatures = new URL(
  '../../../src/run/syntaxFeatures.js',
  import.meta.url
).href;
const mathType = new URL(
  '../../../src/merge/longhand/mathType.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'accept text after a color function',
    target: colorGrammar,
    find: '|| !isOneFunction(tokens, index, end)',
    replace: '',
  },
  {
    name: 'accept any color function arguments',
    target: colorGrammar,
    find: 'parse !== undefined && parse(text) !== null',
    replace: 'true',
  },
  {
    name: 'reject a substitution in a color function',
    target: colorGrammar,
    find: 'if (opensCustomPropertyVar(tokens, index, end)) return true;',
    replace: '',
  },
  {
    name: 'accept a var() that names no custom property',
    target: isCustomProp,
    find: "child?.[0] === TokenType.Ident && decoded(child).startsWith('--')",
    replace: 'child !== undefined',
  },
  {
    name: 'need no support for space-separated colors',
    target: syntaxFeatures,
    find: "if (enclosing.pop() === 'color') features.add(spaceSeparatedFeature);",
    replace: 'enclosing.pop();',
  },
  {
    name: 'take a comma-separated color for a space-separated one',
    target: syntaxFeatures,
    find: "enclosing[enclosing.length - 1] = 'other';",
    replace: '',
  },
  {
    name: 'need no support for none in a color',
    target: syntaxFeatures,
    find: "if (enclosing === 'color' && name === 'none') return noneFeature;",
    replace: '',
  },
  {
    name: 'need no support for newer system colors',
    target: syntaxFeatures,
    find: '.union(newerSystemColors)',
    replace: '',
  },
  {
    name: 'skip tokenizing a value with a system color after its start',
    target: syntaxFeatures,
    find: 'if (mayBeNewerColor(value, index)) return true;',
    replace: '',
  },
  {
    name: 'drop the math nesting limit',
    target: mathType,
    find: 'if (this.#depth === MAX_NESTING_DEPTH) return undefined;',
    replace: '',
  },
  {
    name: 'never close a math argument list',
    target: mathType,
    find: '    this.#depth--;\n',
    replace: '',
  },
  {
    name: 'accept a border value that specifies a component twice',
    target: parseWsc,
    find: 'if (width !== undefined) return null;',
    replace: 'if (false) return null;',
  },
  {
    name: 'accept tokens that are no border component',
    target: parseWsc,
    find: '    } else {\n      return null;\n    }\n  }\n\n  if (count > 3)',
    replace: '    }\n  }\n\n  if (count > 3)',
  },
  {
    name: 'accept multi-token values for a single-component border property',
    find: '  if (parts.length !== 1) {',
    replace: '  if (false) {',
  },
  {
    name: 'accept negative border widths',
    target: lengthGrammar,
    find: '(number < 0 || Object.is(number, -0))',
    replace: 'Object.is(number, -0)',
  },
  {
    name: 'accept negative zero border widths',
    target: lengthGrammar,
    find: '(number < 0 || Object.is(number, -0))',
    replace: 'number < 0',
  },
  {
    name: 'accept unitless non-zero border widths',
    target: lengthGrammar,
    find: "if (unit === '') return number === 0;",
    replace: "if (unit === '') return true;",
  },
  {
    name: 'accept border widths with unrecognized units',
    target: lengthGrammar,
    find: 'return lengthUnits.has(asciiLowerCase(unit));',
    replace: 'return true;',
  },
  {
    name: 'accept a one-argument round() of a non-number',
    target: mathType,
    find: "return loneNumber && count === 1 && type !== 'number'\n          ? undefined\n          : type;",
    replace: 'return type;',
  },
  {
    name: 'accept a rounding strategy with no comma after it',
    target: mathType,
    find: '      if (this.#peek() === TokenType.Comma) {\n        this.#advance();\n        return;\n      }',
    replace: '      return;',
  },
  {
    name: 'accept a rounding keyword as a number anywhere in round()',
    target: mathType,
    find: "        return constants.has(asciiLowerCase(decoded(part)))\n          ? 'number'",
    replace:
      "        return roundingStrategies.has(asciiLowerCase(decoded(part))) || constants.has(asciiLowerCase(decoded(part)))\n          ? 'number'",
  },
  {
    name: 'accept a non-number argument for pow() and log()',
    target: mathType,
    find: "return type === 'number' ? 'number' : undefined;",
    replace: "return 'number';",
  },
  {
    name: 'make sign() keep the type of its argument',
    target: mathType,
    find: "if (rule === 'toNumber') return 'number';",
    replace: "if (rule === 'toNumber') return type;",
  },
];
