import { test } from 'node:test';
import { detectsHack, detectsNoHack } from './_detectHack.js';

test('ie 5.5-7 important hack', detectsHack('h1 { color: red !ie }'));

test(
  'ie 5.5-7 important hack (uppercase)',
  detectsHack('H1 { COLOR: RED !IE }')
);

test(
  'does not detect the important hack in a value without an exclamation mark',
  detectsNoHack('h1 { color: red }')
);
