import Trash from "../icons/Trash";
import { useContext } from "react";
import { NotesContext } from "../context/NotesContext";
import { RateLimitError } from "../api/notes";

const DeleteButton = ({ noteId }) => {
  const { api, notify, setNotes } = useContext(NotesContext);

  const handleDelete = async () => {
    try {
      await api.delete(noteId);
    } catch (err) {
      if (err instanceof RateLimitError) {
        notify(`Slow down. Try again in ${err.retryAfter}s.`);
        return; // keep the note: it wasn't deleted
      }
      // 404 (already gone) or offline: still remove it from the UI
      console.error("DeleteButton.handleDelete.error", err);
    }
    setNotes((prev) => (prev || []).filter((note) => note.$id !== noteId));
  };

  return (
    <div onClick={handleDelete} role="button" aria-label="Delete note">
      <Trash />
    </div>
  );
};

export default DeleteButton;
