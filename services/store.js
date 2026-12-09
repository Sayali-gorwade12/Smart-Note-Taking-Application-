import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import Note from '../models/Note.js';
import Folder from '../models/Folder.js';
import { isMongoConnected } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const DEFAULT_FOLDERS = [
  { id: 'folder-personal', name: 'Personal', color: '#3b82f6' },
  { id: 'folder-work', name: 'Work', color: '#8b5cf6' },
  { id: 'folder-study', name: 'Study', color: '#10b981' },
  { id: 'folder-ideas', name: 'Ideas', color: '#f59e0b' }
];

function ensureLocalStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(
      STORE_FILE,
      JSON.stringify({ notes: [], folders: DEFAULT_FOLDERS }, null, 2),
      'utf8'
    );
  }
}

function readLocalStore() {
  ensureLocalStore();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      folders: Array.isArray(parsed.folders) && parsed.folders.length > 0 ? parsed.folders : DEFAULT_FOLDERS
    };
  } catch {
    return { notes: [], folders: [...DEFAULT_FOLDERS] };
  }
}

function writeLocalStore(data) {
  ensureLocalStore();
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeNote(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    clientId: obj.clientId || String(obj._id || obj.id),
    title: obj.title ?? 'Untitled Note',
    content: obj.content ?? '',
    folder: obj.folder || 'Personal',
    tags: Array.isArray(obj.tags) ? obj.tags : [],
    isPinned: Boolean(obj.isPinned),
    isFavorite: Boolean(obj.isFavorite),
    color: obj.color || 'default',
    createdAt: obj.createdAt || new Date().toISOString(),
    updatedAt: obj.updatedAt || new Date().toISOString()
  };
}

function normalizeFolder(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    name: obj.name,
    color: obj.color || '#6366f1'
  };
}

export function filterAndSortNotes(notes, query = {}) {
  const { q = '', folder = '', tag = '', favorite = '', pinned = '' } = query;
  const search = q.trim().toLowerCase();

  return notes
    .filter((note) => {
      if (folder && folder !== 'All' && note.folder.toLowerCase() !== folder.toLowerCase()) {
        return false;
      }
      if (tag && !note.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        return false;
      }
      if (favorite === 'true' && !note.isFavorite) {
        return false;
      }
      if (pinned === 'true' && !note.isPinned) {
        return false;
      }
      if (search) {
        const hayTitle = (note.title || '').toLowerCase();
        const hayContent = (note.content || '').toLowerCase();
        const hayTags = (note.tags || []).join(' ').toLowerCase();
        return hayTitle.includes(search) || hayContent.includes(search) || hayTags.includes(search);
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
}

export async function listNotes(query = {}) {
  if (isMongoConnected()) {
    const docs = await Note.find({}).sort({ isPinned: -1, updatedAt: -1 });
    return filterAndSortNotes(docs.map(normalizeNote), query);
  }
  const { notes } = readLocalStore();
  return filterAndSortNotes(notes.map(normalizeNote), query);
}

export async function createNote(payload) {
  const now = new Date().toISOString();
  const data = {
    clientId: payload.clientId || payload.id || crypto.randomUUID(),
    title: typeof payload.title === 'string' && payload.title.trim() ? payload.title.trim() : 'Untitled Note',
    content: typeof payload.content === 'string' ? payload.content : '',
    folder: typeof payload.folder === 'string' && payload.folder.trim() ? payload.folder.trim() : 'Personal',
    tags: Array.isArray(payload.tags) ? payload.tags.map((t) => String(t).trim()).filter(Boolean) : [],
    isPinned: Boolean(payload.isPinned),
    isFavorite: Boolean(payload.isFavorite),
    color: payload.color || 'default'
  };

  if (isMongoConnected()) {
    const created = await Note.create(data);
    return normalizeNote(created);
  }

  const store = readLocalStore();
  const note = {
    id: data.clientId,
    ...data,
    createdAt: payload.createdAt || now,
    updatedAt: payload.updatedAt || now
  };
  store.notes.unshift(note);
  writeLocalStore(store);
  return normalizeNote(note);
}

export async function updateNote(id, updates) {
  const allowed = {};
  if (updates.title !== undefined) allowed.title = String(updates.title);
  if (updates.content !== undefined) allowed.content = String(updates.content);
  if (updates.folder !== undefined) allowed.folder = String(updates.folder) || 'Personal';
  if (updates.tags !== undefined) {
    allowed.tags = Array.isArray(updates.tags)
      ? updates.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];
  }
  if (updates.isPinned !== undefined) allowed.isPinned = Boolean(updates.isPinned);
  if (updates.isFavorite !== undefined) allowed.isFavorite = Boolean(updates.isFavorite);
  if (updates.color !== undefined) allowed.color = String(updates.color);

  if (isMongoConnected()) {
    const query = id.match(/^[0-9a-fA-F]{24}$/) ? { $or: [{ _id: id }, { clientId: id }] } : { clientId: id };
    const updated = await Note.findOneAndUpdate(query, allowed, { new: true });
    return updated ? normalizeNote(updated) : null;
  }

  const store = readLocalStore();
  const idx = store.notes.findIndex((n) => n.id === id || n.clientId === id);
  if (idx === -1) return null;

  store.notes[idx] = {
    ...store.notes[idx],
    ...allowed,
    updatedAt: new Date().toISOString()
  };
  writeLocalStore(store);
  return normalizeNote(store.notes[idx]);
}

export async function deleteNote(id) {
  if (isMongoConnected()) {
    const query = id.match(/^[0-9a-fA-F]{24}$/) ? { $or: [{ _id: id }, { clientId: id }] } : { clientId: id };
    const deleted = await Note.findOneAndDelete(query);
    return Boolean(deleted);
  }

  const store = readLocalStore();
  const before = store.notes.length;
  store.notes = store.notes.filter((n) => n.id !== id && n.clientId !== id);
  if (store.notes.length === before) return false;
  writeLocalStore(store);
  return true;
}

export async function syncNotes(notes = [], folders = []) {
  if (isMongoConnected()) {
    for (const f of folders) {
      if (f?.name) {
        await Folder.updateOne(
          { name: f.name },
          { $setOnInsert: { name: f.name, color: f.color || '#6366f1' } },
          { upsert: true }
        );
      }
    }
    const existingCount = await Note.countDocuments();
    if (existingCount === 0 && notes.length > 0) {
      await Note.insertMany(
        notes.map((n) => ({
          clientId: n.id || n.clientId || crypto.randomUUID(),
          title: n.title || 'Untitled Note',
          content: n.content || '',
          folder: n.folder || 'Personal',
          tags: Array.isArray(n.tags) ? n.tags : [],
          isPinned: Boolean(n.isPinned),
          isFavorite: Boolean(n.isFavorite),
          color: n.color || 'default',
          createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
          updatedAt: n.updatedAt ? new Date(n.updatedAt) : new Date()
        }))
      );
    }
    return listNotes({});
  }

  const store = readLocalStore();
  if (Array.isArray(notes) && notes.length > 0) {
    store.notes = notes.map(normalizeNote);
  }
  if (Array.isArray(folders) && folders.length > 0) {
    store.folders = folders.map(normalizeFolder);
  }
  writeLocalStore(store);
  return filterAndSortNotes(store.notes, {});
}

export async function listFolders() {
  if (isMongoConnected()) {
    const count = await Folder.countDocuments();
    if (count === 0) {
      await Folder.insertMany(DEFAULT_FOLDERS.map(({ name, color }) => ({ name, color })));
    }
    const docs = await Folder.find({}).sort({ createdAt: 1 });
    return docs.map(normalizeFolder);
  }
  const store = readLocalStore();
  return store.folders.map(normalizeFolder);
}

export async function createFolder({ name, color = '#6366f1' }) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Folder name is required');

  if (isMongoConnected()) {
    const existing = await Folder.findOne({ name: new RegExp(`^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    if (existing) return normalizeFolder(existing);
    const created = await Folder.create({ name: trimmed, color });
    return normalizeFolder(created);
  }

  const store = readLocalStore();
  const existing = store.folders.find((f) => f.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) return normalizeFolder(existing);

  const folder = { id: `folder-${crypto.randomUUID().slice(0, 8)}`, name: trimmed, color };
  store.folders.push(folder);
  writeLocalStore(store);
  return normalizeFolder(folder);
}

export async function deleteFolder(idOrName) {
  if (isMongoConnected()) {
    const query = idOrName.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ _id: idOrName }, { name: idOrName }] }
      : { name: idOrName };
    const deleted = await Folder.findOneAndDelete(query);
    if (deleted) {
      await Note.updateMany({ folder: deleted.name }, { $set: { folder: 'Personal' } });
    }
    return Boolean(deleted);
  }

  const store = readLocalStore();
  const target = store.folders.find((f) => f.id === idOrName || f.name === idOrName);
  if (!target) return false;
  store.folders = store.folders.filter((f) => f.id !== target.id);
  store.notes = store.notes.map((n) => (n.folder === target.name ? { ...n, folder: 'Personal' } : n));
  writeLocalStore(store);
  return true;
}
