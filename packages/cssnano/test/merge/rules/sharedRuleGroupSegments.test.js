import { test } from 'node:test';
import { processCSSFactory } from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
import { longSelector, sharedBackground } from './sharedRuleGroupFixtures.js';

const { processCSS } = processCSSFactory(onlyTransform(['mergeRules']));

const [a, b, c, d, e] = [0, 1, 2, 3, 4].map((i) => longSelector(i));
const rule = (selector, height) =>
  `${selector}{${sharedBackground};height:${height}vw}`;
const before = rule(a, 1) + rule(b, 2) + rule(c, 3);
const after = `@custom-media --m (width>1px);${rule(d, 4)}${rule(e, 5)}`;

test(
  'should end a shared rule group at an unknown at-rule statement',
  processCSS(
    before + after,
    `${a}{height:1vw}${a},${b},${c}{${sharedBackground}}${b}{height:2vw}${c}{height:3vw}${after}`
  )
);
