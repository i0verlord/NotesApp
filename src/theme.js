import { createContext, useContext } from "react";

// Tailwind Stone. Keep in sync with the tokens in index.css.
export const stone = {
  50: "#fafaf9",
  100: "#f5f5f4",
  300: "#d6d3d1",
  500: "#78716c",
  700: "#44403c",
  900: "#1c1917",
  950: "#0c0a09",
};

// Light: 900 button, 700 pressed, 500 icons, 300 border, 100 background, 50 cards.
// Dark mirrors the scale around 500: 100 button, 300 pressed, 500 icons,
// 700 border, 900 background, 950 cards.
export const palettes = {
  light: {
    button: stone[900],
    buttonPressed: stone[700],
    icon: stone[500],
    border: stone[300],
    bg: stone[100],
    card: stone[50],
    text: stone[900],
    onButton: stone[50],
  },
  dark: {
    button: stone[100],
    buttonPressed: stone[300],
    icon: stone[500],
    border: stone[700],
    bg: stone[900],
    card: stone[950],
    text: stone[50],
    onButton: stone[900],
  },
};

// Clerk sign-in card / UserButton menu, themed to match.
export const clerkAppearance = (resolved) => {
  const p = palettes[resolved] ?? palettes.light;
  return {
    variables: {
      colorPrimary: p.button,
      colorPrimaryForeground: p.onButton,
      colorBackground: p.card,
      colorForeground: p.text,
      colorMutedForeground: p.icon,
      colorBorder: p.border,
      colorInput: p.card,
      colorInputForeground: p.text,
      colorNeutral: p.text,
      fontFamily: "inherit",
    },
  };
};

export const THEME_KEY = "notesapp-theme"; // "light" | "dark"; absent = follow system

export const ThemeContext = createContext({
  mode: "system",
  resolved: "light",
  toggle: () => {},
});

export const useTheme = () => useContext(ThemeContext);
