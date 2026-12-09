import React, { useState } from 'react';
import {
  FileText,
  Heart,
  Pin,
  Folder,
  FolderPlus,
  Hash,
  Plus,
  Sun,
  Moon,
  Trash2,
  Database,
  HardDrive,
  X
} from 'lucide-react';

const FOLDER_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

export default function Sidebar({
  notes,
  folders,
  activeView,
  onSelectView,
  onCreateNote,
  onCreateFolder,
  onDeleteFolder,
  theme,
  onToggleTheme,
  syncStatus,
  mobileOpen,
  onCloseMobile
}) {
  const [addingFolder, setAddingFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderColor, setFolderColor] = useState(FOLDER_COLORS[0]);

  const totalCount = notes.length;
  const favCount = notes.filter((n) => n.isFavorite).length;
  const pinnedCount = notes.filter((n) => n.isPinned).length;

  const folderCounts = notes.reduce((acc, n) => {
    const key = n.folder || 'Personal';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const tagMap = new Map();
  for (const n of notes) {
    for (const t of n.tags || []) {
      const clean = t.trim();
      if (!clean) continue;
      tagMap.set(clean, (tagMap.get(clean) || 0) + 1);
    }
  }
  const allTags = [...tagMap.entries()].sort((a, b) => b[1] - a[1]);

  function handleFolderSubmit(e) {
    e.preventDefault();
    const trimmed = folderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed, folderColor);
    setFolderName('');
    setAddingFolder(false);
  }

  function pickView(view) {
    onSelectView(view);
    onCloseMobile?.();
  }

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-mark">SN</div>
            <div>
              <div className="brand-name">SmartNote</div>
              <div className="brand-sub">MERN Workspace</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          className="new-note-btn"
          onClick={() => {
            onCreateNote();
            onCloseMobile?.();
          }}
        >
          <Plus size={18} />
          <span>New Note</span>
          <kbd className="kbd-hint">Ctrl+N</kbd>
        </button>

        <div className="sidebar-scroll">
          <div className="nav-section">
            <div className="nav-label">Library</div>
            <button
              type="button"
              className={`nav-item ${activeView.type === 'all' ? 'active' : ''}`}
              onClick={() => pickView({ type: 'all' })}
            >
              <FileText size={16} />
              <span className="nav-text">All Notes</span>
              <span className="count-pill">{totalCount}</span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView.type === 'favorites' ? 'active' : ''}`}
              onClick={() => pickView({ type: 'favorites' })}
            >
              <Heart size={16} className="fav-icon" />
              <span className="nav-text">Favorites</span>
              <span className="count-pill">{favCount}</span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView.type === 'pinned' ? 'active' : ''}`}
              onClick={() => pickView({ type: 'pinned' })}
            >
              <Pin size={16} className="pin-icon" />
              <span className="nav-text">Pinned</span>
              <span className="count-pill">{pinnedCount}</span>
            </button>
          </div>

          <div className="nav-section">
            <div className="nav-label-row">
              <span className="nav-label">Folders</span>
              <button
                type="button"
                className="icon-btn small"
                onClick={() => setAddingFolder((v) => !v)}
                title="Create new folder"
                aria-label="Create new folder"
              >
                <FolderPlus size={15} />
              </button>
            </div>

            {addingFolder && (
              <form className="folder-form" onSubmit={handleFolderSubmit}>
                <input
                  type="text"
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  placeholder="Folder name..."
                  autoFocus
                  maxLength={28}
                />
                <div className="folder-colors">
                  {FOLDER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`color-dot ${folderColor === c ? 'selected' : ''}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setFolderColor(c)}
                      aria-label={`Select color ${c}`}
                    />
                  ))}
                  <button type="submit" className="mini-save-btn">
                    Add
                  </button>
                </div>
              </form>
            )}

            <div className="folder-list">
              {folders.map((folder) => {
                const isActive =
                  activeView.type === 'folder' &&
                  activeView.value.toLowerCase() === folder.name.toLowerCase();
                return (
                  <div
                    key={folder.id || folder.name}
                    className={`nav-item folder-row ${isActive ? 'active' : ''}`}
                  >
                    <button
                      type="button"
                      className="folder-select-btn"
                      onClick={() => pickView({ type: 'folder', value: folder.name })}
                    >
                      <Folder size={15} style={{ color: folder.color || '#6366f1' }} />
                      <span className="nav-text">{folder.name}</span>
                      <span className="count-pill">{folderCounts[folder.name] || 0}</span>
                    </button>
                    {folder.name !== 'Personal' && (
                      <button
                        type="button"
                        className="folder-del-btn"
                        onClick={() => onDeleteFolder(folder)}
                        title={`Delete ${folder.name} folder`}
                        aria-label={`Delete ${folder.name} folder`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="nav-section">
            <div className="nav-label">Tags</div>
            {allTags.length === 0 ? (
              <div className="empty-tags-hint">Add tags in any note to filter here</div>
            ) : (
              <div className="tag-cloud">
                {allTags.map(([tag, count]) => {
                  const isActive =
                    activeView.type === 'tag' &&
                    activeView.value.toLowerCase() === tag.toLowerCase();
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`sidebar-tag-chip ${isActive ? 'active' : ''}`}
                      onClick={() =>
                        pickView(isActive ? { type: 'all' } : { type: 'tag', value: tag })
                      }
                    >
                      <Hash size={12} />
                      <span>{tag}</span>
                      <span className="tag-count">{count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="storage-badge" title="Notes are saved persistently in browser localStorage and synced with Express">
            {syncStatus === 'mongodb' ? <Database size={14} /> : <HardDrive size={14} />}
            <span>
              {syncStatus === 'mongodb'
                ? 'Browser + MongoDB'
                : syncStatus === 'express'
                ? 'Browser + Express'
                : 'Browser Storage'}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </aside>
    </>
  );
}
