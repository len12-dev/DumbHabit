// Accent colors per palette (the "Color Palette" setting).
export const PALETTES = {
  Beeper: '#0b4dff',
  Ocean: '#0891b2',
  Forest: '#16a34a',
  Sunset: '#f97316',
  Mono: '#374151',
};

export function makeTheme(settings, systemScheme) {
  const dark = settings.followSystem ? systemScheme === 'dark' : settings.darkMode;
  const accent = PALETTES[settings.palette] || PALETTES.Beeper;
  const radius = { Default: 22, Rounded: 28, Sharp: 6 }[settings.bubbleStyle] ?? 22;
  return {
    dark,
    accent,
    bubbleRadius: radius,
    avatarRadius: settings.avatarShape === 'Rounded square' ? 0.28 : 0.5,
    bg: dark ? '#1a1c1a' : '#ffffff',
    surface: dark ? '#2a2d2a' : '#f1f1f1',
    text: dark ? '#e8eae6' : '#1b1b1b',
    muted: dark ? '#9aa09a' : '#7a7a7a',
    divider: dark ? '#333733' : '#e4e4e4',
    themBubble: dark ? '#2f332f' : '#efefef',
    danger: '#e0352b',
  };
}

export const NETWORK_COLORS = {
  WhatsApp: '#25d366',
  Discord: '#5865f2',
  Telegram: '#2aabee',
  'Google Messages': '#1a73e8',
  Beeper: '#3b5bff',
};
