import AuthControls from "./AuthControls";
import ThemeToggle from "./ThemeToggle";

const NavBar = () => {
  return (
    <header id="navbar">
      <span className="navbar-title">NotesApp</span>
      <div id="nav-actions">
        <ThemeToggle />
        <AuthControls />
      </div>
    </header>
  );
};

export default NavBar;
