import { useCallback, useContext, useState } from "react";
import Plus from "../icons/Plus";
import colors from "../assets/colors.json";
import { NotesContext } from "../context/NotesContext";
import { FREE_NOTE_LIMIT, NoteLimitError, RateLimitError } from "../api/notes";
import UpgradeModal from "./UpgradeModal";

const AddButton = () => {
  const { api, notify, notes, setNotes } = useContext(NotesContext);
  const [limitReached, setLimitReached] = useState(null); // the limit, while the prompt is open
  const closeUpgrade = useCallback(() => setLimitReached(null), []);

  const addNote = async () => {
    if ((notes?.length ?? 0) >= FREE_NOTE_LIMIT) {
      setLimitReached(FREE_NOTE_LIMIT);
      return;
    }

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
      if (err instanceof NoteLimitError) {
        setLimitReached(err.limit);
        return;
      }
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
    <>
      <div id="add-btn" onClick={addNote} role="button" aria-label="Add note">
        <Plus />
      </div>
      {limitReached && <UpgradeModal limit={limitReached} onClose={closeUpgrade} />}
    </>
  );
};

export default AddButton;
