import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import Spinner from "../icons/Spinner";
import Toast from "../components/Toast";
import { createNotesApi } from "../api/notes";

export const NotesContext = createContext();

// Offline cache of the last notes seen, one per user so accounts sharing a
// browser never see each other's notes.
const cacheKey = (userId) => `notes-talking-local-notes:${userId}`;

const NoteProvider = ({ children }) => {
  const { getToken, userId } = useAuth();
  const api = useMemo(() => createNotesApi(() => getToken()), [getToken]);

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const list = await api.list();
        if (!cancelled) setNotes(list);
      } catch (err) {
        console.error("Failed to load notes:", err);
        try {
          const cached = localStorage.getItem(cacheKey(userId));
          if (!cancelled) setNotes(cached ? JSON.parse(cached) : []);
        } catch {
          if (!cancelled) setNotes([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [api, userId]);

  // Mirror notes to the cache; skip until loaded, or the initial [] would
  // overwrite the cache before it's read.
  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(cacheKey(userId), JSON.stringify(notes));
    } catch (err) {
      console.error("Failed to write notes to localStorage:", err);
    }
  }, [notes, loading, userId]);

  const contextData = { api, notify, notes, setNotes, selectedNote, setSelectedNote };

  return (
    <NotesContext.Provider value={contextData}>
      {loading ? (
        <div className="loading">
          <Spinner size="100" />
        </div>
      ) : (
        children
      )}
      <Toast message={toast} />
    </NotesContext.Provider>
  );
};

export default NoteProvider;
