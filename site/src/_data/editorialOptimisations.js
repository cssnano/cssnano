/** @import {EditorialOptimisation} from './optimisations.js' */

/** Hand-written documentation for each plugin, before preset membership is added. */
export const editorialOptimisations =
  /** @satisfies {EditorialOptimisation[]} */ ([
    {
      plugin: 'postcss-calc',
      shortName: 'calc',
      shortDescription: 'Reduces CSS calc expressions',
      inputExample: '.box {\n    width: calc(2 * 100px);\n}\n',
      outputExample: '.box {\n    width: calc(200px);\n}\n',
    },
    {
      plugin: 'postcss-colormin',
      shortName: 'colormin',
      shortDescription: 'Minify colors in your CSS files with PostCSS.',
      inputExample: '.box {\n    background: hsl(30, 100%, 50%);\n}\n',
      outputExample: '.box {\n    background: #ff8000;\n}\n',
    },
    {
      plugin: 'postcss-convert-values',
      shortName: 'convertValues',
      shortDescription: 'Convert values with PostCSS (e.g. ms -> s)',
      inputExample: '.box {\n    transition: color 500ms ease;\n}\n',
      outputExample: '.box {\n    transition: color .5s ease;\n}\n',
    },
    {
      plugin: 'postcss-discard-comments',
      shortName: 'discardComments',
      shortDescription: 'Discard comments in your CSS files with PostCSS.',
      inputExample:
        '/*! license */\n.box {\n    /* Red headings */\n    color: red;\n}\n',
      outputExample: '/*! license */\n.box {\n    color: red;\n}\n',
    },
    {
      plugin: 'cssnano-merge',
      shortName: 'discardDuplicates',
      shortDescription:
        'Discard duplicate rules in your CSS files with PostCSS.',
      inputExample:
        '.box {\n    border: 1px solid silver;\n}\n\n.box {\n    border: 1px solid silver;\n}\n',
      outputExample: '.box {\n    border: 1px solid silver;\n}\n',
    },
    {
      plugin: 'postcss-discard-empty',
      shortName: 'discardEmpty',
      shortDescription: 'Discard empty rules and values with PostCSS.',
      inputExample: '.box {}\n@media screen {}\n{color: green;}\n',
      outputExample: '/* (removed) */',
    },
    {
      plugin: 'postcss-discard-overridden',
      shortName: 'discardOverridden',
      shortDescription:
        'PostCSS plugin to discard overridden @keyframes or @counter-style.',
      inputExample:
        '@keyframes one {\n    0% {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n@keyframes one {\n    0% {\n        transform: rotate(0deg);\n    }\n    to {\n        transform: rotate(359deg);\n    }\n}\n.box {\n    animation-name: one;\n}\n',
      outputExample:
        '@keyframes one {\n    0% {\n        transform: rotate(0deg);\n    }\n    to {\n        transform: rotate(359deg);\n    }\n}\n.box {\n    animation-name: one;\n}\n',
    },
    {
      plugin: 'postcss-discard-unused',
      shortName: 'discardUnused',
      shortDescription: 'Discard unused counter styles, keyframes and fonts.',
      safe: 'Assumes concatenation & changes semantics',
      inputExample:
        '@keyframes fadeOut {\n    from {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n',
      outputExample: '/* (removed) */',
    },
    {
      plugin: 'postcss-merge-idents',
      shortName: 'mergeIdents',
      shortDescription: 'Merge keyframe and counter style identifiers.',
      safe: 'Assumes concatenation & changes semantics',
      inputExample:
        '@keyframes fadeOut {\n    from {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n@keyframes dissolve {\n    from {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n.box {\n    animation-name: dissolve;\n}\n',
      outputExample:
        '@keyframes fadeOut {\n    from {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n.box {\n    animation-name: fadeOut;\n}\n',
    },
    {
      plugin: 'cssnano-merge',
      shortName: 'mergeLonghand',
      shortDescription:
        'Merge longhand properties into shorthand with PostCSS.',
      inputExample:
        '.box {\n    margin-top: 10px;\n    margin-right: 20px;\n    margin-bottom: 10px;\n    margin-left: 20px;\n}\n',
      outputExample: '.box {\n    margin: 10px 20px;\n}\n',
    },
    {
      plugin: 'cssnano-merge',
      shortName: 'mergeRules',
      shortDescription: 'Merge CSS rules with PostCSS.',
      inputExample:
        '.box {\n    color: blue;\n}\n.box {\n    font-weight: 700;\n}\n',
      outputExample: '.box {\n    color: blue;\n    font-weight: 700;\n}\n',
    },
    {
      plugin: 'postcss-minify-font-values',
      shortName: 'minifyFontValues',
      shortDescription: 'Minify font declarations with PostCSS',
      inputExample:
        '.box {\n    font-family: "Helvetica Neue", Arial, Arial, sans-serif;\n    font-weight: normal;\n}\n',
      outputExample:
        '.box {\n    font-family: Helvetica Neue,Arial,sans-serif;\n    font-weight: 400;\n}\n',
    },
    {
      plugin: 'postcss-minify-gradients',
      shortName: 'minifyGradients',
      shortDescription: 'Minify gradient parameters with PostCSS.',
      inputExample:
        '.box {\n    background: linear-gradient(to bottom, #ffe500 0%, #ffe500 50%, #121 50%, #121 100%);\n}\n',
      outputExample:
        '.box {\n    background: linear-gradient(180deg, #ffe500, #ffe500 50%, #121 0, #121);\n}\n',
    },
    {
      plugin: 'postcss-minify-params',
      shortName: 'minifyParams',
      shortDescription: 'Minify at-rule params with PostCSS',
      inputExample:
        '@media only screen   and ( min-width: 400px, min-height: 500px ) {\n    .box {\n        color: blue;\n    }\n}\n',
      outputExample:
        '@media only screen and (min-width:400px,min-height:500px) {\n    .box {\n        color: blue;\n    }\n}\n',
    },
    {
      plugin: 'postcss-minify-selectors',
      shortName: 'minifySelectors',
      shortDescription: 'Minify selectors with PostCSS.',
      inputExample:
        '*.box,\n.box::before,\n.box       .box,\n[class*="box"],\n.box ~ [class] {\n    color: red;\n}\n',
      outputExample:
        '.box,\n.box .box,\n.box:before,\n.box~[class],\n[class*=box] {\n    color: red;\n}\n',
    },
    {
      plugin: 'postcss-normalize-charset',
      shortName: 'normalizeCharset',
      shortDescription: 'Add necessary or remove extra charset with PostCSS',
      inputExample:
        '.box {\n    content: "©";\n}\n@charset "utf-8";\n@charset "utf-8";\n',
      outputExample: '@charset "utf-8";\n.box {\n    content: "©";\n}\n',
    },
    {
      plugin: 'postcss-normalize-display-values',
      shortName: 'normalizeDisplayValues',
      shortDescription:
        'Normalize multiple value display syntaxes into single values.',
      inputExample: '.box {\n    display: block flow;\n}\n',
      outputExample: '.box {\n    display: block;\n}\n',
    },
    {
      plugin: 'cssnano-normalize-names',
      shortName: 'normalizeNames',
      shortDescription: 'Lowercase property, at-rule and function names',
      inputExample:
        '@MEDIA print {\n    .box {\n        WIDTH: VAR(--Gap);\n    }\n}\n',
      outputExample:
        '@media print {\n    .box {\n        width: var(--Gap);\n    }\n}\n',
    },
    {
      plugin: 'postcss-normalize-positions',
      shortName: 'normalizePositions',
      shortDescription:
        'Normalize keyword values for position into length values.',
      inputExample: '.box {\n    background: 30% center / 50% 50%;\n}\n',
      outputExample: '.box {\n    background: 30% / 50% 50%;\n}\n',
    },
    {
      plugin: 'postcss-normalize-repeat-style',
      shortName: 'normalizeRepeatStyle',
      shortDescription:
        'Convert two value syntax for repeat-style into one value.',
      inputExample: '.box {\n    background-repeat: no-repeat repeat;\n}\n',
      outputExample: '.box {\n    background-repeat: repeat-y;\n}\n',
    },
    {
      plugin: 'postcss-normalize-string',
      shortName: 'normalizeString',
      shortDescription: 'Normalize wrapping quotes for CSS string literals.',
      inputExample:
        ".box {\n    quotes: '«' \"»\";\n    content: 'This is a string which is \\\nbroken over multiple lines.';\n}\n",
      outputExample:
        '.box {\n    quotes: "«" "»";\n    content: "This is a string which is broken over multiple lines.";\n}\n',
    },
    {
      plugin: 'postcss-normalize-timing-functions',
      shortName: 'normalizeTimingFunctions',
      shortDescription: 'Normalize CSS animation/transition timing functions.',
      inputExample: '.box {\n    transition: color 3s steps(30, end);\n}\n',
      outputExample: '.box {\n    transition: color 3s steps(30);\n}\n',
    },
    {
      plugin: 'postcss-normalize-unicode',
      shortName: 'normalizeUnicode',
      shortDescription:
        'Normalize unicode-range descriptors, and can convert to wildcard ranges.',
      inputExample:
        '@font-face {\n    font-family: "Latin Extended Additional";\n    unicode-range: u+1e00-1eff;\n    src: local("Baskerville");\n}\n\nbody {\n    font-family: "Latin Extended Additional", sans-serif;\n}\n',
      outputExample:
        '@font-face {\n    font-family: "Latin Extended Additional";\n    unicode-range: u+1e??;\n    src: local("Baskerville");\n}\n\nbody {\n    font-family: "Latin Extended Additional", sans-serif;\n}\n',
    },
    {
      plugin: 'postcss-normalize-url',
      shortName: 'normalizeUrl',
      shortDescription: 'Normalize URLs with PostCSS',
      inputExample: '.box {\n    background: url("./img/cat.jpg");\n}\n',
      outputExample: '.box {\n    background: url(./img/cat.jpg);\n}\n',
    },
    {
      plugin: 'postcss-normalize-whitespace',
      shortName: 'normalizeWhitespace',
      shortDescription:
        'Trim whitespace inside and around CSS rules & declarations.',
      inputExample:
        '.box {\n    text-decoration: underline;\n    color: red !important;\n}\n',
      outputExample: '.box{text-decoration:underline;color:red!important}\n',
    },
    {
      plugin: 'postcss-ordered-values',
      shortName: 'orderedValues',
      shortDescription: 'Ensure values are ordered consistently in your CSS.',
      inputExample:
        '.box {\n    border: solid 1px red;\n    border: #fff solid 1px;\n}\n',
      outputExample:
        '.box {\n    border: 1px solid red;\n    border: 1px solid #fff;\n}\n',
    },
    {
      plugin: 'postcss-reduce-idents',
      shortName: 'reduceIdents',
      shortDescription: 'Reduce custom identifiers with PostCSS.',
      safe: 'Changes semantics',
      inputExample:
        '@keyframes fadeOut {\n    from {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n.box {\n    animation-name: fadeOut;\n}\n',
      outputExample:
        '@keyframes a {\n    from {\n        opacity: 1;\n    }\n    to {\n        opacity: 0;\n    }\n}\n.box {\n    animation-name: a;\n}\n',
    },
    {
      plugin: 'postcss-reduce-initial',
      shortName: 'reduceInitial',
      shortDescription:
        'Reduce initial definitions to the actual initial value, where possible.',
      inputExample: '.box {\n    min-width: initial;\n}\n',
      outputExample: '.box {\n    min-width: auto;\n}\n',
    },
    {
      plugin: 'postcss-reduce-transforms',
      shortName: 'reduceTransforms',
      shortDescription: 'Reduce transform functions with PostCSS.',
      inputExample: '.box {\n    transform: translate3d(0, 0, 0);\n}\n',
      outputExample: '.box {\n    transform: translateZ(0);\n}\n',
    },
    {
      plugin: 'postcss-unique-selectors',
      shortName: 'uniqueSelectors',
      shortDescription: 'Ensure CSS selectors are unique.',
      inputExample: '.box, .boxB, .boxA, .box {\n    color: red;\n}\n',
      outputExample: '.box, .boxA, .boxB {\n    color: red;\n}\n',
    },
    {
      plugin: 'postcss-zindex',
      shortName: 'zindex',
      shortDescription: 'Reduce z-index values with PostCSS.',
      safe: 'Assumes concatenation & changes semantics',
      inputExample: '.box {\n    z-index: 5000;\n}\n',
      outputExample: '.box {\n    z-index: 1;\n}\n',
    },
  ]);
