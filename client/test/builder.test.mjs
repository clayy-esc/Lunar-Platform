import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

after(async () => {
  await vite.close();
});

const { normalizeOptions, normalizeQuestion, createDefaultQuestion } =
  await vite.ssrLoadModule('/src/components/builder/builderUtils.ts');

test('normalizeOptions converts legacy string options to stable option objects', () => {
  const options = normalizeOptions(['Red', 'Blue']);

  assert.equal(options.length, 2);
  assert.deepEqual(options.map(({ label }) => label), ['Red', 'Blue']);
  assert.ok(options.every(({ id }) => typeof id === 'string' && id.length > 0));
});

test('normalizeQuestion replaces seeded filler options for age questions', () => {
  const question = normalizeQuestion({
    id: 'q_age',
    type: 'single_choice',
    title: 'What is your age group?',
    options: ['A clear and simple experience'],
  });

  assert.deepEqual(question.options.map(({ label }) => label), [
    'Under 18', '18–24', '25–34', '35–44', '45–54', '55+',
  ]);
});

test('normalizeQuestion supplies defaults for empty choice options', () => {
  const question = normalizeQuestion({
    id: 'q_choice',
    type: 'single_choice',
    title: 'Choose one',
    options: [],
  });

  assert.deepEqual(question.options.map(({ label }) => label), ['Option 1', 'Option 2']);
});

test('createDefaultQuestion creates the production NPS question shape', () => {
  const question = createDefaultQuestion('linear_scale', 'nps');

  assert.equal(question.type, 'linear_scale');
  assert.equal(question.displayType, 'nps');
  assert.equal(question.config?.min, 0);
  assert.equal(question.config?.max, 10);
});
