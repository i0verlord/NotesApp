import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeContext, THEME_KEY } from "../theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const getSystemTheme = () =>
  window.matchMedia?.(DARK_QUERY).matches ? "dark" : "light";

const readStoredMode = () => {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
};

// Follows the OS theme until the user picks one. Picking the theme the OS is
// already on goes back to following the OS.
const ThemeProvider = ({ children }) => {
  const [mode, setMode] = useState(readStoredMode);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY);
    if (!mq) return;
    const onChange = (e) => setSystemTheme(e.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolved = mode === "system" ? systemTheme : mode;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  useEffect(() => {
    try {
      if (mode === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, mode);
    } catch {
      // storage blocked: the choice just won't survive a reload
    }
  }, [mode]);

  const toggle = useCallback(() => {
    const next = resolved === "dark" ? "light" : "dark";
    setMode(next === systemTheme ? "system" : next);
  }, [resolved, systemTheme]);

  const value = useMemo(() => ({ mode, resolved, toggle }), [mode, resolved, toggle]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export default ThemeProvider;
