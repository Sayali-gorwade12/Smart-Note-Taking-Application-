import React, { useState, useEffect } from 'react';
import {
  Pin,
  Heart,
  Trash2,
  Folder,
  Hash,
  X,
  Sparkles,
  Eye,
  Edit3,
  Download,
  ChevronLeft,
  CheckCircle2,
  Plus
} from 'lucide-react';
import {
  suggestSmartTags,
  generateSmartSummary,
  NOTE_TEMPLATES
} from '../utils/storage';

const COLOR_OPTIONS = [
  { id: 'default', label: 'Default', hex: '#cbd5e1' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'sky', label: 'Sky', hex: '#0ea5e9' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e' }
];

function MarkdownPreview({ content, onToggleCheckbox }) {
  const lines = (content || '').split(/\r?\n/);

  return (
    <div className="markdown-preview">
      {lines.map((line, idx) => {
        if (line.startsWith('### ')) {
          return <h3 key={idx}>{line.slice(4)}</h3>;
        }
        if (line.startsWith('## ')) {
          return <h2 key={idx}>{line.slice(3)}</h2>;
        }
        if (line.startsWith('# ')) {
          return <h1 key={idx}>{line.slice(2)}</h1>;
        }
        const taskMatch = line.match(/^[-*]\s+\[([ xX])\]\s*(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x';
          return (
            <label key={idx} className={`preview-task ${checked ? 'checked' : ''}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleCheckbox(idx)}
              />
              <span>{taskMatch[2]}</span>
            </label>
          );
        }
        if (line.match(/^[-*]\s+/)) {
          return (
            <div key={idx} className="preview-bullet">
              <span className="bullet-dot">•</span>
              <span>{line.replace(/^[-*]\s+/, '')}</span>
            </div>
          );
        }
        if (line.match(/^\d+\.\s+/)) {
          return (
            <div key={idx} className="preview-ordered">
              {line}
            </div>
          );
        }
        if (!line.trim()) {
          return <div key={idx} className="preview-spacer" />;
        }
        return <p key={idx}>{line}</p>;
      })}
    </div>
  );
}

export default function NoteEditor({
  note,
  folders,
  onUpdateNote,
  onDeleteNote,
  onCreateNote,
  onBackMobile,
  mobileVisible
}) {
  const [tagInput, setTagInput] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [smartOpen, setSmartOpen] = useState(false);
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    setSmartOpen(false);
    setSuggestedTags([]);
    setTagInput('');
  }, [note?.id]);

  if (!note) {
    return (
      <main className={`editor-pane empty ${mobileVisible ? 'mobile-visible' : ''}`}>
        <div className="editor-empty-card">
          <div className="empty-hero-icon">
            <Sparkles size={28} />
          </div>
          <h2>Select a note or create a fresh one</h2>
          <p>
            Organize thoughts with folders and tags, pin critical notes, group favorites, and keep
            everything saved right in your browser.
          </p>
          <div className="empty-actions">
            <button type="button" className="primary-btn" onClick={() => onCreateNote()}>
              <Plus size={16} /> Create New Note
            </button>
          </div>
          <div className="template-quick-row">
            {NOTE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="template-chip"
                onClick={() =>
                  onCreateNote({
                    title: tpl.title,
                    content: tpl.content,
                    tags: tpl.tags
                  })
                }
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>
      </main>
    );
  }

  const words = (note.content || '').trim()
    ? (note.content || '').trim().split(/\s+/).length
    : 0;
  const chars = (note.content || '').length;
  const readingMins = Math.max(1, Math.ceil(words / 200));

  function handleAddTag(rawTag) {
    const clean = rawTag.replace(/^#/, '').trim().toLowerCase();
    if (!clean) return;
    const current = note.tags || [];
    if (!current.some((t) => t.toLowerCase() === clean)) {
      onUpdateNote(note.id, { tags: [...current, clean] });
    }
    setTagInput('');
    setSuggestedTags((prev) => prev.filter((t) => t !== clean));
  }

  function handleRemoveTag(tag) {
    onUpdateNote(note.id, {
      tags: (note.tags || []).filter((t) => t !== tag)
    });
  }

  function handleTagKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && (note.tags || []).length > 0) {
      handleRemoveTag(note.tags[note.tags.length - 1]);
    }
  }

  function handleSuggestTags() {
    const suggestions = suggestSmartTags(note.title, note.content, note.tags || []);
    setSuggestedTags(suggestions);
    setSmartOpen(false);
  }

  function handleAppendSummary() {
    const summary = generateSmartSummary(note.title, note.content);
    const nextContent = note.content?.trim()
      ? `${note.content.trim()}\n\n${summary}`
      : summary;
    onUpdateNote(note.id, { content: nextContent });
    setSmartOpen(false);
  }

  function handleApplyTemplate(tpl) {
    const nextTitle = note.title && note.title !== 'Untitled Note' ? note.title : tpl.title;
    const nextContent = note.content?.trim()
      ? `${note.content.trim()}\n\n${tpl.content}`
      : tpl.content;
    const mergedTags = Array.from(new Set([...(note.tags || []), ...tpl.tags]));
    onUpdateNote(note.id, {
      title: nextTitle,
      content: nextContent,
      tags: mergedTags
    });
    setSmartOpen(false);
  }

  function handleExportMarkdown() {
    const blob = new Blob(
      [`# ${note.title || 'Untitled Note'}\n\n${note.content || ''}`],
      { type: 'text/markdown;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(note.title || 'note').replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setSmartOpen(false);
  }

  function handleToggleCheckbox(lineIdx) {
    const lines = (note.content || '').split(/\r?\n/);
    const line = lines[lineIdx] || '';
    if (line.match(/^[-*]\s+\[ \]/)) {
      lines[lineIdx] = line.replace(/^([-*]\s+)\[ \]/, '$1[x]');
    } else if (line.match(/^[-*]\s+\[[xX]\]/)) {
      lines[lineIdx] = line.replace(/^([-*]\s+)\[[xX]\]/, '$1[ ]');
    }
    onUpdateNote(note.id, { content: lines.join('\n') });
  }

  return (
    <main className={`editor-pane ${mobileVisible ? 'mobile-visible' : ''}`} aria-label="Note editor">
      <div className="editor-toolbar">
        <div className="toolbar-left">
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onBackMobile}
            aria-label="Back to notes list"
          >
            <ChevronLeft size={18} />
          </button>

          <label className="folder-picker" title="Assign folder">
            <Folder size={14} />
            <select
              value={note.folder || 'Personal'}
              onChange={(e) => onUpdateNote(note.id, { folder: e.target.value })}
              aria-label="Note folder"
            >
              {folders.map((f) => (
                <option key={f.id || f.name} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>

          <div className="color-picker-row" role="group" aria-label="Note accent color">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`accent-dot ${note.color === c.id ? 'selected' : ''}`}
                style={{ backgroundColor: c.hex }}
                onClick={() => onUpdateNote(note.id, { color: c.id })}
                title={`${c.label} accent`}
                aria-label={`${c.label} accent`}
              />
            ))}
          </div>
        </div>

        <div className="toolbar-right">
          <button
            type="button"
            className={`tool-btn ${note.isPinned ? 'active-pin' : ''}`}
            onClick={() => onUpdateNote(note.id, { isPinned: !note.isPinned })}
            title={note.isPinned ? 'Unpin note' : 'Pin important note'}
          >
            <Pin size={15} />
            <span className="hide-sm">{note.isPinned ? 'Pinned' : 'Pin'}</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${note.isFavorite ? 'active-fav' : ''}`}
            onClick={() => onUpdateNote(note.id, { isFavorite: !note.isFavorite })}
            title={note.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
          >
            <Heart size={15} fill={note.isFavorite ? 'currentColor' : 'none'} />
            <span className="hide-sm">{note.isFavorite ? 'Favorited' : 'Favorite'}</span>
          </button>

          <button
            type="button"
            className={`tool-btn ${previewMode ? 'active' : ''}`}
            onClick={() => setPreviewMode((p) => !p)}
            title="Toggle Markdown preview"
          >
            {previewMode ? <Edit3 size={15} /> : <Eye size={15} />}
            <span className="hide-sm">{previewMode ? 'Edit' : 'Preview'}</span>
          </button>

          <div className="smart-menu-wrap">
            <button
              type="button"
              className={`tool-btn smart ${smartOpen ? 'active' : ''}`}
              onClick={() => setSmartOpen((o) => !o)}
              title="Smart Note Assistant"
            >
              <Sparkles size={15} />
              <span className="hide-sm">Smart Assist</span>
            </button>

            {smartOpen && (
              <div className="smart-dropdown">
                <button type="button" onClick={handleSuggestTags}>
                  <Hash size={14} /> Suggest Tags from Content
                </button>
                <button type="button" onClick={handleAppendSummary}>
                  <Sparkles size={14} /> Generate Smart Summary
                </button>
                <button type="button" onClick={handleExportMarkdown}>
                  <Download size={14} /> Export as Markdown (.md)
                </button>
                <div className="dropdown-divider" />
                <div className="dropdown-label">Insert Template</div>
                {NOTE_TEMPLATES.map((tpl) => (
                  <button key={tpl.id} type="button" onClick={() => handleApplyTemplate(tpl)}>
                    <Plus size={14} /> {tpl.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="tool-btn danger"
            onClick={() => setConfirmDelete(true)}
            title="Delete note"
            aria-label="Delete note"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {confirmDelete && (
        <div className="delete-banner">
          <span>Delete &ldquo;{note.title || 'Untitled Note'}&rdquo; permanently?</span>
          <div className="delete-banner-actions">
            <button type="button" className="ghost-btn" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="danger-confirm-btn"
              onClick={() => onDeleteNote(note.id)}
            >
              Delete Note
            </button>
          </div>
        </div>
      )}

      <div className="editor-body">
        <input
          type="text"
          className="editor-title-input"
          value={note.title}
          onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
          placeholder="Note title..."
          aria-label="Note title"
        />

        <div className="tags-editor-row">
          {(note.tags || []).map((tag) => (
            <span key={tag} className="editor-tag-chip">
              #{tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                aria-label={`Remove tag ${tag}`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
          <input
            type="text"
            className="tag-input"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            onBlur={() => {
              if (tagInput.trim()) handleAddTag(tagInput);
            }}
            placeholder="+ Add tag (Enter)..."
            aria-label="Add tag"
          />
        </div>

        {suggestedTags.length > 0 && (
          <div className="suggested-tags-bar">
            <span className="suggest-label">
              <Sparkles size={12} /> Suggested tags:
            </span>
            {suggestedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="suggest-chip"
                onClick={() => handleAddTag(tag)}
              >
                + #{tag}
              </button>
            ))}
          </div>
        )}

        {previewMode ? (
          <MarkdownPreview content={note.content} onToggleCheckbox={handleToggleCheckbox} />
        ) : (
          <textarea
            className="editor-textarea"
            value={note.content}
            onChange={(e) => onUpdateNote(note.id, { content: e.target.value })}
            placeholder="Start writing your note... Supports # headings, - bullets, and - [ ] checklists."
            aria-label="Note content"
          />
        )}
      </div>

      <div className="editor-footer">
        <div className="footer-stats">
          <span>{words} words</span>
          <span>·</span>
          <span>{chars} chars</span>
          <span>·</span>
          <span>~{readingMins} min read</span>
        </div>
        <div className="footer-saved">
          <CheckCircle2 size={13} />
          <span>
            Saved in Browser · Updated{' '}
            {new Date(note.updatedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
        </div>
      </div>
    </main>
  );
}
