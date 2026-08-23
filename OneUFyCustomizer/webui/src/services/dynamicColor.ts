import { execCommand, isKsuEnvironment } from './ksuBridge';

export interface DynamicColorPalette {
  supported: boolean;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  neutral: string;
  neutralSurface: string;
}

const fallback: DynamicColorPalette = {
  supported: false,
  accent: '',
  accentStrong: '',
  accentSoft: '',
  neutral: '',
  neutralSurface: '',
};

function colorFromOutput(value: string): string {
  const match = value.match(/#(?:[0-9a-f]{6}|[0-9a-f]{8})/i);
  if (!match) return '';
  const color = match[0];
  return color.length === 9 ? `#${color.slice(3)}` : color;
}

export async function getSystemDynamicColors(): Promise<DynamicColorPalette> {
  if (!isKsuEnvironment()) return fallback;
  const script = `
lookup_color() {
  for TARGET in android com.android.systemui; do
    VALUE=$(cmd overlay lookup "$TARGET" "$1" 2>/dev/null)
    echo "$VALUE"
    [ -n "$VALUE" ] && return 0
  done
}
lookup_color android:color/system_accent1_600
lookup_color android:color/system_accent1_700
lookup_color android:color/system_accent1_100
lookup_color android:color/system_neutral1_900
lookup_color android:color/system_neutral1_800
`;
  try {
    const result = await execCommand(script);
    const colors = result.stdout.split(/\r?\n/).map(colorFromOutput).filter(Boolean);
    if (colors.length < 3) return fallback;
    return {
      supported: true,
      accent: colors[0],
      accentStrong: colors[1] || colors[0],
      accentSoft: colors[2] || colors[0],
      neutral: colors[3] || '',
      neutralSurface: colors[4] || '',
    };
  } catch {
    return fallback;
  }
}
