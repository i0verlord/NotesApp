import { Show } from "@clerk/react";
import NotesPage from "./pages/NotesPage";
import NotesProvider from "./context/NotesContext";
import NavBar from "./components/NavBar";
import SignInGate from "./components/SignInGate";

function App() {
  return (
    <div id="app">
      <NavBar />
      <Show when="signed-in">
        <NotesProvider>
          <NotesPage />
        </NotesProvider>
      </Show>
      <Show when="signed-out">
        <SignInGate />
      </Show>
    </div>
  );
}

export default App;
