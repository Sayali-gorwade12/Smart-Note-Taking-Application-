# SmartNote — MERN Stack Note-Taking Application

A clean, responsive **MERN Stack** (MongoDB, Express, React, Node.js) Smart Note-Taking Application with instant **browser `localStorage` persistence**, search, folders & tags, pinned notes, grouped favorites, Markdown preview, and smart note-taking helpers.

## Features

1. **Create, Edit & Delete Notes** — Real-time title and content editing, color accents, inline delete confirmation, and a 4.5-second **Undo** toast.
2. **Search Notes by Title or Content** — Instant keyword filtering across note titles, content, and tags with live match highlighting.
3. **Organize with Folders & Tags** — Create/delete custom folders, move notes between folders, add/remove multi-tag chips, and filter by any folder or tag from the sidebar.
4. **Pin Important Notes** — Pin any note to anchor it at the top of your list in a dedicated **Pinned** section.
5. **Persistent Browser Storage** — Every change saves immediately to browser `localStorage` (`smartnote_notes_v1`, `smartnote_folders_v1`, `smartnote_prefs_v1`) so notes persist across page refreshes and browser restarts, while syncing automatically with the Express/MongoDB backend when available.
6. **Group Favorite Notes** — Star/heart favorite notes, view them in the **Favorites** sidebar collection, or keep **Group Favorites** toggled on to group all unpinned favorites together in the note list.
7. **Smart Note Assistant & Markdown Preview** — Auto-suggest tags from note content, generate quick bullet summaries, insert structured templates, export `.md` files, and toggle interactive checklist preview.

## Project Structure

```text
├── package.json              # Root scripts
├── server/                   # Node.js + Express + MongoDB REST API
│   ├── config/db.js          # Mongoose connection with local JSON fallback
│   ├── models/Note.js        # Mongoose Note schema
│   ├── models/Folder.js      # Mongoose Folder schema
│   ├── routes/notes.js       # CRUD + search + sync routes
│   ├── routes/folders.js     # Folder routes
│   ├── services/store.js     # Unified MongoDB / local JSON persistence
│   └── index.js              # Express server & static client host
└── client/                   # React 19 + Vite frontend
    ├── src/components/
    │   ├── Sidebar.jsx       # Library, Folders, Tags, Theme, Sync status
    │   ├── NoteList.jsx      # Search, Sort, Pinned & Grouped Favorites
    │   └── NoteEditor.jsx    # Editor, Preview, Tags, Smart Assist
    ├── src/utils/storage.js  # Browser localStorage & smart NLP helpers
    └── src/utils/api.js      # REST API client
```

## Running Locally

1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. (Optional) Configure MongoDB in `server/.env` (see `server/.env.example`). If MongoDB is not running locally, the Express server automatically falls back to `server/data/store.json`.
3. Build & start the full application:
   ```bash
   npm run build
   npm start
   ```
   Then open **http://localhost:5000** in your browser.
4. Or run frontend and backend in development mode separately:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
