import { Router } from 'express';
import {
  listNotes,
  createNote,
  updateNote,
  deleteNote,
  syncNotes
} from '../services/store.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const notes = await listNotes(req.query);
    res.json({ notes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const note = await createNote(req.body || {});
    res.status(201).json({ note });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/sync', async (req, res) => {
  try {
    const { notes = [], folders = [] } = req.body || {};
    const synced = await syncNotes(notes, folders);
    res.json({ notes: synced });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const note = await updateNote(req.params.id, req.body || {});
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ note });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteNote(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Note not found' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
