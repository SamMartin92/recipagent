/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  const scheme = useColorScheme();
  // `??` falls back to 'light' only when scheme is null/undefined (no OS preference).
  const theme = scheme ?? 'light';

  return Colors[theme];
}
