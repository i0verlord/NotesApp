import AuthControls from "./AuthControls";

const NavBar = () => {
  return (
    <header id="navbar">
      <span className="navbar-title">NotesApp</span>
      <AuthControls />
    </header>
  );
};

export default NavBar;
