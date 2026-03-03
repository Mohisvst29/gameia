import { Colors } from "@/constants/theme";
import { useThemeContext } from "@/contexts/ThemeContext";

export function useTheme() {
  const { resolvedTheme, themeMode, setThemeMode } = useThemeContext();
  const isDark = resolvedTheme === "dark";
  const theme = Colors[resolvedTheme];

  return {
    theme,
    isDark,
    themeMode,
    setThemeMode,
  };
}
