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

const {
  getContrastRatio,
  getContrastingTextColor,
  getSelectedPaletteId,
  getSurveyFontStack,
  SURVEY_FONT_OPTIONS,
  SURVEY_FONT_STACKS,
} = await vite.ssrLoadModule('/src/lib/surveyTheme.ts');

const palettes = [
  { id: 'lunar', values: { primaryColor: '#151925', backgroundColor: '#F5F2EB' } },
  { id: 'violet', values: { primaryColor: '#7C3AED', backgroundColor: '#FAF5FF' } },
];

test('selected palette is matched by its colors and unmatched colors use Custom', () => {
  assert.equal(
    getSelectedPaletteId({ primaryColor: '#151925', backgroundColor: '#f5f2eb' }, palettes),
    'lunar'
  );
  assert.equal(
    getSelectedPaletteId({ primaryColor: '#123456', backgroundColor: '#ffffff' }, palettes),
    'custom'
  );
});

test('contrast helpers select readable foregrounds for dark and light accents', () => {
  assert.equal(getContrastingTextColor('#151925'), '#ffffff');
  assert.equal(getContrastingTextColor('#F5F2EB'), '#14214a');
  assert.ok(getContrastRatio('#151925', '#ffffff') > 4.5);
  assert.equal(getContrastRatio('not-a-color'), 0);
});

test('preset CTA foregrounds maximize contrast against their accent', () => {
  const accents = ['#151925', '#7C3AED', '#0284C7', '#1F9D6A'];
  const foregrounds = accents.map((accent) => getContrastingTextColor(accent));

  assert.deepEqual(foregrounds, ['#ffffff', '#ffffff', '#ffffff', '#14214a']);
  for (const [accent, foreground] of accents.map((color, index) => [color, foregrounds[index]])) {
    const alternate = foreground === '#ffffff' ? '#14214a' : '#ffffff';
    assert.ok(getContrastRatio(foreground, accent) >= getContrastRatio(alternate, accent));
  }
});

test('every selectable font has a public-page font stack', () => {
  assert.ok(SURVEY_FONT_OPTIONS.length > 0);
  for (const font of SURVEY_FONT_OPTIONS) {
    assert.equal(getSurveyFontStack(font), SURVEY_FONT_STACKS[font]);
  }
});
