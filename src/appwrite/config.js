import { Client, Databases } from "appwrite";

// Without Appwrite env vars (local dev), skip config so requests fail and the
// app falls back to localStorage instead of crashing on import.
const client = new Client();
if (import.meta.env.VITE_ENDPOINT) client.setEndpoint(import.meta.env.VITE_ENDPOINT);
if (import.meta.env.VITE_PROJECT_ID) client.setProject(import.meta.env.VITE_PROJECT_ID);

const databases = new Databases(client);

const collections = [
  {
    name: "notes",
    id: import.meta.env.VITE_COLLECTION_NOTES_ID,
    dbId: import.meta.env.VITE_DATABASE_ID
  },
]

export { client, databases, collections };