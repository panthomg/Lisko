export type ThemeId = 'candy' | 'forest' | 'mono';

export interface ThemeSpec {
  id: ThemeId;
  code: string;
  name: string;
  description: string;
  isDark: boolean;
  swatches: [string, string, string];
  canvasBg: string;
  textColor: string;
  barBase: string;
  barPeak: string;
  barIdle: string;
}

export const THEME_STORAGE_KEY = 'lisko.theme.v1';

export const THEMES: ThemeSpec[] = [
  {
    id: 'candy',
    code: 'B',
    name: 'Soft Candy',
    description: 'Cream with pink, peach and aqua.',
    isDark: false,
    swatches: ['#FF9EBB', '#FFC2A1', '#8ED8C8'],
    canvasBg: '#FFF7F2',
    textColor: '#3A2E4D',
    barBase: 'rgba(255, 194, 161, 0.88)',
    barPeak: 'rgba(255, 158, 187, 0.96)',
    barIdle: 'rgba(142, 216, 200, 0.45)',
  },
  {
    id: 'forest',
    code: 'C',
    name: 'Deep Forest',
    description: 'Dark green with leaf, lime and butter.',
    isDark: true,
    swatches: ['#2FBF71', '#A7D129', '#F2E86D'],
    canvasBg: '#0F2A24',
    textColor: '#F1EEDC',
    barBase: 'rgba(47, 191, 113, 0.72)',
    barPeak: 'rgba(242, 232, 109, 0.92)',
    barIdle: 'rgba(167, 209, 41, 0.25)',
  },
  {
    id: 'mono',
    code: 'D',
    name: 'Mono + One',
    description: 'Black and off-white with a single orange pixel.',
    isDark: true,
    swatches: ['#F5F5F2', '#F5F5F2', '#FF4F00'],
    canvasBg: '#111111',
    textColor: '#F5F5F2',
    barBase: 'rgba(245, 245, 242, 0.72)',
    barPeak: 'rgba(255, 79, 0, 0.95)',
    barIdle: 'rgba(245, 245, 242, 0.18)',
  },
];

export const THEME_MAP: Record<ThemeId, ThemeSpec> = {
  candy: THEMES[0],
  forest: THEMES[1],
  mono: THEMES[2],
};

export function loadSavedTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'candy' || saved === 'forest' || saved === 'mono') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'forest';
}

export function applyTheme(themeId: ThemeId) {
  const spec = THEME_MAP[themeId];
  const root = document.documentElement;
  root.dataset.theme = themeId;
  root.classList.toggle('dark', spec.isDark);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', spec.canvasBg);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // ignore storage errors
  }
}
