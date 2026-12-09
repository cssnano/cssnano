import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import optimisations from '../src/_data/optimisations.js';

const bodiesDirectory = fileURLToPath(
  new URL('../src/optimisations/', import.meta.url)
);

test('each optimisation has exactly one markdown body, and each body belongs to an optimisation', () => {
  const bodyNames = readdirSync(bodiesDirectory)
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.slice(0, -'.md'.length));
  const shortNames = optimisations.map(({ shortName }) => shortName);
  assert.deepEqual(bodyNames.toSorted(), shortNames.toSorted());
});
