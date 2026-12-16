import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeRules']);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

test(
  'should keep rules apart when the later declaration is !important and the earlier one is not, because the values differ in priority',
  passthroughCSS('.a{color:red}.x{height:1px}.b{color:red!important}')
);

test(
  'should keep rules apart when a shorthand in between resets the longhand of both',
  passthroughCSS('.a{margin-top:0}.x{margin:1px}.b{margin-top:0}')
);

test(
  'should keep rules apart when a logical property in between can map to the physical property of both',
  passthroughCSS(
    '.a{margin-left:0}.x{margin-inline-start:1px}.b{margin-left:0}'
  )
);

test(
  'should join declarations whose property names differ only in case, because property names are ASCII case-insensitive',
  processCSS(
    '.a{COLOR:red}.x{height:1px}.b{color:red}',
    '.a,.b{COLOR:red}.x{height:1px}'
  )
);

test(
  'should keep rules apart when custom property names differ in case, because custom property names are case-sensitive',
  passthroughCSS('.a{--A:1}.x{height:1px}.b{--a:1}')
);

test(
  'should keep rules apart when the later rule sets the longhand after a shorthand that the earlier rule lacks, because moving only the longhand would change the cascade',
  passthroughCSS(
    '.a{background-color:red}.x{height:1px}.c{background:blue;background-color:red}'
  )
);

test(
  'should join a chain of later rules into the earliest rule that shares a declaration',
  processCSS(
    '.a{color:red}.x{height:1px}.b{color:red}.y{width:1px}.c{color:red}',
    '.a,.b,.c{color:red}.x{height:1px}.y{width:1px}'
  )
);

test(
  'should join a later rule to a group split from two adjacent rules, across a rule that does not set the shared declaration (#1004)',
  processCSS(
    '#app{text-align:center;margin-top:60px;transform:scale(0.5)}#app p{margin-top:60px;width:100%;height:50px}#app p.t{color:green}div{margin-top:60px}',
    '#app{text-align:center;transform:scale(0.5)}#app,#app p,div{margin-top:60px}#app p{width:100%;height:50px}#app p.t{color:green}'
  )
);

test(
  'should keep an unprefixed group from absorbing a later ::-webkit-scrollbar rule, because merging would drop the unprefixed selectors from engines that reject the prefixed one',
  processCSS(
    '.a{color:red}.x{height:1px}.b{color:red}.y{height:2px}::-webkit-scrollbar{color:red}',
    '.a,.b{color:red}.x{height:1px}.y{height:2px}::-webkit-scrollbar{color:red}'
  )
);

test(
  'should let a -moz- group absorb a later -moz- rule with the same declarations, because both share one vendor prefix',
  processCSS(
    '::-moz-a{color:red}.x{height:1px}::-moz-b{color:red}',
    '::-moz-a,::-moz-b{color:red}.x{height:1px}'
  )
);

test(
  'should keep a -moz- group from absorbing a later unprefixed rule, because the prefixed selector would invalidate the whole list in other engines',
  passthroughCSS('::-moz-a{color:red}.x{height:1px}.b{color:red}')
);

test(
  'should keep a joined group from absorbing a later ::-ms-input-placeholder rule once the group lists :-ms-input-placeholder, because Edge and Internet Explorer spell the pseudo differently',
  processCSS(
    '::-ms-x{color:red}.x{height:1px}:-ms-input-placeholder{color:red}.y{height:2px}::-ms-input-placeholder{color:red}',
    '::-ms-x,:-ms-input-placeholder{color:red}.x{height:1px}.y{height:2px}::-ms-input-placeholder{color:red}'
  )
);

test(
  'should join rules inside @media and keep the rules that still hold declarations, because emptied rules are removed from their parent',
  processCSS(
    '@media screen{.a{color:red}.x{height:1px}.b{color:red}.y{width:1px}.c{color:red}}',
    '@media screen{.a,.b,.c{color:red}.x{height:1px}.y{width:1px}}'
  )
);

test(
  'should keep the position of a rule in @media that keeps declarations after the join, because the group stands at the first rule',
  processCSS(
    '@media screen{.a{color:red}.x{height:1px}.b{color:red;top:0}}',
    '@media screen{.a,.b{color:red}.x{height:1px}.b{top:0}}'
  )
);

test(
  'should write the joined selectors of a group that an earlier merge already listed, because the later passes rebuild its selector text',
  processCSS(
    '.a{color:red}.b{color:red}.x{height:1px}.c{color:red;top:0}.d{top:0}',
    '.a,.b,.c{color:red}.x{height:1px}.c,.d{top:0}'
  )
);

test(
  'should let a rule that gave up declarations take later rules by the declarations it kept, because its keys describe what it holds now',
  processCSS(
    '.a{color:red}.x{margin:0}.b{color:red;top:0}.y{margin:1px}.c{top:0}',
    '.a,.b{color:red}.x{margin:0}.b,.c{top:0}.y{margin:1px}'
  )
);

test(
  'should keep a rule apart from a group when a rule between them sets a shared property other than the first, because joining would let it override the moved declaration',
  passthroughCSS('.a{color:red;top:0}.x{top:1px}.b{color:red;top:0}')
);

test(
  'should keep a rule apart from a group when its selector costs more than the declaration saves once minified, because source whitespace around the colon is not output',
  passthroughCSS(
    '.a{ color : red }.x{height:1px}.abcdefghi{ color : red ;top:0}'
  )
);

test(
  'should join a rule whose selector costs as many bytes as the declaration saves, because it no longer stands between the group and a later rule whose join shortens the output',
  processCSS(
    '.a{color:red}.x{height:1px}.abcdefgh{color:red;top:0}.b{color:red;left:0}',
    '.a,.abcdefgh,.b{color:red}.x{height:1px}.abcdefgh{top:0}.b{left:0}'
  )
);

// The join checks only the GROUP_REACH nearest groups that share a first
// declaration, so a join stays constant-time. The two groups between `s3_2`
// and `s0_7` fill a reach of 2: `s3_2`'s group is farther, so `s0_7` does not
// join it. Changing GROUP_REACH changes this fixture too.
test(
  'should not join a rule into a group farther back than the reach',
  processCSS(
    's3_2{color:red;color:blue}s2_3{color:red;left:0}s0_5{color:red;height:2px}s0_6{color:red;height:2px}s0_7{color:red;color:blue}',
    's3_2{color:red;color:blue}s2_3{color:red;left:0}s0_5,s0_6{color:red;height:2px}s0_7{color:red;color:blue}'
  )
);
