import { useTheme } from "../theme";
import Sun from "../icons/Sun";
import Moon from "../icons/Moon";

const ThemeToggle = () => {
  const { resolved, toggle } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      {resolved === "dark" ? <Sun /> : <Moon />}
    </button>
  );
};

export default ThemeToggle;
