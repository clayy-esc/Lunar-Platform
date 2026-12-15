export const SURVEY_FONT_OPTIONS = [
  'Open Sans',
  'Aptos',
  'Roboto',
  'Arial',
  'Calibri',
  'Verdana',
  'Georgia',
  'Times New Roman',
] as const;

export const SURVEY_FONT_STACKS: Record<string, string> = {
  'Open Sans': "'Open Sans', 'Helvetica Neue', Arial, sans-serif",
  Aptos: "'Aptos', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  Roboto: "'Roboto', 'Helvetica Neue', Arial, sans-serif",
  Arial: 'Arial, Helvetica, sans-serif',
  Calibri: "'Calibri', 'Gill Sans MT', 'Gill Sans', Optima, 'Helvetica Neue', Arial, sans-serif",
  Verdana: 'Verdana, Geneva, Tahoma, sans-serif',
  Georgia: 'Georgia, Cambria, serif',
  'Times New Roman': "'Times New Roman', Times, Georgia, serif",
  'Plus Jakarta Sans': "'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif",
  Inter: "'Inter', 'Helvetica Neue', Arial, sans-serif",
  'system-ui': 'system-ui, sans-serif',
};

export const getSurveyFontStack = (fontFamily?: string): string => {
  if (!fontFamily) return SURVEY_FONT_STACKS['Open Sans'];
  return SURVEY_FONT_STACKS[fontFamily] ?? `'${fontFamily}', system-ui, sans-serif`;
};

type ThemeColors = {
  primaryColor: string;
  backgroundColor: string;
};

type Palette = {
  id: string;
  values: ThemeColors;
};

const normalizeHex = (value: string) => value.trim().toLowerCase();

export const getSelectedPaletteId = (
  theme: ThemeColors,
  palettes: readonly Palette[]
): string =>
  palettes.find(
    ({ values }) =>
      normalizeHex(values.primaryColor) === normalizeHex(theme.primaryColor) &&
      normalizeHex(values.backgroundColor) === normalizeHex(theme.backgroundColor)
  )?.id ?? 'custom';

const getRelativeLuminance = (hex: string): number | null => {
  const value = hex.replace('#', '');
  if (!/^[\da-f]{6}$/i.test(value)) return null;

  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
  const linearChannels = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  );
  return linearChannels.reduce(
    (total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index],
    0
  );
};

export const getContrastRatio = (foreground: string, background = '#ffffff'): number => {
  const foregroundLuminance = getRelativeLuminance(foreground);
  const backgroundLuminance = getRelativeLuminance(background);
  if (foregroundLuminance === null || backgroundLuminance === null) return 0;

  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
};

export const getContrastingTextColor = (
  background: string,
  light = '#ffffff',
  dark = '#14214a'
): string =>
  getContrastRatio(light, background) >= getContrastRatio(dark, background) ? light : dark;
