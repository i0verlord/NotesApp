import { useContext } from "react";
import { NotesContext } from "../context/NotesContext";
import { RateLimitError } from "../api/notes";

const Color = ({ color }) => {
  const { api, notify, selectedNote, setNotes } = useContext(NotesContext);

  const changeColor = async () => {
    if (!selectedNote) {
      notify("Select a note first, then pick a colour.");
      return;
    }

    const colors = JSON.stringify(color);
    setNotes((prev) => prev.map((n) => (n.$id === selectedNote.$id ? { ...n, colors } : n)));

    try {
      await api.update(selectedNote.$id, { colors });
    } catch (err) {
      if (err instanceof RateLimitError) notify(`Slow down. Try again in ${err.retryAfter}s.`);
      else console.error("Color.changeColor.error", err);
    }
  };

  return (
    <div
      onClick={changeColor}
      className="color"
      role="button"
      aria-label={`Colour ${color.id.replace("color-", "")}`}
      style={{ backgroundColor: color.colorHeader }}
    ></div>
  );
};

export default Color;
