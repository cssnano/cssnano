export const name = 'merge-longhand: pair family rows';
export const target = new URL(
  '../../../src/merge/longhand/decl/pairForms.js',
  import.meta.url
).href;
export const test = new URL(
  '../../../test/merge/longhand/*.js',
  import.meta.url
).href;

export const mutations = [
  {
    name: 'drop an outline color equal to currentcolor',
    find: "const outlineInitials = ['medium', 'none', undefined];",
    replace: "const outlineInitials = ['medium', 'none', 'currentcolor'];",
  },
  {
    name: 'accept hidden as an outline style',
    find: "(isBorderStyle(text) && asciiLowerCase(text) !== 'hidden') ||",
    replace: '(isBorderStyle(text) && true) ||',
  },
  {
    name: 'merge outline-style auto without checking the targets',
    find: "  return asciiLowerCase(style) === 'auto' ? ['keyword:outline-style-auto'] : [];",
    replace: '  return [];',
  },
  {
    name: 'leave the physical border properties out of the logical sides',
    find: '        ...allPhysicalBorderProperties,\n      ],\n      parseValue: lineParsers,',
    replace: '      ],\n      parseValue: lineParsers,',
  },
  {
    name: 'leave the axis shorthands out of the logical sides',
    find: '        axis,\n',
    replace: '',
  },
  {
    name: 'leave the legacy flow-relative names out of the logical sides',
    find: '...legacySpellings([side]),',
    replace: '',
  },
  {
    name: 'leave row-rule out of the pair families',
    find: "...['column-rule', 'row-rule'].map(ruleFamily)",
    replace: "...['column-rule'].map(ruleFamily)",
  },
  {
    name: 'give a property that several families share only its first family',
    find: '    if (families) families.push(pair);\n    else familiesOfName.set(name, [pair]);',
    replace: '    if (!families) familiesOfName.set(name, [pair]);',
  },
  {
    name: 'merge border-block over sides that differ',
    find: '  return differs ? null : emitRule(start);',
    replace: '  return emitRule(start);',
  },
  {
    name: 'order the side families before the axis families, so the sides merge first',
    find: "  ...['block', 'inline'].map(axisFamily),\n  ...logicalBorderSides,",
    replace:
      "  ...logicalBorderSides,\n  ...['block', 'inline'].map(axisFamily),",
  },
  {
    name: 'leave the legacy side names out of the axis aliases',
    find: '...legacySpellings(sides),',
    replace: '',
  },
  {
    name: 'leave the physical border properties out of the axis aliases',
    find: '        ...allPhysicalBorderProperties,\n      ],\n      parseValue: [...lineParsers, ...lineParsers],',
    replace: '      ],\n      parseValue: [...lineParsers, ...lineParsers],',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'accept a negative factor',
    find: 'token[0] === TokenType.Number && token[4].value >= 0',
    replace: 'token[0] === TokenType.Number',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'accept any identifier as a basis',
    find: 'return basisKeywords.has(asciiLowerCase(token[4].value));',
    replace: 'return true;',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'merge a newer basis keyword without checking the targets',
    find: '    requires: flexFeatures,\n',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/listStyleForms.js',
      import.meta.url
    ).href,
    name: 'merge a string list-style-type without checking the targets',
    find: "return ['keyword:list-style-type-string'];",
    replace: 'return [];',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/listStyleForms.js',
      import.meta.url
    ).href,
    name: 'merge a counter-style name without checking the targets',
    find: ": ['keyword:counter-style-name'];",
    replace: ': [];',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'accept a negative basis',
    find: 'isLengthValue(dimension.number, dimension.unit, true, true)',
    replace: 'isLengthValue(dimension.number, dimension.unit, false, true)',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'read a third number as the basis',
    find: '      token[0] !== TokenType.Number &&\n',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'accept a basis between the factors',
    find: '      (index === 0 || index === tokens.length - 1) &&\n',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'write none for any zero factors',
    find: " &&\n    asciiLowerCase(basis) === 'auto'",
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'write a unitless zero basis',
    find: "const length = Number(basis) === 0 ? '0px' : basis;",
    replace: 'const length = basis;',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'drop a shrink factor other than 1',
    find: 'if (!unitShrink) return componentsText([grow, shrink, length]);',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'omit a shrink factor other than 1 without a basis',
    find: 'return unitShrink ? grow : componentPairText(grow, shrink);',
    replace: 'return grow;',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/flexForms.js',
      import.meta.url
    ).href,
    name: 'leave the IE names out of the flex family',
    find: "aliases: ['flex-positive', 'flex-negative', 'flex-preferred-size'],",
    replace: 'aliases: [],',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/pairFamilyBuilders.js',
      import.meta.url
    ).href,
    name: 'read a CSS-wide keyword as a component',
    find: '        if (isCssWideKeyword(raw)) return null;\n',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/pairFamilyBuilders.js',
      import.meta.url
    ).href,
    name: 'let a component fill a longhand again',
    find: '!filled.has(index) && ',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/pairFamilyBuilders.js',
      import.meta.url
    ).href,
    name: 'drop an unknown component',
    find: 'if (slot === -1) return null;',
    replace: 'if (slot === -1) continue;',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/minifyShorthand.js',
      import.meta.url
    ).href,
    name: 'rewrite a shorthand to a form that is no shorter',
    find: 'text !== null && text.length < decl.value.trim().length',
    replace: 'text !== null',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/minifyShorthand.js',
      import.meta.url
    ).href,
    name: 'shorten a hacked shorthand',
    find: '    hasHack(decl.before, decl.prop, decl.value)\n  )\n    return;\n  if (family)',
    replace: '    false\n  )\n    return;\n  if (family)',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/borderInitial.js',
      import.meta.url
    ).href,
    name: 'read another CSS-wide keyword as initial',
    find: '    if (!isInitialKeyword(value)) return false;\n',
    replace: '',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/borderInitial.js',
      import.meta.url
    ).href,
    name: 'read initial without checking the targets',
    find: "(keywords < decls.length && features.has('keyword:initial'))",
    replace: '(keywords < decls.length)',
  },
  {
    target: new URL(
      '../../../src/merge/longhand/decl/borderInitial.js',
      import.meta.url
    ).href,
    name: 'merge border longhands that are all initial',
    find: "(keywords < decls.length && features.has('keyword:initial'))",
    replace: "features.has('keyword:initial')",
  },
];
