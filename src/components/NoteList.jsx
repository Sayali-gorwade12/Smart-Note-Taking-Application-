import React from 'react';
import {
  Search,
  X,
  Pin,
  Heart,
  Trash2,
  Folder,
  Layers,
  Menu,
  ArrowUpDown,
  Plus
} from 'lucide-react';

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function HighlightText({ text, query }) {
  if (!query.trim() || !text) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={i} className="search-highlight">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function getSnippet(content = '') {
  const plain = content
    .replace(/^#+\s+/gm, '')
    .replace(/[-*]\s+\[[ xX]\]\s+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > 110 ? `${plain.slice(0, 110)}...` : plain || 'Empty note...';
}

function NoteCard({
  note,
  isSelected,
  searchQuery,
  onSelect,
  onTogglePin,
  onToggleFavorite,
  onDelete
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      className={`note-card color-${note.color || 'default'} ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(note.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(note.id);
        }
      }}
    >
      <div className="note-card-top">
        <h3 className="note-card-title">
          <HighlightText text={note.title || 'Untitled Note'} query={searchQuery} />
        </h3>
        <div className="note-card-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`card-action-btn ${note.isPinned ? 'active-pin' : ''}`}
            onClick={() => onTogglePin(note.id)}
            title={note.isPinned ? 'Unpin note' : 'Pin important note'}
            aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
          >
            <Pin size={14} />
          </button>
          <button
            type="button"
            className={`card-action-btn ${note.isFavorite ? 'active-fav' : ''}`}
            onClick={() => onToggleFavorite(note.id)}
            title={note.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={note.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart size={14} fill={note.isFavorite ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="card-action-btn danger"
            onClick={() => onDelete(note.id)}
            title="Delete note"
            aria-label="Delete note"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <p className="note-card-snippet">
        <HighlightText text={getSnippet(note.content)} query={searchQuery} />
      </p>

      <div className="note-card-meta">
        <span className="folder-pill">
          <Folder size={11} />
          {note.folder || 'Personal'}
        </span>
        {(note.tags || []).slice(0, 2).map((tag) => (
          <span key={tag} className="tag-pill">
            #{tag}
          </span>
        ))}
        {(note.tags || []).length > 2 && (
          <span className="tag-pill more">+{note.tags.length - 2}</span>
        )}
        <span className="note-time">{formatRelativeTime(note.updatedAt)}</span>
      </div>
    </div>
  );
}

export default function NoteList({
  notes,
  selectedId,
  activeView,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  groupFavorites,
  onToggleGroupFavorites,
  onSelectNote,
  onTogglePin,
  onToggleFavorite,
  onDeleteNote,
  onCreateNote,
  onOpenMobileSidebar,
  searchInputRef,
  mobileHidden
}) {
  const viewTitle =
    activeView.type === 'all'
      ? 'All Notes'
      : activeView.type === 'favorites'
      ? 'Favorite Notes'
      : activeView.type === 'pinned'
      ? 'Pinned Notes'
      : activeView.type === 'folder'
      ? activeView.value
      : `#${activeView.value}`;

  const pinnedNotes = notes.filter((n) => n.isPinned);
  const unpinnedNotes = notes.filter((n) => !n.isPinned);

  const shouldGroupFavs = groupFavorites && activeView.type !== 'favorites';
  const favoriteNotes = shouldGroupFavs ? unpinnedNotes.filter((n) => n.isFavorite) : [];
  const otherNotes = shouldGroupFavs
    ? unpinnedNotes.filter((n) => !n.isFavorite)
    : unpinnedNotes;

  return (
    <section className={`note-list-pane ${mobileHidden ? 'mobile-hidden' : ''}`} aria-label="Notes list">
      <div className="note-list-header">
        <div className="list-title-row">
          <div className="list-title-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={onOpenMobileSidebar}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <h2 className="list-heading">{viewTitle}</h2>
            <span className="list-count">{notes.length}</span>
          </div>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onCreateNote}
            aria-label="Create note"
          >
            <Plus size={18} />
          </button>
        </div>

        <div className="search-box">
          <Search size={15} className="search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search title, content, or #tag..."
            aria-label="Search notes by title or content"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="list-controls">
          <label className="sort-select-wrap">
            <ArrowUpDown size={13} />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort notes"
            >
              <option value="updatedAt">Last Updated</option>
              <option value="createdAt">Date Created</option>
              <option value="title">Title (A-Z)</option>
            </select>
          </label>

          {activeView.type !== 'favorites' && (
            <button
              type="button"
              className={`group-fav-toggle ${groupFavorites ? 'active' : ''}`}
              onClick={onToggleGroupFavorites}
              title="Group favorite notes into a dedicated section"
            >
              <Layers size={13} />
              <span>Group Favorites</span>
            </button>
          )}
        </div>
      </div>

      <div className="note-list-scroll">
        {notes.length === 0 ? (
          <div className="empty-list">
            <p className="empty-list-title">
              {searchQuery ? 'No matching notes found' : 'No notes here yet'}
            </p>
            <p className="empty-list-sub">
              {searchQuery
                ? `Nothing matched "${searchQuery}" in titles, content, or tags.`
                : 'Create a new note to capture ideas, tasks, or study summaries.'}
            </p>
            <button type="button" className="secondary-btn" onClick={onCreateNote}>
              <Plus size={15} /> Create Note
            </button>
          </div>
        ) : (
          <>
            {pinnedNotes.length > 0 && (
              <div className="note-group">
                <div className="group-header pin">
                  <Pin size={12} />
                  <span>Pinned ({pinnedNotes.length})</span>
                </div>
                {pinnedNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    isSelected={note.id === selectedId}
                    searchQuery={searchQuery}
                    onSelect={onSelectNote}
                    onTogglePin={onTogglePin}
                    onToggleFavorite={onToggleFavorite}
                    onDelete={onDeleteNote}
                  />
                ))}
              </div>
            )}

            {favoriteNotes.length > 0 && (
              <div className="note-group">
                <div className="group-header fav">
                  <Heart size={12} fill="currentColor" />
                  <span>Favorites ({favoriteNotes.length})</span>
                </div>
                {favoriteNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    isSelected={note.id === selectedId}
                    searchQuery={searchQuery}
                    onSelect={onSelectNote}
                    onTogglePin={onTogglePin}
                    onToggleFavorite={onToggleFavorite}
                    onDelete={onDeleteNote}
                  />
                ))}
              </div>
            )}

            {otherNotes.length > 0 && (
              <div className="note-group">
                {(pinnedNotes.length > 0 || favoriteNotes.length > 0) && (
                  <div className="group-header">
                    <span>Notes ({otherNotes.length})</span>
                  </div>
                )}
                {otherNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    isSelected={note.id === selectedId}
                    searchQuery={searchQuery}
                    onSelect={onSelectNote}
                    onTogglePin={onTogglePin}
                    onToggleFavorite={onToggleFavorite}
                    onDelete={onDeleteNote}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
