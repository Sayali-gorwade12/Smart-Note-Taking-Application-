import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import NoteList from './components/NoteList';
import NoteEditor from './components/NoteEditor';
import {
  loadBrowserState,
  saveNotesToBrowser,
  saveFoldersToBrowser,
  loadPrefs,
  savePrefs
} from './utils/storage';
import { api } from './utils/api';

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const initialState = useMemo(() => loadBrowserState(), []);
  const initialPrefs = useMemo(() => loadPrefs(), []);

  const [notes, setNotes] = useState(initialState.notes);
  const [folders, setFolders] = useState(initialState.folders);
  const [selectedId, setSelectedId] = useState(initialState.notes[0]?.id || null);
  const [activeView, setActiveView] = useState({ type: 'all' });
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState(initialPrefs.sortBy);
  const [groupFavorites, setGroupFavorites] = useState(initialPrefs.groupFavorites);
  const [theme, setTheme] = useState(initialPrefs.theme);
  const [syncStatus, setSyncStatus] = useState('browser');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileEditorVisible, setMobileEditorVisible] = useState(false);
  const [toast, setToast] = useState(null);

  const searchInputRef = useRef(null);
  const syncTimersRef = useRef(new Map());
  const toastTimerRef = useRef(null);

  // Persist theme & preferences in browser
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    savePrefs({ theme, groupFavorites, sortBy });
  }, [theme, groupFavorites, sortBy]);

  // Persist notes in browser localStorage immediately on every change
  useEffect(() => {
    saveNotesToBrowser(notes);
  }, [notes]);

  // Persist folders in browser localStorage immediately on every change
  useEffect(() => {
    saveFoldersToBrowser(folders);
  }, [folders]);

  // Check Express/MongoDB backend availability & sync browser notes on mount
  useEffect(() => {
    let active = true;
    async function connectBackend() {
      try {
        const health = await api.health();
        if (!active) return;
        setSyncStatus(health.database === 'mongodb' ? 'mongodb' : 'express');

        const remoteNotesRes = await api.getNotes();
        if (!active) return;

        if (Array.isArray(remoteNotesRes.notes) && remoteNotesRes.notes.length > 0) {
          // Merge remote notes with browser notes, preferring newest updatedAt
          setNotes((localNotes) => {
            const merged = new Map();
            for (const n of remoteNotesRes.notes) merged.set(n.id, n);
            for (const n of localNotes) {
              const prev = merged.get(n.id);
              if (!prev || new Date(n.updatedAt) >= new Date(prev.updatedAt)) {
                merged.set(n.id, n);
              }
            }
            return [...merged.values()];
          });
        } else {
          // Seed backend with current browser notes/folders
          await api.syncAll(initialState.notes, initialState.folders);
        }

        const remoteFoldersRes = await api.getFolders();
        if (active && Array.isArray(remoteFoldersRes.folders) && remoteFoldersRes.folders.length > 0) {
          setFolders((localFolders) => {
            const byName = new Map();
            for (const f of remoteFoldersRes.folders) byName.set(f.name.toLowerCase(), f);
            for (const f of localFolders) {
              if (!byName.has(f.name.toLowerCase())) {
                byName.set(f.name.toLowerCase(), f);
              }
            }
            return [...byName.values()];
          });
        }
      } catch {
        if (active) setSyncStatus('browser');
      }
    }
    connectBackend();
    return () => {
      active = false;
    };
  }, [initialState.folders, initialState.notes]);

  const showToast = useCallback((message, undoAction = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undoAction });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const handleCreateNote = useCallback(
    (overrides = {}) => {
      const defaultFolder =
        activeView.type === 'folder' ? activeView.value : folders[0]?.name || 'Personal';
      const now = new Date().toISOString();
      const newNote = {
        id: generateId(),
        title: overrides.title || 'Untitled Note',
        content: overrides.content || '',
        folder: overrides.folder || defaultFolder,
        tags: overrides.tags || (activeView.type === 'tag' ? [activeView.value] : []),
        isPinned: activeView.type === 'pinned',
        isFavorite: activeView.type === 'favorites',
        color: overrides.color || 'default',
        createdAt: now,
        updatedAt: now
      };

      setNotes((prev) => [newNote, ...prev]);
      setSelectedId(newNote.id);
      setMobileEditorVisible(true);

      api.createNote(newNote).catch(() => {});
    },
    [activeView, folders]
  );

  const handleUpdateNote = useCallback((id, updates) => {
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: now } : n))
    );

    const timers = syncTimersRef.current;
    if (timers.has(id)) clearTimeout(timers.get(id));
    timers.set(
      id,
      setTimeout(() => {
        api.updateNote(id, updates).catch(() => {});
        timers.delete(id);
      }, 450)
    );
  }, []);

  const handleDeleteNote = useCallback(
    (id) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;

      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id);
        if (selectedId === id) {
          setSelectedId(next[0]?.id || null);
          setMobileEditorVisible(false);
        }
        return next;
      });

      api.deleteNote(id).catch(() => {});

      showToast(`Deleted "${target.title || 'Untitled Note'}"`, () => {
        setNotes((prev) => [target, ...prev]);
        setSelectedId(target.id);
        api.createNote(target).catch(() => {});
        setToast(null);
      });
    },
    [notes, selectedId, showToast]
  );

  const handleTogglePin = useCallback(
    (id) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      handleUpdateNote(id, { isPinned: !target.isPinned });
    },
    [notes, handleUpdateNote]
  );

  const handleToggleFavorite = useCallback(
    (id) => {
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      handleUpdateNote(id, { isFavorite: !target.isFavorite });
    },
    [notes, handleUpdateNote]
  );

  const handleCreateFolder = useCallback(
    (name, color) => {
      if (folders.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
        showToast(`Folder "${name}" already exists`);
        return;
      }
      const newFolder = { id: `folder-${generateId().slice(0, 8)}`, name, color };
      setFolders((prev) => [...prev, newFolder]);
      setActiveView({ type: 'folder', value: name });
      api.createFolder({ name, color }).catch(() => {});
    },
    [folders, showToast]
  );

  const handleDeleteFolder = useCallback(
    (folder) => {
      setFolders((prev) => prev.filter((f) => f.name !== folder.name));
      setNotes((prev) =>
        prev.map((n) => (n.folder === folder.name ? { ...n, folder: 'Personal' } : n))
      );
      if (activeView.type === 'folder' && activeView.value === folder.name) {
        setActiveView({ type: 'all' });
      }
      api.deleteFolder(folder.id || folder.name).catch(() => {});
      showToast(`Removed folder "${folder.name}". Notes moved to Personal.`);
    },
    [activeView, showToast]
  );

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateNote();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCreateNote]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return notes
      .filter((note) => {
        if (activeView.type === 'favorites' && !note.isFavorite) return false;
        if (activeView.type === 'pinned' && !note.isPinned) return false;
        if (
          activeView.type === 'folder' &&
          (note.folder || 'Personal').toLowerCase() !== activeView.value.toLowerCase()
        ) {
          return false;
        }
        if (
          activeView.type === 'tag' &&
          !(note.tags || []).some((t) => t.toLowerCase() === activeView.value.toLowerCase())
        ) {
          return false;
        }

        if (q) {
          const inTitle = (note.title || '').toLowerCase().includes(q);
          const inContent = (note.content || '').toLowerCase().includes(q);
          const inTags = (note.tags || []).some((t) => t.toLowerCase().includes(q));
          return inTitle || inContent || inTags;
        }

        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '');
        }
        if (sortBy === 'createdAt') {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [notes, activeView, searchQuery, sortBy]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) || null,
    [notes, selectedId]
  );

  return (
    <div className="app-shell">
      <Sidebar
        notes={notes}
        folders={folders}
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          setMobileEditorVisible(false);
        }}
        onCreateNote={() => handleCreateNote()}
        onCreateFolder={handleCreateFolder}
        onDeleteFolder={handleDeleteFolder}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        syncStatus={syncStatus}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <NoteList
        notes={filteredNotes}
        selectedId={selectedId}
        activeView={activeView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        onSortChange={setSortBy}
        groupFavorites={groupFavorites}
        onToggleGroupFavorites={() => setGroupFavorites((v) => !v)}
        onSelectNote={(id) => {
          setSelectedId(id);
          setMobileEditorVisible(true);
        }}
        onTogglePin={handleTogglePin}
        onToggleFavorite={handleToggleFavorite}
        onDeleteNote={handleDeleteNote}
        onCreateNote={() => handleCreateNote()}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        searchInputRef={searchInputRef}
        mobileHidden={mobileEditorVisible}
      />

      <NoteEditor
        note={selectedNote}
        folders={folders}
        onUpdateNote={handleUpdateNote}
        onDeleteNote={handleDeleteNote}
        onCreateNote={handleCreateNote}
        onBackMobile={() => setMobileEditorVisible(false)}
        mobileVisible={mobileEditorVisible}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button type="button" className="toast-undo-btn" onClick={toast.undoAction}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
