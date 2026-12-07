import Plus from "../icons/Plus";
import colors from "../assets/colors.json";
import { useContext } from "react";
import { NotesContext } from "../context/NotesContext";
import { RateLimitError } from "../api/notes";

const AddButton = () => {
  const { api, notify, setNotes } = useContext(NotesContext);

  const addNote = async () => {
    // bottom-middle of the visible canvas
    const cardWidth = 400;
    const cardHeight = 200;
    const x = Math.max(10, Math.round(window.innerWidth / 2 - cardWidth / 2));
    // note positions are relative to #canvas, which starts below the nav bar
    const canvasTop = document.getElementById("canvas")?.offsetTop ?? 0;
    const y = Math.max(10, Math.round(window.scrollY + window.innerHeight - canvasTop - cardHeight - 40));

    const payload = {
      position: JSON.stringify({ x, y }),
      colors: JSON.stringify(colors[0]),
      body: JSON.stringify(""),
    };

    try {
      const note = await api.create(payload);
      setNotes((prev) => [note, ...(prev || [])]);
    } catch (err) {
      if (err instanceof RateLimitError) {
        notify(`Slow down. Try again in ${err.retryAfter}s.`);
        return;
      }
      console.error("AddButton.addNote.error", err);
      // offline: keep the UI usable with a local-only note
      setNotes((prev) => [{ $id: `local-${Date.now()}`, ...payload }, ...(prev || [])]);
    }
  };

  return (
    <div id="add-btn" onClick={addNote} role="button" aria-label="Add note">
      <Plus />
    </div>
  );
};

export default AddButton;
