import NotesPage from "./pages/NotesPage";
import NotesProvider from "./context/NotesContext";
import NavBar from "./components/NavBar";

function App() {
  return (
    <div id="app">
      <NavBar />
      <NotesProvider>
        <NotesPage />
      </NotesProvider>
    </div>
  );
}

export default App;
