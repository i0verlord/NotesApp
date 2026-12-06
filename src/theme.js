// Tailwind Stone. Keep in sync with the --stone-* tokens in index.css.
export const stone = {
  50: "#fafaf9", // cards
  100: "#f5f5f4", // background
  300: "#d6d3d1", // borders
  500: "#78716c", // icons
  700: "#44403c", // pressed buttons
  900: "#1c1917", // buttons
};

// Clerk modal / UserButton menu, themed to match.
export const clerkAppearance = {
  variables: {
    colorPrimary: stone[900],
    colorPrimaryForeground: stone[50],
    colorBackground: stone[50],
    colorForeground: stone[900],
    colorMutedForeground: stone[500],
    colorBorder: stone[300],
    colorInput: stone[50],
    colorInputForeground: stone[900],
    fontFamily: "inherit",
  },
};
