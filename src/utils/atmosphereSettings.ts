export type AtmosphereTheme =
  | 'automatic'
  | 'clear'
  | 'cloudy'
  | 'rainy'
  | 'mist'
  | 'night'
  | 'neutral';

const ATMOSPHERE_STORAGE_KEY = 'vayu_sethu_atmosphere_theme_v1';

export interface AtmosphereThemeOption {
  id: AtmosphereTheme;
  label: string;
  description: string;
  iconName: string;
}

export const ATMOSPHERE_OPTIONS: AtmosphereThemeOption[] = [
  {
    id: 'automatic',
    label: 'Automatic',
    description: 'Adapts live to real weather and day/night cycle at your location',
    iconName: 'Sparkles',
  },
  {
    id: 'clear',
    label: 'Sunny / Clear',
    description: 'Warm golden sunlight wash and gentle atmospheric glow',
    iconName: 'Sun',
  },
  {
    id: 'cloudy',
    label: 'Cloudy / Overcast',
    description: 'Soft layered grey-blue clouds with tranquil horizontal drift',
    iconName: 'Cloud',
  },
  {
    id: 'rainy',
    label: 'Rain',
    description: 'Calm falling rain streaks with darker wet atmospheric depth',
    iconName: 'CloudRain',
  },
  {
    id: 'mist',
    label: 'Mist / Fog',
    description: 'Soft moving mist layers and diffused atmospheric depth',
    iconName: 'CloudFog',
  },
  {
    id: 'night',
    label: 'Night',
    description: 'Deep navy night sky with soft ambient starlight',
    iconName: 'Moon',
  },
];

const VALID_THEMES: AtmosphereTheme[] = [
  'automatic',
  'clear',
  'cloudy',
  'rainy',
  'mist',
  'night',
  'neutral',
];

export function loadAtmosphereTheme(): AtmosphereTheme {
  try {
    const saved = localStorage.getItem(ATMOSPHERE_STORAGE_KEY) as AtmosphereTheme;
    if (saved && VALID_THEMES.includes(saved)) {
      return saved;
    }
    return 'automatic';
  } catch {
    return 'automatic';
  }
}

export function saveAtmosphereTheme(theme: AtmosphereTheme): void {
  try {
    localStorage.setItem(ATMOSPHERE_STORAGE_KEY, theme);
  } catch (err) {
    console.error('Failed to save atmosphere theme:', err);
  }

  fetch('/api/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ atmosphereTheme: theme }),
  }).catch(() => {});
}
